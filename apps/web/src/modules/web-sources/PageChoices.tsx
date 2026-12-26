import { useQuery } from '../../shared/api/useQuery';
import { Actions, attempt, Button, Card, Muted } from '../../shared/ui';
import { webSourcesApi } from './api';
import type { PageChannel, WebSource } from './types';

/** Connected Facebook Pages whose posts are not used yet. */
export function PageChoices({ sources, onAdded }: { sources: WebSource[]; onAdded: () => void }) {
  const { data } = useQuery<PageChannel[]>('/channels');
  if (!data) return null;
  const pages = data.filter((c) => c.type === 'facebook');
  const unused = pages.filter((c) => !sources.some((s) => s.address === c._id));
  if (pages.length && !unused.length) return null;
  return (
    <Card title="Use your Facebook Page">
      <Muted>
        {pages.length ? 'The AI can also look in your Page details and the posts of the last 60 days. They are read again every 3 hours.'
          : 'Connect your Facebook Page in Channels first. Then its posts can be used here.'}
      </Muted>
      <Actions>
        {unused.map((c) => <Button key={c._id} variant="primary" onClick={() => attempt(webSourcesApi.addPage(c._id), onAdded)}>Use its posts: {c.name}</Button>)}
      </Actions>
    </Card>
  );
}
