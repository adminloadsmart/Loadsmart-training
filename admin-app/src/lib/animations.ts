import type { HTMLMotionProps } from 'framer-motion';

const MAX_REVEAL_Y = 28;
const MAX_REVEAL_DURATION = 0.6;
const MIN_REVEAL_Y = 4;
const MIN_REVEAL_DURATION = 0.2;

// const MAX_REVEAL_Y = 8;
// const MAX_REVEAL_DURATION = 0.2;
// const MIN_REVEAL_Y = 4;
// const MIN_REVEAL_DURATION = 0.12;

type RevealMotion = Pick<
  HTMLMotionProps<'div'>,
  'initial' | 'animate' | 'exit' | 'transition'
>;

export function getOrderedRevealMotion(order = 0): RevealMotion {
  const normalizedOrder = Math.max(0, order);
  const y = Math.min(MAX_REVEAL_Y, MIN_REVEAL_Y + normalizedOrder * 2.25);
  const duration = Math.min(
    MAX_REVEAL_DURATION,
    MIN_REVEAL_DURATION + normalizedOrder * 0.005
  );

  return {
    initial: { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: Math.min(y, MIN_REVEAL_Y) },
    transition: {
      duration,
      ease: 'linear', //easeInOut
    },
  };
}

export const cardRevealMotion = {
  initial: { opacity: 0, y: MAX_REVEAL_Y },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: MIN_REVEAL_Y },
  transition: {
    duration: MAX_REVEAL_DURATION,
    ease: 'easeIn', //easeInOut
  },
} satisfies RevealMotion;
