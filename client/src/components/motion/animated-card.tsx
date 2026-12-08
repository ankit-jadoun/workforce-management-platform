'use client';

import { motion } from 'motion/react';
import type { HTMLMotionProps } from 'motion/react';
import { defaultTransition, softScale } from '@/animations/motion-variants';

type Props = HTMLMotionProps<'article'> & { delay?: number };

export function AnimatedCard({ children, delay = 0, ...props }: Props) {
  return (
    <motion.article initial="hidden" whileInView="visible"
      viewport={{ once: true, amount: 0.12 }} variants={softScale}
      transition={{ ...defaultTransition, delay }} {...props}>
      {children}
    </motion.article>
  );
}
