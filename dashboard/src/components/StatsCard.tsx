"use client";

import { motion } from "framer-motion";
import { CountUp } from "./CountUp";

export function StatsCard({
  label,
  value,
  caption,
  emoji,
  accent = "verde",
  delay = 0,
}: {
  label: string;
  value: number;
  caption?: string;
  emoji?: string;
  accent?: "verde" | "amarelo" | "azul";
  delay?: number;
}) {
  const accentClass = {
    verde: "from-brasil-verde to-brasil-verde-escuro text-white",
    amarelo: "from-brasil-amarelo-quente to-brasil-amarelo text-brasil-azul",
    azul: "from-brasil-azul to-blue-900 text-white",
  }[accent];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${accentClass} shadow-gym p-6`}
    >
      {emoji && <div className="absolute right-4 top-4 text-4xl opacity-20">{emoji}</div>}
      <div className="text-xs uppercase tracking-widest font-bold opacity-80">{label}</div>
      <div className="font-display text-5xl md:text-6xl mt-1 leading-none">
        <CountUp to={value} />
      </div>
      {caption && <div className="text-sm mt-2 opacity-90">{caption}</div>}
    </motion.div>
  );
}
