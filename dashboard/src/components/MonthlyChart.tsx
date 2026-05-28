"use client";

import { useState } from "react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { monthlyTotals } from "@/lib/data";
import { monthKeyLabel } from "@/lib/analytics";

const PALETTE = [
  "#009C3B",
  "#FFDF00",
  "#002776",
  "#E2231A",
  "#7B2CBF",
  "#0096C7",
  "#FB8500",
  "#06D6A0",
  "#FF006E",
  "#8338EC",
  "#3A86FF",
  "#FB5607",
  "#588157",
  "#A4133C",
];

export function MonthlyChart({ persons }: { persons: string[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(persons.slice(0, 6)));

  const data = monthlyTotals.map((m) => {
    const row: Record<string, number | string> = { monthLabel: monthKeyLabel(m.monthKey), monthKey: m.monthKey };
    for (const p of persons) row[p] = m.totals[p] ?? 0;
    return row;
  });

  const toggle = (p: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  };

  return (
    <section className="rounded-2xl bg-white shadow-gym p-5 md:p-6">
      <div className="flex items-end justify-between mb-2">
        <h3 className="font-display text-2xl md:text-3xl text-brasil-azul">Evolução mensal</h3>
        <div className="text-xs text-zinc-500 uppercase tracking-widest">treinos por mês</div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {persons.map((p, i) => {
          const active = selected.has(p);
          const color = PALETTE[i % PALETTE.length];
          return (
            <button
              key={p}
              onClick={() => toggle(p)}
              className={`text-xs uppercase tracking-wide px-3 py-1 rounded-full border-2 font-bold transition ${
                active ? "text-white" : "text-zinc-500 bg-white"
              }`}
              style={{
                borderColor: color,
                backgroundColor: active ? color : undefined,
              }}
            >
              {p}
            </button>
          );
        })}
      </div>

      <div className="h-72 md:h-96">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
            <CartesianGrid stroke="#eee" strokeDasharray="3 3" />
            <XAxis dataKey="monthLabel" tick={{ fontSize: 12 }} stroke="#94a3b8" />
            <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
            <Tooltip
              contentStyle={{ borderRadius: 10, border: "1px solid #e5e7eb", fontSize: 13 }}
              labelStyle={{ fontWeight: 700, color: "#002776" }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {persons.map((p, i) => {
              if (!selected.has(p)) return null;
              return (
                <Line
                  key={p}
                  type="monotone"
                  dataKey={p}
                  stroke={PALETTE[i % PALETTE.length]}
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                  animationDuration={900}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
