// src/motion.ts

/** 'auto' when the person asked the system for less motion, otherwise 'smooth'. */
export const scrollBehavior = (): ScrollBehavior => {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  } catch {
    return 'auto';
  }
};
