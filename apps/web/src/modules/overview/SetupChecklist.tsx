import { CircleCheck, Circle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '../../shared/api/useQuery';
import { Card, Muted } from '../../shared/ui';
import styles from './overview.module.css';

export function SetupChecklist() {
  const ai = useQuery<{ maskedKey: string | null }>('/ai-settings');
  const channels = useQuery<unknown[]>('/channels');
  const metaApp = useQuery<{ hasSecret: boolean }>('/meta-app');
  const products = useQuery<unknown[]>('/products');
  const faqs = useQuery<unknown[]>('/faqs');
  const web = useQuery<unknown[]>('/web-sources');
  if (!web.data || !ai.data || !channels.data || !metaApp.data || !products.data || !faqs.data) return null;
  const steps: [string, boolean, string][] = [
    ['Add your AI provider key', !!ai.data.maskedKey, '/ai-settings'],
    ['Add your Meta app secret', metaApp.data.hasSecret, '/channels'],
    ['Connect a Page or WhatsApp number', channels.data.length > 0, '/channels'],
    ['Add your products', products.data.length > 0, '/products'],
    ['Write answers to common questions', faqs.data.length > 0, '/faqs'],
    ['Add your website or Page for all other questions', web.data.length > 0, '/website'],
  ];
  const done = steps.filter(([, ok]) => ok).length;
  return (
    <Card title="Getting started">
      <Muted>{done} of {steps.length} done</Muted>
      <div className={styles.progress}><div style={{ width: `${(done / steps.length) * 100}%` }} /></div>
      <ul className={styles.steps}>
        {steps.map(([label, ok, path]) => (
          <li key={label}>
            <Link to={path} className={ok ? styles.done : ''}>
              {ok ? <CircleCheck size={18} aria-label="Done" /> : <Circle size={18} aria-label="To do" />}
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
