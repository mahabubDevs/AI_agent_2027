import { Field } from '../../shared/ui';
import type { SignInMode } from './types';

interface Content { path: string; title: string; subtitle: string; submit: string; fields: Field[]; introTitle: string; points: string[] }

const email: Field = { name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', autoComplete: 'username' };
const password: Field = { name: 'password', label: 'Password', type: 'password', reveal: true, autoComplete: 'current-password' };

export const CONTENT: Record<SignInMode, Content> = {
  login: {
    path: '/',
    title: 'Log in to your business',
    subtitle: 'For businesses that already have an account.',
    submit: 'Log in',
    fields: [email, password],
    introTitle: 'Reply to every customer, day and night',
    points: [
      'Messages and Facebook comments are answered automatically',
      'Answers come from your own products and information',
      'See every message and reply in one place',
    ],
  },
  register: {
    path: '/register',
    title: 'Create a new account',
    subtitle: 'For business owners. Starts with a free trial, no card needed.',
    submit: 'Create account',
    fields: [
      { name: 'businessName', label: 'Business name', placeholder: 'Example: Lucky Shop', hint: 'The name of your Facebook Page or shop', autoComplete: 'organization' },
      { name: 'industry', label: 'Type of business (optional)', placeholder: 'Example: Clothing', optional: true },
      { ...email, hint: 'You will log in with this email' },
      { ...password, label: 'New password', minLength: 10, hint: 'At least 10 characters. Do not use your Facebook password.', autoComplete: 'new-password' },
    ],
    introTitle: 'Get started in 3 steps',
    points: ['Create your account', 'Connect your Facebook Page', 'Add your products and common answers'],
  },
  admin: {
    path: '/admin',
    title: 'Super Admin login',
    subtitle: 'Only for the owner of this platform.',
    submit: 'Log in as Super Admin',
    fields: [email, password],
    introTitle: 'Platform control',
    points: ['See all businesses', 'Approve plans and payments', 'Turn a business on or off'],
  },
};

const ERRORS: Record<string, string> = {
  'Wrong email or password': 'Wrong email or password. Please check and try again.',
  'That email is already registered': 'This email already has an account. Press "Log in" above.',
};

export function explain(message: string): string {
  if (/too many requests/i.test(message)) return 'Too many attempts. Please wait one minute and try again.';
  if (/^email:/.test(message)) return 'This email is not valid. Please check it.';
  if (/failed to fetch|request failed/i.test(message)) return 'The server cannot be reached. Please try again shortly.';
  return ERRORS[message] ?? message;
}
