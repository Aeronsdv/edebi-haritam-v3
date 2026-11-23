"use client";

import * as React from "react";
import { AnimatePresence, motion, useScroll, useMotionValueEvent } from "framer-motion";
import { ArrowUp } from "lucide-react";

/** Uzun sayfalarda beliren, sayfa ilerlemesini halka olarak gösteren "yukarı çık" düğmesi. */
export default function ScrollToTop() {
  const { scrollY, scrollYProgress } = useScroll();
  const [visible, setVisible] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  useMotionValueEvent(scrollY, "change", (v) => setVisible(v > 900));
  useMotionValueEvent(scrollYProgress, "change", setProgress);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          key="to-top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          initial={{ opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 10 }}
          transition={{ type: "spring", stiffness: 420, damping: 30 }}
          whileTap={{ scale: 0.92 }}
          aria-label="Sayfanın başına dön"
          className="glass fixed bottom-[5.6rem] right-4 z-40 flex size-11 items-center justify-center rounded-full border border-black/[0.06] text-neutral-700 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.3)] dark:border-white/10 dark:text-neutral-200 lg:bottom-20 lg:left-5 lg:right-auto"
        >
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 44 44" aria-hidden>
            <motion.circle
              cx="22"
              cy="22"
              r="20.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-blue-600 dark:text-blue-400"
              initial={false}
              animate={{ pathLength: progress }}
              transition={{ duration: 0 }}
            />
          </svg>
          <ArrowUp className="size-[18px]" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
