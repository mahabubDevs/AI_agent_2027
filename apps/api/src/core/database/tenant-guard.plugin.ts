/**
 * MongoDB has no row-level security, so isolation is enforced here, for every schema
 * with a `tenantId`. A query with no tenant context fails instead of reading everything.
 * The only way past is the explicit option { crossTenant: true }; search for it to audit.
 */
import { Schema, Types } from 'mongoose';
import { currentTenant } from './tenant-context';

export const CROSS_TENANT = { crossTenant: true } as const;

const QUERIES = ['find', 'findOne', 'findOneAndUpdate', 'findOneAndDelete', 'findOneAndReplace', 'updateOne', 'updateMany',
  'deleteOne', 'deleteMany', 'countDocuments', 'distinct', 'replaceOne'] as const;

function own(value: unknown): Types.ObjectId {
  const tenantId = currentTenant();
  if (value != null && String(value) !== tenantId) throw new Error('Cross-tenant access blocked');
  return new Types.ObjectId(tenantId);
}

export function tenantGuard(schema: Schema) {
  if (!schema.path('tenantId')) return;
  schema.pre([...QUERIES] as any, function (this: any) {
    if (this.getOptions().crossTenant) return;
    this.where({ tenantId: own(this.getFilter().tenantId) });
    const update = this.getUpdate?.() as any;
    for (const change of [update, update?.$set, update?.$setOnInsert]) if (change?.tenantId != null) own(change.tenantId);
    if (update?.$unset?.tenantId != null || update?.$rename) throw new Error('tenantId cannot be changed');
  });
  schema.pre('aggregate', function (this: any) {
    if (!this.options.crossTenant) this.pipeline().unshift({ $match: { tenantId: own(undefined) } });
  });
  schema.pre('validate', function (this: any) {
    this.tenantId = own(this.tenantId);
  });
  schema.pre('insertMany', function (this: any, ...args: any[]) {
    const docs = args.find(Array.isArray) ?? [];
    for (const doc of docs) doc.tenantId = own(doc.tenantId);
  });
}
