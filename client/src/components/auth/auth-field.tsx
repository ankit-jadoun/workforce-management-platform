type Props = {
  label: string;
  name: string;
  type?: 'email' | 'password' | 'text';
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
};

export function AuthField({ label, name, type = 'text', autoComplete, minLength, maxLength }: Props) {
  return (
    <label className="auth-field" htmlFor={name}>
      <span>{label}</span>
      <input id={name} name={name} type={type} autoComplete={autoComplete}
        minLength={minLength} maxLength={maxLength} required />
    </label>
  );
}
