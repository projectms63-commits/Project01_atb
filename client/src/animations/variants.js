// Reusable Framer Motion variants — purposeful, accessible, mobile-optimised

export const EASE_LUXURY = [0.22, 1, 0.36, 1];

export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, delay, ease: EASE_LUXURY },
  }),
};

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: (delay = 0) => ({
    opacity: 1,
    transition: { duration: 0.55, delay, ease: EASE_LUXURY },
  }),
};

export const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE_LUXURY },
  },
};

export const heroHeadlineReveal = {
  hidden: { opacity: 0, y: 32 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.75, delay: i * 0.14, ease: EASE_LUXURY },
  }),
};

export const sectionReveal = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EASE_LUXURY },
  },
};

export const cardHover = {
  rest: { y: 0 },
  hover: { y: -4, transition: { duration: 0.3, ease: EASE_LUXURY } },
};

export const floatingJasmine = {
  animate: {
    y: [0, -10, 0],
    rotate: [0, 3, -2, 0],
    transition: {
      duration: 6.5,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

export const pageTransition = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE_LUXURY } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

export const toastVariant = {
  initial: { opacity: 0, y: 16, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.28, ease: EASE_LUXURY } },
  exit: { opacity: 0, y: 10, scale: 0.95, transition: { duration: 0.2 } },
};
