import { useState } from 'react';
import { request } from '../../shared/api/client';
import { Muted } from '../../shared/ui';

export function FileUpload({ onDone }: { onDone: () => void }) {
  const [note, setNote] = useState('');
  async function upload(file: File) {
    const form = new FormData();
    form.append('file', file);
    setNote('Uploading…');
    try {
      await request('/documents/upload', 'POST', form);
      setNote(`${file.name} added`);
      onDone();
    } catch (e) {
      setNote((e as Error).message);
    }
  }
  return (
    <>
      <Muted>Or upload a PDF, Word (.docx), TXT or MD file, up to 5 MB.</Muted>
      <input type="file" accept=".pdf,.docx,.txt,.md" aria-label="Upload a document"
        onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ''; }} />
      <p role="status">{note}</p>
    </>
  );
}
