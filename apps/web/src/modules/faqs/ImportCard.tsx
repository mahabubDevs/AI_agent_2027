import { useState } from 'react';
import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { Actions, Button, Card, DataTable, Muted } from '../../shared/ui';
import { Pair, readFile, toPair } from './pairs';

const EXAMPLE = '\uFEFFQuestion,Answer,Keywords\r\nPayment kivabe korbo?,bKash or cash on delivery,"payment, bkash"\r\n';
const BATCH = 100;

/** Brings in earlier questions and replies. Nothing is saved until the business has looked through them. */
export function ImportCard({ onDone }: { onDone: () => void }) {
  const { data: channels } = useQuery<{ _id: string; type: string; name: string }[]>('/channels');
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const chosen = pairs.filter((p) => p.use && p.answer.trim());
  const change = (pair: Pair, data: Partial<Pair>) => setPairs((all) => all.map((p) => (p === pair ? { ...p, ...data } : p)));

  async function run(message: string, work: () => Promise<string>) {
    setBusy(true);
    setNote(message);
    try { setNote(await work()); } catch (e) { setNote((e as Error).message); }
    setBusy(false);
  }
  const review = (found: Pair[]) => {
    setPairs(found);
    return found.length ? `${found.length} found. Look through them, then save.` : 'No comments with a reply from the Page were found.';
  };
  const save = () => run('Saving…', async () => {
    let added = 0, skipped = 0;
    for (let i = 0; i < chosen.length; i += BATCH) {
      const items = chosen.slice(i, i + BATCH).map(({ question, answer, keywords }) => ({ question, answer: answer.trim(), keywords }));
      const result = await request<{ added: number; skipped: number }>('/faqs/bulk', 'POST', { items });
      added += result.added;
      skipped += result.skipped;
    }
    setPairs([]);
    onDone();
    return `${added} saved${skipped ? `, ${skipped} skipped because the question already exists` : ''}.`;
  });

  return (
    <Card title="Import earlier questions and replies">
      <Muted>A comment that matches one of these is answered without an AI call. Nothing is saved until you press Save.</Muted>
      <Actions>
        {channels?.filter((c) => c.type === 'facebook').map((c) => (
          <Button key={c._id} disabled={busy} onClick={() => run('Reading comments from Facebook…', async () =>
            review((await request<{ question: string; answer: string }[]>(`/channels/${c._id}/past-comments`)).map((p) => toPair(p.question, p.answer))))}>
            Get past comments from {c.name}
          </Button>
        ))}
        <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(EXAMPLE)}`} download="faq-example.csv">Download an example file</a>
      </Actions>
      <Muted>Or upload a CSV file: question, answer, keywords. In Excel, save as "CSV UTF-8".</Muted>
      <input type="file" accept=".csv,.tsv,.txt" aria-label="Upload questions and answers" disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void run('Reading…', async () => review(readFile(await file.text())));
          e.target.value = '';
        }} />
      <p role="status">{note}</p>
      {pairs.length > 0 && (
        <>
          <DataTable rows={pairs} keyOf={(p) => String(pairs.indexOf(p))} columns={[
            ['Use', (p) => <input type="checkbox" aria-label={`Use ${p.question}`} checked={p.use} onChange={(e) => change(p, { use: e.target.checked })} />],
            ['Question', (p) => p.question],
            ['Answer', (p) => <textarea rows={2} maxLength={2000} aria-label={`Answer to ${p.question}`} value={p.answer} onChange={(e) => change(p, { answer: e.target.value })} />],
            ['Check', (p) => p.warning],
          ]} />
          <Actions>
            <Button variant="primary" disabled={busy || !chosen.length} onClick={save}>Save {chosen.length} answers</Button>
            <Button disabled={busy} onClick={() => { setPairs([]); setNote(''); }}>Cancel</Button>
          </Actions>
        </>
      )}
    </Card>
  );
}
