"use client";

import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, LabelList, CartesianGrid } from "recharts";
import { monthKeyLabel } from "@/lib/analytics";

export function PersonMonthlyChart({ data }: { data: Array<{ monthKey: string; count: number }> }) {
  const formatted = data.map((d) => ({ ...d, label: monthKeyLabel(d.monthKey) }));
  return (
    <section className="rounded-2xl bg-white shadow-gym p-5 md:p-6">
      <h3 className="font-display text-2xl md:text-3xl text-brasil-azul mb-3">Linha do tempo</h3>
      <div className="h-72">
        <ResponsiveContainer>
          <BarChart data={formatted} margin={{ top: 20, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid stroke="#f1f5f9" strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
            <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
            <Tooltip
              cursor={{ fill: "rgba(0,156,59,0.06)" }}
              contentStyle={{ borderRadius: 10, border: "1px solid #e5e7eb", fontSize: 13 }}
            />
            <Bar dataKey="count" radius={[8, 8, 0, 0]} fill="#009C3B" animationDuration={900}>
              <LabelList dataKey="count" position="top" style={{ fontSize: 10, fontWeight: 700, fill: "#002776" }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
