import { Field } from '../../shared/ui';
import type { SignInMode } from './types';

interface Content { path: string; title: string; subtitle: string; submit: string; fields: Field[]; introTitle: string; points: string[] }

const email: Field = { name: 'email', label: 'ইমেইল', type: 'email', placeholder: 'apnar@email.com', autoComplete: 'username' };
const password: Field = { name: 'password', label: 'পাসওয়ার্ড', type: 'password', reveal: true, autoComplete: 'current-password' };

export const CONTENT: Record<SignInMode, Content> = {
  login: {
    path: '/',
    title: 'আপনার ব্যবসায় লগইন করুন',
    subtitle: 'আগে অ্যাকাউন্ট খুলে থাকলে এখানে লগইন করুন।',
    submit: 'লগইন করুন',
    fields: [email, password],
    introTitle: 'প্রতিটি কাস্টমারের উত্তর, দিন-রাত',
    points: [
      'মেসেজ আর ফেসবুক কমেন্টের উত্তর নিজে থেকেই যাবে',
      'উত্তর আসবে আপনার প্রোডাক্ট আর আপনার দেওয়া তথ্য থেকে',
      'সব মেসেজ আর উত্তর এক জায়গায় দেখবেন',
    ],
  },
  register: {
    path: '/register',
    title: 'নতুন অ্যাকাউন্ট খুলুন',
    subtitle: 'ব্যবসার মালিকদের জন্য। শুরুতে ফ্রি ট্রায়াল, কার্ড লাগবে না।',
    submit: 'অ্যাকাউন্ট খুলুন',
    fields: [
      { name: 'businessName', label: 'ব্যবসার নাম', placeholder: 'যেমন: Lucky Shop', hint: 'আপনার ফেসবুক পেজ বা দোকানের নাম', autoComplete: 'organization' },
      { name: 'industry', label: 'কী ধরনের ব্যবসা (না দিলেও চলবে)', placeholder: 'যেমন: জামাকাপড়', optional: true },
      { ...email, hint: 'পরের বার এই ইমেইল দিয়ে লগইন করবেন' },
      { ...password, label: 'নতুন পাসওয়ার্ড', minLength: 10, hint: 'কমপক্ষে ১০ অক্ষর। ফেসবুকের পাসওয়ার্ড দেবেন না।', autoComplete: 'new-password' },
    ],
    introTitle: '৩ ধাপে শুরু করুন',
    points: ['অ্যাকাউন্ট খুলুন', 'আপনার ফেসবুক পেজ যুক্ত করুন', 'প্রোডাক্ট আর সাধারণ প্রশ্নের উত্তর দিন'],
  },
  admin: {
    path: '/admin',
    title: 'Super Admin লগইন',
    subtitle: 'শুধু এই প্ল্যাটফর্মের মালিকের জন্য।',
    submit: 'Super Admin হিসেবে লগইন',
    fields: [email, password],
    introTitle: 'প্ল্যাটফর্ম কন্ট্রোল',
    points: ['সব ব্যবসার তালিকা', 'প্ল্যান আর পেমেন্ট অনুমোদন', 'ব্যবসা চালু বা বন্ধ করা'],
  },
};

const ERRORS: Record<string, string> = {
  'Wrong email or password': 'ইমেইল বা পাসওয়ার্ড ভুল হয়েছে। আবার দেখে লিখুন।',
  'That email is already registered': 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। উপরে "লগইন" চাপুন।',
};

export function explain(message: string): string {
  if (/too many requests/i.test(message)) return 'অনেকবার চেষ্টা হয়েছে। এক মিনিট পরে আবার চেষ্টা করুন।';
  if (/^email:/.test(message)) return 'ইমেইলটি ঠিক নেই। আবার দেখে লিখুন।';
  if (/failed to fetch|request failed/i.test(message)) return 'সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।';
  return ERRORS[message] ?? message;
}
