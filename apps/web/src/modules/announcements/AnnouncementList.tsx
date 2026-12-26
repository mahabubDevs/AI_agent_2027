import { Badge, Catalogue, type Column, type Field } from '../../shared/ui';
import type { Announcement } from './types';

const today = () => new Intl.DateTimeFormat('en-CA').format(new Date());

function When({ row }: { row: Announcement }) {
  if (row.endsOn && row.endsOn < today()) return <Badge tone="bad">Ended</Badge>;
  if (row.startsOn && row.startsOn > today()) return <Badge>Starts later</Badge>;
  return <Badge tone="good">In use</Badge>;
}

const DAYS: Field[] = [
  { name: 'startsOn', label: 'First day', type: 'date', optional: true, hint: 'Leave empty to start now' },
  { name: 'endsOn', label: 'Last day', type: 'date', optional: true, hint: 'The AI stops using it after this day. Leave empty if there is no end.' },
];
const COLUMNS: Column<Announcement>[] = [
  ['Title', (a) => a.title], ['Details', (a) => a.details],
  ['Days', (a) => `${a.startsOn ?? 'Now'} to ${a.endsOn ?? 'no end'}`], ['Status', (a) => <When row={a} />],
];

/** Offers and company updates have the same shape and differ only in wording. */
export function AnnouncementList({ kind, noun, title, details }: { kind: 'offers' | 'updates'; noun: string; title: string; details: string }) {
  return (
    <Catalogue<Announcement> path={`/announcements/${kind}`} noun={noun} initial={{}} columns={COLUMNS}
      fields={[
        { name: 'title', label: 'Title', placeholder: title },
        { name: 'details', label: 'Details', type: 'textarea', placeholder: details, hint: 'Write everything a customer may ask: price, rules, how to get it' },
        ...DAYS,
      ]}
      toForm={(a) => ({ ...a, startsOn: a.startsOn ?? '', endsOn: a.endsOn ?? '' })}
      toBody={(v) => ({ title: v.title, details: v.details, startsOn: v.startsOn || null, endsOn: v.endsOn || null })} />
  );
}
