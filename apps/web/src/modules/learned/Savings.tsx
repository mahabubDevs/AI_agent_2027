import { Bot, CircleHelp, Database, PiggyBank } from 'lucide-react';
import { useQuery } from '../../shared/api/useQuery';
import { Tiles } from '../../shared/ui';
import type { Usage } from './types';

export function Savings() {
  const { data } = useQuery<Usage>('/analytics?days=30');
  if (!data) return null;
  const { aiReplies, cachedReplies, faqReplies } = data.totals;
  const free = cachedReplies + faqReplies;
  const all = free + aiReplies;
  return (
    <Tiles items={[
      ['Answered without AI, 30 days', all ? `${Math.round((free / all) * 100)}%` : '—', PiggyBank, 'good'],
      ['From learned answers', cachedReplies, Database], ['From FAQs', faqReplies, CircleHelp], ['Written by the AI', aiReplies, Bot],
    ]} />
  );
}
