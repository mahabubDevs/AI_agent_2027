import { useState } from 'react';
import { useQuery } from '../../shared/api/useQuery';
import { Card, DataTable, Status } from '../../shared/ui';
import { ConversationList } from '../inbox/ConversationList';
import { MessageList } from '../inbox/MessageList';
import type { Conversation, ConversationRow } from '../inbox/types';
import type { PrivateDocument } from './types';

function ReadOnlyThread({ path }: { path: string }) {
  const { data, error } = useQuery<Conversation>(path);
  return data ? <Card title={data.contact}><MessageList messages={data.messages} /></Card> : <Status error={error} />;
}

/** Read only. Each load is written to the business's audit log. */
export function PrivateViewer({ requestId }: { requestId: string }) {
  const base = `/admin/access/${requestId}`;
  const conversations = useQuery<ConversationRow[]>(`${base}/conversations`);
  const documents = useQuery<PrivateDocument[]>(`${base}/documents`);
  const [selected, setSelected] = useState('');
  if (!conversations.data) return <Status error={conversations.error} />;
  return (
    <>
      <Card title="Conversations">
        <ConversationList rows={conversations.data} selected={selected} onSelect={setSelected} />
      </Card>
      {selected && <ReadOnlyThread key={selected} path={`${base}/conversations/${selected}`} />}
      <Card title="Documents">
        <DataTable rows={documents.data ?? []} columns={[['Title', (d) => d.title], ['Text', (d) => d.content.slice(0, 500)]]} />
      </Card>
    </>
  );
}
