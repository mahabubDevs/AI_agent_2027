import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthUser } from '../../common/auth/roles';
import { HOUR } from '../../common/time';
import { runInTenant } from '../../core/database/tenant-context';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { AuditService } from '../audit/audit.service';
import { Tenant } from '../businesses/tenant.schema';
import { ConversationsService } from '../conversations/conversations.service';
import { KnowledgeDocument } from '../documents/document.schema';
import { AccessRequest } from './access-request.schema';

/** The only way a Super Admin can see private content: approved by the business, time limited, logged. */
@Injectable()
export class AccessService {
  constructor(
    @InjectModel(AccessRequest.name) private readonly requests: Model<AccessRequest>,
    @InjectModel(Tenant.name) private readonly tenants: Model<Tenant>,
    @InjectModel(KnowledgeDocument.name) private readonly documents: Model<KnowledgeDocument>,
    private readonly conversations: ConversationsService,
    private readonly audit: AuditService,
  ) {}

  list() {
    return this.requests.find().sort({ createdAt: -1 }).limit(100).lean();
  }

  async decide(id: string, status: 'approved' | 'denied' | 'revoked', hours = 0) {
    const from = status === 'revoked' ? 'approved' : 'pending';
    const result = await this.requests.updateOne(
      { _id: id, status: from },
      { $set: { status, expiresAt: status === 'approved' ? new Date(Date.now() + hours * HOUR) : null } });
    if (!result.matchedCount) throw new NotFoundException();
  }

  async request(admin: AuthUser, tenantId: string, reason: string) {
    if (!(await this.tenants.exists({ _id: tenantId }))) throw new NotFoundException();
    await runInTenant(tenantId, () => this.requests.create({ adminId: admin.id, reason }));
    await this.audit.record(admin, 'access.requested', { reason }, tenantId);
  }

  async listForAdmin(admin: AuthUser) {
    const requests = await this.requests.find({ adminId: admin.id }, null, CROSS_TENANT).sort({ createdAt: -1 }).limit(100).lean();
    const names = new Map((await this.tenants.find({ _id: { $in: requests.map((r) => r.tenantId) } }, { name: 1 }).lean())
      .map((t) => [String(t._id), t.name]));
    return requests.map((r) => ({
      ...r, business: names.get(String(r.tenantId)),
      open: r.status === 'approved' && !!r.expiresAt && r.expiresAt.getTime() > Date.now(),
    }));
  }

  /** Runs `read` inside the approved business, after logging what is being looked at. */
  private async withApproval<T>(admin: AuthUser, requestId: string, what: string, read: () => Promise<T>): Promise<T> {
    const request = await this.requests.findOne(
      { _id: requestId, adminId: admin.id, status: 'approved', expiresAt: { $gt: new Date() } }, null, CROSS_TENANT).lean();
    if (!request) throw new ForbiddenException('The business has not approved this access, or it has expired');
    await this.audit.record(admin, 'access.viewed', { what }, request.tenantId);
    return runInTenant(request.tenantId, read);
  }

  listConversations(admin: AuthUser, requestId: string) {
    return this.withApproval(admin, requestId, 'conversation list', () => this.conversations.list());
  }

  showConversation(admin: AuthUser, requestId: string, conversationId: string) {
    return this.withApproval(admin, requestId, `conversation ${conversationId}`, () => this.conversations.show(conversationId));
  }

  listDocuments(admin: AuthUser, requestId: string) {
    return this.withApproval(admin, requestId, 'documents', async () => this.documents.find().limit(200).lean());
  }
}
