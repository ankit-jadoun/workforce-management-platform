'use client';

import { motion } from 'motion/react';
import type { ReactNode } from 'react';

type Props = { children: ReactNode; href?: string; onClick?: () => void };

export function SmoothButton({ children, href, onClick }: Props) {
  const sharedProps = {
    className: 'smooth-button',
    whileHover: { y: -2 },
    whileTap: { scale: 0.98 },
    transition: { duration: 0.2 },
  };

  return (
    href ? (
      <motion.a href={href} {...sharedProps}>{children}</motion.a>
    ) : (
      <motion.button type="button" onClick={onClick} {...sharedProps}>{children}</motion.button>
    )
  );
}
