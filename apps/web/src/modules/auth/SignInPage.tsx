import { CircleCheck } from 'lucide-react';
import { useState } from 'react';
import { session } from '../../shared/api/session';
import { Button, Field, Form } from '../../shared/ui';
import { authApi } from './api';
import styles from './auth.module.css';
import type { SignInMode } from './types';

const CREDENTIALS: Field[] = [
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'password', label: 'Password', type: 'password' },
];
const REGISTRATION: Field[] = [
  { name: 'businessName', label: 'Business name' },
  { name: 'industry', label: 'Industry', optional: true },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'password', label: 'Password (10+ characters)', type: 'password' },
];
const POINTS = [
  'Messenger, WhatsApp and Facebook comments in one place',
  'Answers from your own products, FAQs and documents',
  'Your own AI key, billed to you by your provider',
];

export function SignInPage() {
  const [mode, setMode] = useState<SignInMode>(location.pathname === '/admin' ? 'admin' : 'login');
  return (
    <main className={styles.screen}>
      <section className={styles.intro}>
        <h2>Reply to every customer, day and night</h2>
        <ul>{POINTS.map((point) => <li key={point}><CircleCheck size={18} aria-hidden />{point}</li>)}</ul>
      </section>
      <div className={styles.side}>
        <div className={styles.box}>
          <h1>{mode === 'admin' ? 'Super Admin' : mode === 'register' ? 'Create your account' : 'Sign in'}</h1>
          <Form key={mode} fields={mode === 'register' ? REGISTRATION : CREDENTIALS}
            submit={mode === 'register' ? 'Create business account' : 'Sign in'}
            onSubmit={async (values) => session.start((await authApi.signIn(mode, values)).token)} />
          {mode !== 'admin' && (
            <Button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Register a business' : 'I already have an account'}
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
