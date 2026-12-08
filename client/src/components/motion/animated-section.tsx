'use client';

import { motion } from 'motion/react';
import type { HTMLMotionProps } from 'motion/react';
import { animationConfig } from '@/animations/animation-config';
import { defaultTransition, fadeUp } from '@/animations/motion-variants';

type Props = HTMLMotionProps<'section'>;

export function AnimatedSection({ children, ...props }: Props) {
  return (
    <motion.section initial="hidden" whileInView="visible" viewport={animationConfig.viewport}
      variants={fadeUp} transition={defaultTransition} {...props}>
      {children}
    </motion.section>
  );
}
