import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model } from 'mongoose';
import { currentTenant } from '../../core/database/tenant-context';
import { Tenant } from './tenant.schema';

const SECRETS = '-sealedKey -sealedToken -sealedSecret -sealedPages -passwordHash';

@Injectable()
export class BusinessesService {
  constructor(
    @InjectModel(Tenant.name) private readonly tenants: Model<Tenant>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  /** The business in the current context. */
  async current() {
    const tenant = await this.tenants.findById(currentTenant()).lean();
    if (!tenant) throw new NotFoundException();
    return tenant;
  }

  async update(data: Partial<Tenant>) {
    await this.tenants.updateOne({ _id: currentTenant() }, { $set: data });
  }

  async knowledgeChanged() {
    await this.tenants.updateOne({ _id: currentTenant() }, { $inc: { knowledgeVersion: 1 } });
  }

  private tenantModels() {
    return Object.values(this.connection.models).filter((m) => m.schema.path('tenantId'));
  }

  /** Everything the business owns, without keys, tokens or password hashes. */
  async exportData() {
    const data: Record<string, unknown> = { business: await this.current() };
    for (const model of this.tenantModels()) {
      data[model.collection.collectionName] = await model.find().select(SECRETS).limit(100_000).lean();
    }
    return data;
  }

  async deleteEverything() {
    for (const model of this.tenantModels()) await model.deleteMany({});
    await this.tenants.deleteOne({ _id: currentTenant() });
  }
}
