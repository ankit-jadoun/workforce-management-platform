import Link from 'next/link';
import { Sparkles } from 'lucide-react';

type Props = { href?: string };

export function BrandMark({ href = '/' }: Props) {
  return (
    <Link className="brand-mark" href={href} aria-label="Workforce home">
      <span className="brand-symbol"><Sparkles size={17} strokeWidth={2.3} /></span>
      <span className="brand-name">workforce<span> / studio</span></span>
    </Link>
  );
}
