import type { Variants } from 'framer-motion';

export const easeOut = [0.22, 1, 0.36, 1] as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, ease: easeOut },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.14 },
  },
};

export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.97, y: 10 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.24, ease: easeOut },
  },
  exit: {
    opacity: 0,
    scale: 0.985,
    y: 4,
    transition: { duration: 0.16 },
  },
};

export const statGroup: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};

export const pillSpring = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.75,
};
