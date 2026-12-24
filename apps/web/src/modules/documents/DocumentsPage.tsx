import { number } from '../../shared/lib/format';
import { Catalogue } from '../../shared/ui';
import { FileUpload } from './FileUpload';
import type { KnowledgeDocument } from './types';

export function DocumentsPage() {
  return (
    <Catalogue<KnowledgeDocument> path="/documents" noun="document" initial={{}}
      fields={[{ name: 'title', label: 'Title' }, { name: 'content', label: 'Text', type: 'textarea' }]}
      toBody={(v) => ({ title: v.title, content: v.content })}
      extra={(reload) => <FileUpload onDone={reload} />}
      columns={[['Title', (d) => d.title], ['Length', (d) => `${number(d.content.length)} characters`]]} />
  );
}
