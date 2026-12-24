export const dateTime = (value: string) => new Date(value).toLocaleString();
export const date = (value: string | null) => (value ? new Date(value).toLocaleDateString() : '—');
export const number = (value: number) => value.toLocaleString();
export const percent = (value: number | null) => (value === null ? '—' : `${Math.round(value * 100)}%`);
export const usd = (value: number) => `$${value.toFixed(4)}`;
export const optionalNumber = (value: unknown) => (value === '' || value == null ? null : Number(value));
export const list = (value: unknown) => String(value ?? '').split(',').map((v) => v.trim()).filter(Boolean);
