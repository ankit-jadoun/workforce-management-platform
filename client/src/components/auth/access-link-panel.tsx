import { Check, Copy, Link2 } from 'lucide-react';

export type ShareLink = { url: string; expiresAt: string };

export function AccessLinkPanel({ link, copied, onCopy }: {
  link: ShareLink; copied: boolean; onCopy: () => void;
}) {
  return <section className="access-link-panel" aria-label="Invitation link">
    <div className="access-link-heading"><span className="identity-icon"><Link2 size={16} /></span>
      <div><strong>Verification and setup link ready</strong>
        <span>Expires {new Date(link.expiresAt).toLocaleString()}</span></div>
    </div>
    <label className="auth-field" htmlFor="shareable-link"><span>Share this link manually</span>
      <input id="shareable-link" value={link.url} readOnly onFocus={(event) => event.currentTarget.select()} />
    </label>
    <button className="row-action" type="button" onClick={onCopy}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy link'}</button>
  </section>;
}
