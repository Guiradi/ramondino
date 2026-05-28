"use client";

import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, Cell, LabelList } from "recharts";
import { WEEKDAY_SHORT } from "@/lib/analytics";

const PALETTE = ["#94a3b8", "#009C3B", "#00B348", "#00C853", "#FFDF00", "#FFC400", "#FB8500"];

export function WeekdayChart({
  values,
  caption,
  title = "Dias da semana",
}: {
  values: number[];
  caption?: string;
  title?: string;
}) {
  const data = WEEKDAY_SHORT.map((day, i) => ({ day, count: values[i] ?? 0 }));

  return (
    <section className="rounded-2xl bg-white shadow-gym p-5 md:p-6">
      <div className="flex items-end justify-between mb-3">
        <h3 className="font-display text-2xl md:text-3xl text-brasil-azul">{title}</h3>
        {caption && <div className="text-xs text-zinc-500 uppercase tracking-widest">{caption}</div>}
      </div>
      <div className="h-64">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 20, right: 10, left: -10, bottom: 0 }}>
            <XAxis dataKey="day" tick={{ fontSize: 12, fontWeight: 700 }} stroke="#94a3b8" />
            <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
            <Tooltip
              cursor={{ fill: "rgba(0,156,59,0.08)" }}
              contentStyle={{ borderRadius: 10, border: "1px solid #e5e7eb", fontSize: 13 }}
            />
            <Bar dataKey="count" radius={[8, 8, 0, 0]} animationDuration={900}>
              <LabelList dataKey="count" position="top" style={{ fontSize: 11, fontWeight: 700, fill: "#002776" }} />
              {data.map((_, i) => (
                <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
