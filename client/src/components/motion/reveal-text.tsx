'use client';

import { motion } from 'motion/react';
import type { HTMLMotionProps } from 'motion/react';
import { defaultTransition, fadeUp } from '@/animations/motion-variants';

type Props = HTMLMotionProps<'span'>;

export function RevealText({ children, ...props }: Props) {
  return (
    <motion.span initial="hidden" whileInView="visible"
      viewport={{ once: true, amount: 0.5 }} variants={fadeUp}
      transition={defaultTransition} {...props}>
      {children}
    </motion.span>
  );
}
