import type { Variants } from 'motion/react';

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

export const staggerChildren: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09 } },
};

export const softScale: Variants = {
  hidden: { opacity: 0, scale: 0.985, y: 12 },
  visible: { opacity: 1, scale: 1, y: 0 },
};

export const defaultTransition = { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const };
