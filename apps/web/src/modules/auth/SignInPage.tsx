import { CircleCheck, LogIn, ShieldCheck, Store, UserPlus } from 'lucide-react';
import { session } from '../../shared/api/session';
import { Form } from '../../shared/ui';
import { authApi } from './api';
import styles from './auth.module.css';
import { CONTENT, explain } from './content';
import type { SignInMode } from './types';

const modeOf = (path: string): SignInMode => (path.startsWith('/admin') ? 'admin' : path.startsWith('/register') ? 'register' : 'login');

function Tabs({ mode }: { mode: SignInMode }) {
  return (
    <nav className={styles.tabs} aria-label="Log in or create an account">
      <a href={CONTENT.login.path} aria-current={mode === 'login' ? 'page' : undefined}><LogIn size={16} aria-hidden />Log in</a>
      <a href={CONTENT.register.path} aria-current={mode === 'register' ? 'page' : undefined}><UserPlus size={16} aria-hidden />New account</a>
    </nav>
  );
}

/** Three separate addresses: / to sign in, /register for a new business, /admin for the platform owner. */
export function SignInPage() {
  const mode = modeOf(location.pathname);
  const admin = mode === 'admin';
  const content = CONTENT[mode];
  const Icon = admin ? ShieldCheck : Store;
  return (
    <main className={`${styles.screen} ${admin ? styles.admin : ''}`}>
      <section className={styles.intro}>
        <h2>{content.introTitle}</h2>
        <ol>
          {content.points.map((point, i) => (
            <li key={point}>
              {mode === 'register' ? <b className={styles.step}>{i + 1}</b> : <CircleCheck size={18} aria-hidden />}
              {point}
            </li>
          ))}
        </ol>
      </section>
      <div className={styles.side}>
        <div className={styles.box}>
          <span className={styles.badge}><Icon size={15} aria-hidden />{admin ? 'Platform owner' : 'Business owner'}</span>
          {!admin && <Tabs mode={mode} />}
          <div>
            <h1>{content.title}</h1>
            <p className={styles.subtitle}>{content.subtitle}</p>
          </div>
          <Form fields={content.fields} submit={content.submit}
            onSubmit={async (values) => {
              try {
                session.start((await authApi.signIn(mode, values)).token);
              } catch (e) {
                throw new Error(explain((e as Error).message));
              }
              return 'Logging in…';
            }} />
          <p className={styles.other}>
            {mode === 'login' && <>First time here? <a href={CONTENT.register.path}>Create a new account</a></>}
            {mode === 'register' && <>Already have an account? <a href={CONTENT.login.path}>Log in</a></>}
            {admin && <>Business owner? <a href={CONTENT.login.path}>Log in here</a></>}
          </p>
          <p className={styles.legal}><a href="/privacy-policy">Privacy Policy</a></p>
        </div>
      </div>
    </main>
  );
}
