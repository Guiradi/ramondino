import { cache } from "react";
import {
  events,
  monthlyTotals,
  dailyLog,
  snapshots,
  activeParticipants,
  type Event,
  type MonthlyTotals,
} from "./data";

export const WEEKDAY_LABELS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const WEEKDAY_SHORT = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

export const MONTH_LABELS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];
export const MONTH_LABELS_LONG = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export function monthKeyLabel(mk: string): string {
  const [y, m] = mk.split("-");
  return `${MONTH_LABELS[parseInt(m, 10) - 1]}/${y.slice(2)}`;
}

export function monthKeyLong(mk: string): string {
  const [y, m] = mk.split("-");
  return `${MONTH_LABELS_LONG[parseInt(m, 10) - 1]} ${y}`;
}

export const totalsByYear = cache((): Record<string, Record<string, number>> => {
  const out: Record<string, Record<string, number>> = {};
  for (const ev of events) {
    const y = ev.date.slice(0, 4);
    if (!out[y]) out[y] = {};
    out[y][ev.person] = (out[y][ev.person] ?? 0) + 1;
  }
  return out;
});

export const grandTotalByYear = cache((): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const ev of events) {
    const y = ev.date.slice(0, 4);
    out[y] = (out[y] ?? 0) + 1;
  }
  return out;
});

export const totalLifetime = cache((): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const ev of events) {
    out[ev.person] = (out[ev.person] ?? 0) + 1;
  }
  return out;
});

export function topByYear(year: string, n = 5): Array<[string, number]> {
  const t = totalsByYear()[year] ?? {};
  return Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, n);
}

export function topLifetime(n = 5): Array<[string, number]> {
  return Object.entries(totalLifetime()).sort((a, b) => b[1] - a[1]).slice(0, n);
}

export const currentMonthKey = cache((): string => {
  return monthlyTotals[monthlyTotals.length - 1]?.monthKey ?? "";
});

export const previousMonthKey = cache((): string => {
  const mks = monthlyTotals.map((m) => m.monthKey);
  return mks[mks.length - 2] ?? "";
});

export function rankingForMonth(monthKey: string): Array<[string, number]> {
  const m = monthlyTotals.find((x) => x.monthKey === monthKey);
  if (!m) return [];
  return Object.entries(m.totals).sort((a, b) => b[1] - a[1]);
}

export const weekdayDistribution = cache(
  (filter?: { year?: string; person?: string }): number[] => {
    const out = [0, 0, 0, 0, 0, 0, 0];
    for (const ev of events) {
      if (filter?.year && ev.date.slice(0, 4) !== filter.year) continue;
      if (filter?.person && ev.person !== filter.person) continue;
      out[ev.weekday] += 1;
    }
    return out;
  },
);

/** Retorna a maior sequência de dias consecutivos com pelo menos uma pessoa treinando no grupo. */
export const groupStreak = cache((): { current: number; longest: number; longestRange: [string, string] | null } => {
  const days = dailyLog.map((d) => d.date).sort();
  if (days.length === 0) return { current: 0, longest: 0, longestRange: null };

  let longest = 1;
  let current = 1;
  let longestStart = days[0];
  let longestEnd = days[0];
  let curStart = days[0];

  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1]);
    const next = new Date(days[i]);
    const diff = Math.round((next.getTime() - prev.getTime()) / 86_400_000);
    if (diff === 1) {
      current += 1;
    } else {
      current = 1;
      curStart = days[i];
    }
    if (current > longest) {
      longest = current;
      longestStart = curStart;
      longestEnd = days[i];
    }
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastDay = new Date(days[days.length - 1]);
  const sinceLast = Math.round((today.getTime() - lastDay.getTime()) / 86_400_000);
  return {
    current: sinceLast <= 1 ? current : 0,
    longest,
    longestRange: [longestStart, longestEnd],
  };
});

/** Maior sequência pessoal (dias consecutivos treinando) para uma pessoa. */
export function personStreak(person: string): { current: number; longest: number } {
  const days = events.filter((e) => e.person === person).map((e) => e.date).sort();
  const unique = Array.from(new Set(days));
  if (unique.length === 0) return { current: 0, longest: 0 };
  let longest = 1;
  let current = 1;
  for (let i = 1; i < unique.length; i++) {
    const prev = new Date(unique[i - 1]);
    const next = new Date(unique[i]);
    const diff = Math.round((next.getTime() - prev.getTime()) / 86_400_000);
    if (diff === 1) current += 1;
    else current = 1;
    if (current > longest) longest = current;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const last = new Date(unique[unique.length - 1]);
  const sinceLast = Math.round((today.getTime() - last.getTime()) / 86_400_000);
  return { current: sinceLast <= 2 ? current : 0, longest };
}

export function eventsForPerson(person: string): Event[] {
  return events.filter((e) => e.person === person);
}

/** Mais frequente dia da semana para uma pessoa (retorna idx + count). */
export function favoriteWeekday(person: string): { idx: number; count: number } | null {
  const arr = weekdayDistribution({ person });
  let best = -1;
  let bestCount = 0;
  for (let i = 0; i < 7; i++) {
    if (arr[i] > bestCount) {
      bestCount = arr[i];
      best = i;
    }
  }
  if (best < 0) return null;
  return { idx: best, count: bestCount };
}

/** Mês com mais treinos para uma pessoa. */
export function bestMonthFor(person: string): { monthKey: string; count: number } | null {
  const byMonth: Record<string, number> = {};
  for (const ev of events) {
    if (ev.person !== person) continue;
    byMonth[ev.monthKey] = (byMonth[ev.monthKey] ?? 0) + 1;
  }
  const entries = Object.entries(byMonth).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return null;
  return { monthKey: entries[0][0], count: entries[0][1] };
}

/** Retorna `monthlyTotals[person]` como série [{monthKey, count}]. */
export function monthlySeriesForPerson(person: string): Array<{ monthKey: string; count: number }> {
  return monthlyTotals.map((m) => ({ monthKey: m.monthKey, count: m.totals[person] ?? 0 }));
}

/** Soma total agregada de cada pessoa por (ano, monthKey). */
export function monthlySeriesAll(): MonthlyTotals[] {
  return monthlyTotals;
}

/** Agregação de quem mais postou snapshots ("scribes do grupo"). */
export const scribesRanking = cache((): Array<{ person: string; count: number; manual: number; metaai: number }> => {
  const counts: Record<string, { count: number; manual: number; metaai: number }> = {};
  for (const snap of snapshots) {
    const who = snap.postedBy;
    if (!who) continue;
    if (!counts[who]) counts[who] = { count: 0, manual: 0, metaai: 0 };
    counts[who].count += 1;
    if (snap.source === "manual") counts[who].manual += 1;
    else counts[who].metaai += 1;
  }
  return Object.entries(counts)
    .map(([person, v]) => ({ person, ...v }))
    .sort((a, b) => b.count - a.count);
});

/** Calendário (ano → dia → contagem de pessoas). */
export function calendarFor(year: string, person?: string): Map<string, number> {
  const m = new Map<string, number>();
  if (person) {
    for (const ev of events) {
      if (ev.person !== person) continue;
      if (ev.date.slice(0, 4) !== year) continue;
      m.set(ev.date, (m.get(ev.date) ?? 0) + 1);
    }
  } else {
    for (const d of dailyLog) {
      if (d.date.slice(0, 4) !== year) continue;
      m.set(d.date, d.count);
    }
  }
  return m;
}

/** Eventos do dia atual (28/05/2026). */
export const todaysEvents = cache((): Event[] => {
  const today = new Date();
  const ymd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return events.filter((e) => e.date === ymd);
});

/** Total agregado de um ano. */
export function totalForYear(year: string): number {
  return grandTotalByYear()[year] ?? 0;
}

export function listActivePersons(): string[] {
  return activeParticipants.map((p) => p.canonical);
}

export function listAllMonthKeys(): string[] {
  return monthlyTotals.map((m) => m.monthKey);
}

export function listYears(): string[] {
  const ys = new Set<string>();
  for (const m of monthlyTotals) ys.add(m.monthKey.slice(0, 4));
  return Array.from(ys).sort();
}
