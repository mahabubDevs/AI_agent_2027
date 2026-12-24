import { SchemaTypes } from 'mongoose';

/** Declaring this property is what puts a collection behind the tenant guard. */
export const TENANT = { type: SchemaTypes.ObjectId, required: true } as const;
export const REF = { type: SchemaTypes.ObjectId, required: true } as const;
export const NULLABLE_STRING = { type: String, default: null } as const;
