import { useState } from 'react';
import { date } from '../../shared/lib/format';
import { Actions, Button, Card, Form, Muted } from '../../shared/ui';
import { businessesApi } from './api';
import type { Business } from './types';

const DAY = 86_400_000;
const dayOf = (time: number) => new Intl.DateTimeFormat('en-CA').format(new Date(time));

/** Gives a business more time by hand, without a payment. */
export function ValidUntilCard({ business: b, onDone, onClose }: { business: Business; onDone: () => void; onClose: () => void }) {
  const from = Math.max(Date.now(), b.validUntil ? Date.parse(b.validUntil) : 0);
  const [day, setDay] = useState(dayOf(from + 30 * DAY));
  return (
    <Card title={`${b.name}: how long the service works`}>
      <Muted>
        Now: {b.billingStatus}{b.validUntil && `, until ${date(b.validUntil)}`}. No payment is needed.
        {b.billingStatus === 'inactive' && ' Saving a date starts the service again as a trial.'}
      </Muted>
      <Actions>
        {[7, 30, 90, 365].map((n) => <Button key={n} onClick={() => setDay(dayOf(from + n * DAY))}>+{n} days</Button>)}
      </Actions>
      <Form key={day} submit="Save date" initial={{ day }} fields={[{ name: 'day', label: 'Last day', type: 'date' }]}
        onSubmit={async (v) => {
          await businessesApi.update(b._id, { validUntil: v.day });
          onDone();
          onClose();
        }} />
      <Button onClick={onClose}>Cancel</Button>
    </Card>
  );
}
