import { Card, Form } from '../../shared/ui';
import { channelsApi } from './api';
import { COMMENT_MODES } from './commentModes';
import { MetaAppCard } from './MetaAppCard';

/** For a business that uses its own Meta app, and for WhatsApp. */
export function OwnAppSetup({ onDone }: { onDone: () => void }) {
  return (
    <>
      <MetaAppCard />
      <Card title="2. Connect a Page or number">
        <Form clearOnSave submit="Connect" initial={{ type: 'facebook', commentMode: 'public' }}
          fields={[
            { name: 'type', label: 'Type', type: 'select', options: [{ value: 'facebook', label: 'Facebook Page' }, { value: 'whatsapp', label: 'WhatsApp number' }] },
            { name: 'externalId', label: 'Page ID or WhatsApp phone number ID', placeholder: 'Example: 123456789012345', hint: 'Numbers only. On Facebook: your Page → About → Page transparency → Page ID.' },
            { name: 'name', label: 'Name', placeholder: 'Example: Lucky Shop', hint: 'Any name you will recognise' },
            { name: 'accessToken', label: 'Access token', type: 'password', hint: 'The Page access token from your Meta app. Not your login password. It is exchanged for a long-lasting one.' },
            { name: 'commentMode', label: 'Comment replies (Facebook Page only)', type: 'select', options: COMMENT_MODES },
          ]}
          onSubmit={async (values) => {
            const { warning } = await channelsApi.connect(values);
            onDone();
            return warning;
          }} />
      </Card>
    </>
  );
}
