import type { ButtonHTMLAttributes } from 'react';
import styles from './ui.module.css';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'danger' };

export function Button({ variant, type = 'button', ...props }: Props) {
  return <button {...props} type={type} className={`${styles.button} ${variant ? styles[variant] : ''}`} />;
}

/** Runs an action and reports a failure. */
export const attempt = (work: Promise<unknown>, then?: () => void) => work.then(then, (e: Error) => alert(e.message));
