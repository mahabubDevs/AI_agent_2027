import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Alert } from './alert.schema';

@Injectable()
export class AlertsService {
  constructor(@InjectModel(Alert.name) private readonly alerts: Model<Alert>) {}

  async raise(code: string, message: string) {
    await this.alerts.updateOne({ code, resolvedAt: null }, { $set: { message } }, { upsert: true });
  }

  open() {
    return this.alerts.find({ resolvedAt: null }).sort({ updatedAt: -1 }).lean();
  }

  async resolve(id: string) {
    await this.alerts.updateOne({ _id: id }, { $set: { resolvedAt: new Date() } });
  }

  async resolveCodes(prefix: string) {
    await this.alerts.updateMany({ resolvedAt: null, code: { $regex: `^${prefix}` } }, { $set: { resolvedAt: new Date() } });
  }
}
