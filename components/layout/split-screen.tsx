"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";

interface SplitScreenProps {
  leftPanel: ReactNode;
  rightPanel: ReactNode;
}

export function SplitScreen({ leftPanel, rightPanel }: SplitScreenProps) {
  return (
    <div className="h-screen w-screen overflow-hidden bg-[#0a0a0a] flex">
      {/* LEFT PANEL - The Agent */}
      <motion.div
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className="w-1/2 h-full border-r border-white/10 relative"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
        {leftPanel}
      </motion.div>

      {/* RIGHT PANEL - The Engine HUD */}
      <motion.div
        initial={{ opacity: 0, x: 50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="w-1/2 h-full relative"
      >
        <div className="absolute inset-0 bg-gradient-to-bl from-accent/5 via-transparent to-transparent pointer-events-none" />
        {rightPanel}
      </motion.div>
    </div>
  );
}
