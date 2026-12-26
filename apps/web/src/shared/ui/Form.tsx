import { Eye, EyeOff } from 'lucide-react';
import { FormEvent, ReactNode, useState } from 'react';
import { Button } from './Button';
import styles from './ui.module.css';

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'date' | 'textarea' | 'checkbox' | 'select';
  options?: { value: string; label: string }[];
  optional?: boolean;
  hint?: string;
  placeholder?: string;
  autoComplete?: string;
  minLength?: number;
  /** Adds a button that shows a typed password. */
  reveal?: boolean;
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
  const [shown, setShown] = useState(false);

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
        // Without this, browsers put the saved login into fields such as a Page ID or an API key.
        const autoComplete = f.autoComplete ?? (f.type === 'password' ? 'new-password' : 'off');
        const common = { className: styles.input, required: !f.optional, value: values[f.name] ?? '', placeholder: f.placeholder, autoComplete, minLength: f.minLength };
        return (
          <label key={f.name} className={styles.field}>
            {f.label}
            {f.type === 'textarea' ? (
              <textarea rows={4} {...common} onChange={(e) => set(e.target.value)} />
            ) : f.type === 'select' ? (
              <select className={common.className} required={common.required} value={common.value} onChange={(e) => set(e.target.value)}>
                <option value="" disabled>Choose…</option>
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <span className={styles.control}>
                <input type={f.reveal && shown ? 'text' : (f.type ?? 'text')} step="any" {...common} onChange={(e) => set(e.target.value)} />
                {f.reveal && (
                  <button type="button" className={styles.reveal} aria-pressed={shown} aria-label="Show password" onClick={() => setShown(!shown)}>
                    {shown ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
                  </button>
                )}
              </span>
            )}
            {f.hint && <small className={styles.hint}>{f.hint}</small>}
          </label>
        );
      })}
      {children}
      <Button type="submit" variant="primary" disabled={busy}>{submit}</Button>
      {note.text && <p className={note.bad ? styles.bad : styles.good} role="status">{note.text}</p>}
    </form>
  );
}
