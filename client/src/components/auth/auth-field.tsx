import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type Props = {
  label: string;
  name: string;
  type?: 'email' | 'password' | 'text';
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  inputMode?: 'numeric' | 'text';
  revealable?: boolean;
};

export function AuthField({ label, name, type = 'text', autoComplete, minLength, maxLength, inputMode, revealable = false }: Props) {
  const [visible, setVisible] = useState(false);
  const input = <input id={name} name={name} type={visible ? 'text' : type} autoComplete={autoComplete}
    minLength={minLength} maxLength={maxLength} inputMode={inputMode} required />;
  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>
      {type === 'password' && revealable ? <span className="auth-password-control">
        {input}
        <button className="auth-password-toggle" type="button" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={visible} onClick={() => setVisible((value) => !value)}>
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span> : input}
    </div>
  );
}
