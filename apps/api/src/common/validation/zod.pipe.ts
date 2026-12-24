import { BadRequestException, PipeTransform } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';

export class Zod<T extends z.ZodType> implements PipeTransform {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.infer<T> {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;
    throw new BadRequestException(result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  }
}

export class ObjectIdPipe implements PipeTransform {
  transform(value: string): string {
    if (/^[a-f\d]{24}$/i.test(value) && isValidObjectId(value)) return value;
    throw new BadRequestException('Invalid id');
  }
}

export const text = (max: number) => z.string().trim().min(1).max(max);
export const password = z.string().min(10).max(200);
export const email = z.email().max(200).transform((e) => e.toLowerCase());
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
