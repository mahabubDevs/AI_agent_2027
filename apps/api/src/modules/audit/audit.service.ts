import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthUser } from '../../common/auth/roles';
import { currentTenant, runInTenant } from '../../core/database/tenant-context';
import { AuditLog } from './audit-log.schema';

@Injectable()
export class AuditService {
  constructor(@InjectModel(AuditLog.name) private readonly logs: Model<AuditLog>) {}

  async record(actor: Pick<AuthUser, 'id' | 'role'>, action: string, detail: object = {}, tenantId?: unknown) {
    await runInTenant(tenantId ?? currentTenant(), () =>
      this.logs.create({ actorId: actor.id, actorRole: actor.role, action, detail }));
  }

  list() {
    return this.logs.find().sort({ createdAt: -1 }).limit(200).lean();
  }
}
