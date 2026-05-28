"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { CountUp } from "./CountUp";
import { participantBySlug, participants } from "@/lib/data";

type Entry = [string, number];

const MEDALS = ["🥇", "🥈", "🥉"];
const TINTS = [
  "from-brasil-amarelo via-yellow-200 to-brasil-amarelo-quente text-brasil-azul shadow-podio",
  "from-zinc-100 via-zinc-200 to-zinc-300 text-zinc-800 shadow-gym",
  "from-amber-300 via-amber-400 to-amber-500 text-amber-950 shadow-gym",
];
const HEIGHTS = ["h-44 md:h-52", "h-36 md:h-44", "h-32 md:h-40"];
const ORDER = [1, 0, 2];

export function PodiumCards({ entries }: { entries: Entry[] }) {
  const top3 = entries.slice(0, 3);
  while (top3.length < 3) top3.push(["—", 0]);

  return (
    <div className="grid grid-cols-3 gap-3 md:gap-6 items-end">
      {ORDER.map((origIdx, displayIdx) => {
        const [name, count] = top3[origIdx];
        const slug = participants.find((p) => p.canonical === name)?.slug;
        return (
          <motion.div
            key={`${name}-${origIdx}`}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: displayIdx * 0.15 }}
            className="flex flex-col items-center"
          >
            <div className="text-4xl md:text-5xl mb-1 drop-shadow">{MEDALS[origIdx]}</div>
            {slug ? (
              <Link
                href={`/pessoa/${slug}`}
                className={`w-full rounded-2xl bg-gradient-to-b ${TINTS[origIdx]} ${HEIGHTS[origIdx]} flex flex-col items-center justify-center px-2 transition-transform hover:scale-[1.03]`}
              >
                <PodiumContent name={name} count={count} idx={origIdx} />
              </Link>
            ) : (
              <div
                className={`w-full rounded-2xl bg-gradient-to-b ${TINTS[origIdx]} ${HEIGHTS[origIdx]} flex flex-col items-center justify-center px-2`}
              >
                <PodiumContent name={name} count={count} idx={origIdx} />
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

function PodiumContent({ name, count, idx }: { name: string; count: number; idx: number }) {
  return (
    <>
      <div className="font-display text-2xl md:text-3xl truncate w-full text-center">{name}</div>
      <div className="font-display text-4xl md:text-6xl leading-none mt-1">
        <CountUp to={count} duration={1400 + idx * 200} />
      </div>
      <div className="text-xs uppercase tracking-wider font-semibold opacity-80 mt-1">treinos</div>
    </>
  );
}
