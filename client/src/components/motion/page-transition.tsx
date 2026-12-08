'use client';

import { motion } from 'motion/react';
import type { HTMLMotionProps } from 'motion/react';
import { defaultTransition, fadeUp } from '@/animations/motion-variants';

type Props = HTMLMotionProps<'div'>;

export function PageTransition({ children, ...props }: Props) {
  return (
    <motion.div initial="hidden" animate="visible" variants={fadeUp}
      transition={defaultTransition} {...props}>
      {children}
    </motion.div>
  );
}
