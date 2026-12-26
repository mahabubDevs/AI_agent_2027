import { dateTime } from '../../shared/lib/format';
import { Actions, attempt, Badge, Button, Card, Muted } from '../../shared/ui';
import { webSourcesApi } from './api';
import type { WebSource } from './types';

const STATUS = {
  waiting: { tone: undefined, text: 'Waiting to be read' },
  reading: { tone: undefined, text: 'Reading now, this can take a few minutes' },
  ready: { tone: 'good', text: 'In use' },
  failed: { tone: 'bad', text: 'Could not be read' },
} as const;

export function SourceCard({ source, onChange }: { source: WebSource; onChange: () => void }) {
  const { tone, text } = STATUS[source.status];
  const noun = source.kind === 'website' ? 'pages' : 'posts and details';
  return (
    <Card title={source.kind === 'website' ? source.name : `Facebook Page: ${source.name}`}>
      <p><Badge tone={tone}>{text}</Badge></p>
      {source.error && <Muted>{source.error}{source.pages.length ? '. The text from last time is still used.' : ''}</Muted>}
      {source.readAt && <Muted>{source.pages.length} {noun} read on {dateTime(source.readAt)}</Muted>}
      {source.pages.length > 0 && (
        <details>
          <summary>Show what was read</summary>
          <ul>
            {source.pages.map((p, i) => <li key={i}>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.title}</a> : p.title}</li>)}
          </ul>
        </details>
      )}
      <Actions>
        <Button disabled={source.status === 'reading'} onClick={() => attempt(webSourcesApi.readAgain(source._id), onChange)}>Read again</Button>
        <Button variant="danger" onClick={() => confirm(`Stop using ${source.name}? The AI will not look there any more.`) && attempt(webSourcesApi.remove(source._id), onChange)}>Remove</Button>
      </Actions>
    </Card>
  );
}
