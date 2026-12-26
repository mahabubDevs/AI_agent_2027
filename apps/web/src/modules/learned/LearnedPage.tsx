import { useState } from 'react';
import { useQuery } from '../../shared/api/useQuery';
import { Actions, attempt, Badge, Button, Card, DataTable, Form, Muted, Status } from '../../shared/ui';
import { learnedApi } from './api';
import { Savings } from './Savings';
import type { Learned } from './types';

const STATUS = {
  used: { tone: 'good', text: 'In use' },
  outdated: { tone: 'bad', text: 'Info changed, check it' },
  suggested: { tone: undefined, text: 'Your reply, not used yet' },
} as const;

export function LearnedPage() {
  const { data, error, reload } = useQuery<Learned[]>('/learned-answers');
  const [editing, setEditing] = useState<Learned | null>(null);
  return (
    <>
      <Savings />
      {editing && (
        <Card title="Check and save as FAQ">
          <Form key={editing._id} submit="Save as FAQ" initial={{ question: editing.question, answer: editing.answer }}
            fields={[{ name: 'question', label: 'Question' }, { name: 'answer', label: 'Answer', type: 'textarea' }]}
            onSubmit={async (v) => {
              await learnedApi.approve(editing._id, { question: v.question, answer: v.answer });
              setEditing(null);
              reload();
            }} />
          <Button onClick={() => setEditing(null)}>Cancel</Button>
        </Card>
      )}
      <Card title="What the system learned">
        <Muted>
          The same question gets the saved answer, with no AI cost. When you change your business information the AI writes a new answer.
          Save a correct answer as an FAQ to keep it for good. Replies you wrote in the Inbox also appear here and are used only after you save them.
        </Muted>
        {!data ? <Status error={error} /> : (
          <DataTable rows={data} empty="Nothing learned yet. Answers appear here after the AI replies to customers." columns={[
            ['Customer asked', (l) => l.question], ['Answer', (l) => l.answer], ['Used again', (l) => `${l.reused} times`],
            ['Status', (l) => <Badge tone={STATUS[l.status].tone}>{STATUS[l.status].text}</Badge>],
            ['', (l) => (
              <Actions>
                <Button onClick={() => { setEditing(l); scrollTo(0, 0); }}>Save as FAQ</Button>
                <Button variant="danger" onClick={() => confirm('Never use this answer again? The AI will answer this question each time.') && attempt(learnedApi.block(l._id), reload)}>Do not use</Button>
              </Actions>
            )],
          ]} />
        )}
      </Card>
    </>
  );
}
