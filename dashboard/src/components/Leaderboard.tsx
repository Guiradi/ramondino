"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { participants } from "@/lib/data";

type Entry = { name: string; count: number };

export function Leaderboard({
  entries,
  title,
  showLink = true,
  caption,
}: {
  entries: Entry[];
  title?: string;
  showLink?: boolean;
  caption?: string;
}) {
  const max = Math.max(1, ...entries.map((e) => e.count));

  return (
    <section className="rounded-2xl bg-white shadow-gym p-5 md:p-6">
      {title && (
        <div className="flex items-end justify-between mb-4">
          <h3 className="font-display text-2xl md:text-3xl text-brasil-azul">{title}</h3>
          {caption && <div className="text-xs text-zinc-500 uppercase tracking-widest">{caption}</div>}
        </div>
      )}
      <ol className="space-y-2">
        {entries.map((e, i) => {
          const slug = participants.find((p) => p.canonical === e.name)?.slug;
          const pct = (e.count / max) * 100;
          const row = (
            <div className="flex items-center gap-3 group">
              <span className="font-display text-2xl md:text-3xl w-10 text-center text-brasil-verde">
                {i + 1}º
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between mb-1">
                  <span className="font-display text-xl md:text-2xl text-brasil-azul truncate">{e.name}</span>
                  <span className="font-display text-xl md:text-2xl text-brasil-azul tabular-nums">{e.count}</span>
                </div>
                <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.9, delay: i * 0.05, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-brasil-verde via-brasil-amarelo to-brasil-amarelo-quente"
                  />
                </div>
              </div>
            </div>
          );
          return (
            <motion.li
              key={e.name}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
            >
              {slug && showLink ? (
                <Link href={`/pessoa/${slug}`} className="block rounded-xl px-2 py-1 hover:bg-zinc-50 transition">
                  {row}
                </Link>
              ) : (
                <div className="rounded-xl px-2 py-1">{row}</div>
              )}
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}
