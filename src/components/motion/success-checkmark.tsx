'use client';

import { motion, useReducedMotion } from 'framer-motion';

export function SuccessCheckmark() {
  const reduce = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      initial={reduce ? false : { scale: 0.84, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: reduce ? 0 : 0.25 }}
      className="relative grid size-20 place-items-center rounded-full bg-[#E7F4E9]"
    >
      {!reduce && (
        <motion.span
          aria-hidden
          initial={{ scale: 0.9, opacity: 0.35 }}
          animate={{ scale: 1.24, opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 rounded-full border border-[#22673B]/35"
        />
      )}
      <motion.svg
        viewBox="0 0 48 48"
        className="h-12 w-12"
        fill="none"
        stroke="#22673B"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <motion.circle
          cx="24"
          cy="24"
          r="19"
          initial={reduce ? false : { pathLength: 0, opacity: 0.5 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: reduce ? 0 : 0.32 }}
        />
        <motion.path
          d="M15.5 24.5l5.5 5.5 11.5-12"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: reduce ? 0 : 0.32,
            delay: reduce ? 0 : 0.22,
          }}
        />
      </motion.svg>
    </motion.div>
  );
}
