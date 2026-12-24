import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import jwt from 'jsonwebtoken';
import { Model, Types } from 'mongoose';
import { AuthUser } from '../../common/auth/roles';
import { env } from '../../core/config/env';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { runInTenant } from '../../core/database/tenant-context';
import { checkPassword, hashPassword } from '../../core/security/crypto';
import { BillingService } from '../billing/billing.service';
import { Tenant } from '../businesses/tenant.schema';
import { PlatformAdmin, User } from './user.schema';

const wrong = () => new UnauthorizedException('Wrong email or password');

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(PlatformAdmin.name) private readonly admins: Model<PlatformAdmin>,
    @InjectModel(Tenant.name) private readonly tenants: Model<Tenant>,
    private readonly billing: BillingService,
  ) {}

  private sign(id: unknown, version: number, tenantId?: unknown) {
    return { token: jwt.sign({ tid: tenantId && String(tenantId), v: version }, env.jwtSecret, { subject: String(id), expiresIn: '12h' }) };
  }

  async register(data: { businessName: string; industry: string; email: string; password: string }) {
    if (await this.users.exists({ email: data.email }).setOptions(CROSS_TENANT)) {
      throw new ConflictException('That email is already registered');
    }
    const passwordHash = await hashPassword(data.password);
    const tenant = await this.tenants.create({ name: data.businessName, industry: data.industry });
    try {
      const user = await runInTenant(tenant._id, () => this.users.create({ email: data.email, passwordHash, role: 'business_admin' }));
      await this.billing.startTrial(String(tenant._id));
      return this.sign(user._id, 0, tenant._id);
    } catch (error: any) {
      await this.tenants.deleteOne({ _id: tenant._id });
      if (error.code === 11000) throw new ConflictException('That email is already registered');
      throw error;
    }
  }

  async login(email: string, password: string) {
    const user = await this.users.findOne({ email }, null, CROSS_TENANT).lean();
    if (!user?.active || !(await checkPassword(password, user.passwordHash))) throw wrong();
    return this.sign(user._id, user.tokenVersion, user.tenantId);
  }

  async adminLogin(email: string, password: string) {
    const admin = await this.admins.findOne({ email }).lean();
    if (!admin || !(await checkPassword(password, admin.passwordHash))) throw wrong();
    return this.sign(admin._id, admin.tokenVersion);
  }

  /** Looked up on every request, so a disabled account loses access at once. */
  async verify(token: string): Promise<AuthUser | null> {
    let claims: jwt.JwtPayload;
    try {
      claims = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
    } catch {
      return null;
    }
    if (!claims.sub || !Types.ObjectId.isValid(claims.sub)) return null;
    if (claims.tid) {
      const user = await runInTenant(claims.tid, async () =>
        this.users.findOne({ _id: claims.sub, active: true, tokenVersion: claims.v }).lean());
      return user ? { id: claims.sub, role: user.role, tenantId: claims.tid } : null;
    }
    const admin = await this.admins.exists({ _id: claims.sub, tokenVersion: claims.v });
    return admin ? { id: claims.sub, role: 'super_admin', tenantId: '' } : null;
  }

  async passwordMatches(user: AuthUser, password: string) {
    const account = user.tenantId ? await this.users.findById(user.id).lean() : await this.admins.findById(user.id).lean();
    return !!account && checkPassword(password, account.passwordHash);
  }

  async changePassword(user: AuthUser, currentPassword: string, newPassword: string) {
    if (!(await this.passwordMatches(user, currentPassword))) throw new BadRequestException('The current password is wrong');
    const change = { $set: { passwordHash: await hashPassword(newPassword) }, $inc: { tokenVersion: 1 } };
    if (user.tenantId) await this.users.updateOne({ _id: user.id }, change);
    else await this.admins.updateOne({ _id: user.id }, change);
    const version = user.tenantId ? await this.users.findById(user.id).lean() : await this.admins.findById(user.id).lean();
    return this.sign(user.id, version!.tokenVersion, user.tenantId || undefined);
  }
}
