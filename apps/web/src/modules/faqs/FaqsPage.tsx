import { useState } from 'react';
import { list } from '../../shared/lib/format';
import { Catalogue } from '../../shared/ui';
import { ImportCard } from './ImportCard';
import type { Faq } from './types';

export function FaqsPage() {
  const [version, setVersion] = useState(0);
  return (
    <>
      <ImportCard onDone={() => setVersion((v) => v + 1)} />
      <Catalogue<Faq> key={version} path="/faqs" noun="FAQ" initial={{}}
        fields={[
          { name: 'question', label: 'Question' }, { name: 'answer', label: 'Answer', type: 'textarea' },
          { name: 'keywords', label: 'Keyword phrases, separated by commas', optional: true },
        ]}
        toForm={(f) => ({ ...f, keywords: f.keywords.join(', ') })}
        toBody={(v) => ({ question: v.question, answer: v.answer, keywords: list(v.keywords) })}
        columns={[['Question', (f) => f.question], ['Answer', (f) => f.answer], ['Keywords', (f) => f.keywords.join(', ')]]} />
    </>
  );
}
