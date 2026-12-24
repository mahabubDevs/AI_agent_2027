import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { hashPassword } from '../../core/security/crypto';
import { User } from '../auth/user.schema';

@Injectable()
export class StaffService {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  list() {
    return this.users.find({}, { email: 1, role: 1, active: 1 }).sort({ createdAt: 1 }).lean();
  }

  async add(email: string, password: string) {
    try {
      await this.users.create({ email, passwordHash: await hashPassword(password), role: 'agent' });
    } catch (error: any) {
      if (error.code === 11000) throw new ConflictException('That email is already registered');
      throw error;
    }
  }

  async setActive(id: string, active: boolean) {
    const result = await this.users.updateOne({ _id: id, role: 'agent' }, { $set: { active } });
    if (!result.matchedCount) throw new NotFoundException();
  }
}
