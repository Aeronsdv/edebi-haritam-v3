"use client"

import { motion } from "framer-motion";

/**
 * Sayfa arkasındaki yumuşak "aurora" ışık katmanı.
 * Apple tarzı, dikkat dağıtmayan, yavaş hareket eden renk bulutları.
 */
const BackSpark = () => {
  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div
        className="absolute -top-[30%] left-1/2 h-[70vh] w-[90vw] -translate-x-1/2 rounded-full blur-[120px] animate-aurora bg-[radial-gradient(closest-side,var(--aurora-1),transparent)]"
      />
      <div
        className="absolute -top-[10%] -left-[10%] h-[50vh] w-[50vw] rounded-full blur-[120px] animate-aurora [animation-delay:-6s] bg-[radial-gradient(closest-side,var(--aurora-2),transparent)]"
      />
      <div
        className="absolute top-[5%] -right-[15%] h-[45vh] w-[45vw] rounded-full blur-[120px] animate-aurora [animation-delay:-12s] bg-[radial-gradient(closest-side,var(--aurora-3),transparent)]"
      />
      {/* İnce kâğıt dokusu */}
      <div
        className="paper-noise absolute inset-0 opacity-[0.025] mix-blend-overlay dark:opacity-[0.04]"
      />
    </motion.div>
  );
};

export default BackSpark;
