/** List, create, edit and delete for a tenant-owned collection. Scoping comes from the tenant guard. */
import { NotFoundException } from '@nestjs/common';
import { Model } from 'mongoose';

export abstract class TenantCrud<T> {
  constructor(protected readonly model: Model<T>, private readonly sort: Record<string, 1 | -1>) {}

  /** Runs after any change. */
  protected async changed(): Promise<void> {}

  list() {
    return this.model.find().sort(this.sort).limit(2000).lean();
  }

  async create(data: Partial<T>) {
    const doc = await this.model.create(data as any);
    await this.changed();
    return { _id: (doc as any)._id };
  }

  async update(id: string, data: Partial<T>) {
    const result = await this.model.updateOne({ _id: id } as any, { $set: data } as any);
    if (!result.matchedCount) throw new NotFoundException();
    await this.changed();
  }

  async remove(id: string) {
    const result = await this.model.deleteOne({ _id: id } as any);
    if (!result.deletedCount) throw new NotFoundException();
    await this.changed();
  }
}
