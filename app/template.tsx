"use client"

import { motion } from "framer-motion";

/**
 * Her sayfa geçişinde çalışan yumuşak giriş animasyonu.
 * Yalnızca opaklık + küçük dikey kayma kullanılır; animasyon bitince
 * transform "none" olur, böylece sayfalardaki fixed öğeler etkilenmez.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
