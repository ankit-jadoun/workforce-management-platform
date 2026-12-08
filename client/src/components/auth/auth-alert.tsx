type Props = { kind: 'error' | 'success'; children: string };

export function AuthAlert({ kind, children }: Props) {
  return <p className={`auth-alert auth-alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</p>;
}
