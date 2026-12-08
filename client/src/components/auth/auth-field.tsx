type Props = {
  label: string;
  name: string;
  type?: 'email' | 'password' | 'text';
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  inputMode?: 'numeric' | 'text';
};

export function AuthField({ label, name, type = 'text', autoComplete, minLength, maxLength, inputMode }: Props) {
  return (
    <label className="auth-field" htmlFor={name}>
      <span>{label}</span>
      <input id={name} name={name} type={type} autoComplete={autoComplete}
        minLength={minLength} maxLength={maxLength} inputMode={inputMode} required />
    </label>
  );
}
