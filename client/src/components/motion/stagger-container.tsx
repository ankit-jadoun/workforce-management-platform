'use client';

import { motion } from 'motion/react';
import type { HTMLMotionProps } from 'motion/react';
import { animationConfig } from '@/animations/animation-config';
import { staggerChildren } from '@/animations/motion-variants';

type Props = HTMLMotionProps<'div'>;

export function StaggerContainer({ children, ...props }: Props) {
  return (
    <motion.div initial="hidden" whileInView="visible" viewport={animationConfig.viewport}
      variants={staggerChildren} {...props}>
      {children}
    </motion.div>
  );
}
