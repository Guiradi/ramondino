"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { participants } from "@/lib/data";

type Entry = [string, number];

export function HallOfFame({
  columns,
}: {
  columns: Array<{ title: string; entries: Entry[]; accent?: "verde" | "amarelo" | "azul" }>;
}) {
  return (
    <section className="grid md:grid-cols-3 gap-4">
      {columns.map((col, i) => {
        const accent =
          col.accent === "amarelo"
            ? "from-brasil-amarelo-quente/15 to-brasil-amarelo/10 border-brasil-amarelo"
            : col.accent === "azul"
            ? "from-brasil-azul/10 to-blue-100 border-brasil-azul"
            : "from-brasil-verde/15 to-green-100 border-brasil-verde";
        return (
          <motion.div
            key={col.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className={`rounded-2xl bg-gradient-to-br ${accent} border-2 p-5 shadow-gym`}
          >
            <h4 className="font-display text-xl md:text-2xl text-brasil-azul mb-3 uppercase tracking-wide">
              {col.title}
            </h4>
            <ol className="space-y-1.5">
              {col.entries.map((e, idx) => {
                const slug = participants.find((p) => p.canonical === e[0])?.slug;
                const content = (
                  <span className="flex items-baseline justify-between">
                    <span className="flex items-baseline gap-2 min-w-0">
                      <span className="font-display text-lg text-brasil-verde w-6">{idx + 1}º</span>
                      <span className="font-semibold text-brasil-azul truncate">{e[0]}</span>
                    </span>
                    <span className="font-display text-xl text-brasil-azul tabular-nums">{e[1]}</span>
                  </span>
                );
                return (
                  <li key={e[0]}>
                    {slug ? (
                      <Link href={`/pessoa/${slug}`} className="block px-2 py-1 rounded-md hover:bg-white/60">
                        {content}
                      </Link>
                    ) : (
                      <div className="px-2 py-1">{content}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </motion.div>
        );
      })}
    </section>
  );
}
