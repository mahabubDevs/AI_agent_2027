import { FormEvent, ReactNode, useState } from 'react';
import { Button } from './Button';
import styles from './ui.module.css';

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'textarea' | 'checkbox' | 'select';
  options?: { value: string; label: string }[];
  optional?: boolean;
}
export type Values = Record<string, any>;

interface Props {
  fields: Field[];
  initial?: Values;
  submit: string;
  onSubmit: (values: Values) => Promise<string | void>;
  onChange?: (values: Values) => void;
  /** Empties the form after a save. The confirmation stays visible. */
  clearOnSave?: boolean;
  children?: ReactNode;
}

export function Form({ fields, initial = {}, submit, onSubmit, onChange, clearOnSave, children }: Props) {
  const [values, setValues] = useState<Values>(initial);
  const [note, setNote] = useState({ text: '', bad: false });
  const [busy, setBusy] = useState(false);

  async function send(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const warning = await onSubmit(values);
      setNote({ text: warning || 'Saved', bad: false });
      if (clearOnSave && !warning) setValues(initial);
    } catch (e) {
      setNote({ text: (e as Error).message, bad: true });
    }
    setBusy(false);
  }

  return (
    <form className={styles.form} onSubmit={send}>
      {fields.map((f) => {
        const set = (value: unknown) => {
          const next = { ...values, [f.name]: value };
          setValues(next);
          onChange?.(next);
        };
        if (f.type === 'checkbox') {
          return (
            <label key={f.name} className={styles.checkbox}>
              <input type="checkbox" checked={!!values[f.name]} onChange={(e) => set(e.target.checked)} />
              {f.label}
            </label>
          );
        }
        const common = { className: styles.input, required: !f.optional, value: values[f.name] ?? '' };
        return (
          <label key={f.name} className={styles.field}>
            {f.label}
            {f.type === 'textarea' ? (
              <textarea rows={4} {...common} onChange={(e) => set(e.target.value)} />
            ) : f.type === 'select' ? (
              <select {...common} onChange={(e) => set(e.target.value)}>
                <option value="" disabled>Choose…</option>
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <input type={f.type ?? 'text'} step="any" {...common} onChange={(e) => set(e.target.value)} />
            )}
          </label>
        );
      })}
      {children}
      <Button type="submit" variant="primary" disabled={busy}>{submit}</Button>
      {note.text && <p className={note.bad ? styles.bad : styles.good} role="status">{note.text}</p>}
    </form>
  );
}
