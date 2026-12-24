import { request } from '../../shared/api/client';
import type { SignInMode } from './types';

const PATHS: Record<SignInMode, string> = { login: '/auth/login', register: '/auth/register', admin: '/admin/login' };

export const authApi = {
  signIn: (mode: SignInMode, body: unknown) => request<{ token: string }>(PATHS[mode], 'POST', body),
  changePassword: (body: unknown) => request<{ token: string }>('/auth/password', 'POST', body),
};
