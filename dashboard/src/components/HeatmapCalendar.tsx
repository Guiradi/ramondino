"use client";

import { Fragment, useMemo, useState } from "react";
import { motion } from "framer-motion";

const MONTH_NAMES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const WEEKDAY_LETTERS = ["D", "S", "T", "Q", "Q", "S", "S"];

export function HeatmapCalendar({
  yearOptions,
  defaultYear,
  dayMaps,
  maxValue,
  label = "treinos",
}: {
  yearOptions: string[];
  defaultYear: string;
  dayMaps: Record<string, Record<string, number>>;
  maxValue?: number;
  label?: string;
}) {
  const [year, setYear] = useState(defaultYear);
  const dayMap = useMemo(() => new Map(Object.entries(dayMaps[year] ?? {})), [dayMaps, year]);
  const max = maxValue ?? Math.max(1, ...Array.from(dayMap.values()));

  const yearStart = new Date(parseInt(year, 10), 0, 1);
  const yearEnd = new Date(parseInt(year, 10), 11, 31);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const firstSunday = new Date(yearStart);
  firstSunday.setDate(yearStart.getDate() - yearStart.getDay());

  const weeks: Array<Array<{ date: Date; inYear: boolean; count: number; future: boolean }>> = [];
  let cursor = new Date(firstSunday);
  while (cursor <= yearEnd || cursor.getDay() !== 0) {
    const week: Array<{ date: Date; inYear: boolean; count: number; future: boolean }> = [];
    for (let d = 0; d < 7; d++) {
      const ymd = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
      const count = dayMap.get(ymd) ?? 0;
      const inYear = cursor.getFullYear() === parseInt(year, 10);
      const future = cursor > today;
      week.push({ date: new Date(cursor), inYear, count, future });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
    if (cursor.getFullYear() > parseInt(year, 10) && cursor.getDay() === 0) break;
  }

  const monthMarkers: Array<{ week: number; label: string }> = [];
  let lastMonth = -1;
  weeks.forEach((w, i) => {
    const m = w.find((d) => d.inYear)?.date.getMonth();
    if (m !== undefined && m !== lastMonth) {
      monthMarkers.push({ week: i, label: MONTH_NAMES[m] });
      lastMonth = m;
    }
  });

  return (
    <section className="rounded-2xl bg-white shadow-gym p-5 md:p-6">
      <div className="flex flex-wrap items-end justify-between mb-3 gap-2">
        <h3 className="font-display text-2xl md:text-3xl text-brasil-azul">Calendário {year}</h3>
        <div className="flex gap-2">
          {yearOptions.map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wide border-2 transition ${
                y === year
                  ? "bg-brasil-verde text-white border-brasil-verde"
                  : "bg-white text-brasil-verde border-brasil-verde/40"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          <div className="grid" style={{ gridTemplateColumns: `auto repeat(${weeks.length}, 14px)`, gap: 3 }}>
            <div />
            {weeks.map((_, i) => {
              const marker = monthMarkers.find((mm) => mm.week === i);
              return (
                <div key={`m-${i}`} className="text-[10px] text-zinc-500 h-3 leading-none">
                  {marker?.label}
                </div>
              );
            })}
            {[0, 1, 2, 3, 4, 5, 6].map((dow) => (
              <Fragment key={`row-${dow}`}>
                <div className="text-[10px] text-zinc-400 pr-1 leading-none">
                  {dow % 2 === 1 ? WEEKDAY_LETTERS[dow] : ""}
                </div>
                {weeks.map((w, wi) => {
                  const day = w[dow];
                  const intensity = day.count === 0 ? 0 : Math.min(1, day.count / max);
                  const bg = day.future
                    ? "#f3f4f6"
                    : day.count === 0
                    ? "#e5e7eb"
                    : interpolateGreenYellow(intensity);
                  const opacity = day.inYear ? 1 : 0.25;
                  return (
                    <motion.div
                      key={`c-${wi}-${dow}`}
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity, scale: 1 }}
                      transition={{ duration: 0.2, delay: wi * 0.003 + dow * 0.01 }}
                      title={day.inYear ? `${formatDate(day.date)}: ${day.count} ${label}` : ""}
                      className="rounded-sm"
                      style={{ width: 14, height: 14, backgroundColor: bg }}
                    />
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-4 text-xs text-zinc-500">
        <span>menos</span>
        {[0, 0.25, 0.5, 0.75, 1].map((i) => (
          <div
            key={i}
            className="rounded-sm"
            style={{ width: 14, height: 14, backgroundColor: i === 0 ? "#e5e7eb" : interpolateGreenYellow(i) }}
          />
        ))}
        <span>mais</span>
      </div>
    </section>
  );
}

function interpolateGreenYellow(t: number): string {
  const start = { r: 200, g: 235, b: 200 };
  const verde = { r: 0, g: 156, b: 59 };
  const amarelo = { r: 255, g: 196, b: 0 };
  if (t < 0.5) {
    const k = t / 0.5;
    return `rgb(${mix(start.r, verde.r, k)},${mix(start.g, verde.g, k)},${mix(start.b, verde.b, k)})`;
  }
  const k = (t - 0.5) / 0.5;
  return `rgb(${mix(verde.r, amarelo.r, k)},${mix(verde.g, amarelo.g, k)},${mix(verde.b, amarelo.b, k)})`;
}

function mix(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

function formatDate(d: Date) {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}
