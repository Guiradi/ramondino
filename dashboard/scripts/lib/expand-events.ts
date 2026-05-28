import type { GymEvent } from "./types.js";
import type { Timeline } from "./reconcile.js";

/**
 * A partir da timeline reconciliada, gera eventos individuais de treino.
 *
 * Se a contagem de uma pessoa pula de 0 → 3 entre o início do mês e o primeiro
 * snapshot, atribui 3 eventos distribuídos uniformemente. Se sobe 3 → 5 entre
 * dois snapshots, atribui 2 eventos no intervalo.
 *
 * Marca `dateInferred: true` quando o evento foi distribuído (não bate
 * exatamente com a data de um snapshot).
 */
export function expandEvents(timeline: Timeline): GymEvent[] {
  const events: GymEvent[] = [];

  for (const [monthKey, byPerson] of timeline) {
    const [yearStr, monthStr] = monthKey.split("-");
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0);

    for (const [person, series] of byPerson) {
      let prevDate = monthStart;
      let prevCount = 0;

      for (const point of series) {
        const ptDate = new Date(point.ts);
        const targetDay = clampDay(ptDate, monthStart, monthEnd);
        const delta = point.count - prevCount;

        if (delta <= 0) {
          prevDate = ptDate;
          prevCount = point.count;
          continue;
        }

        const dates = distributeDates(prevDate, targetDay, delta, monthStart, monthEnd);
        const inferred = dates.length > 1 || sameDay(targetDay, dates[dates.length - 1]) === false;

        for (let i = 0; i < dates.length; i++) {
          const d = dates[i];
          const isLastAndOnTarget = i === dates.length - 1 && sameDay(d, targetDay);
          events.push({
            date: ymd(d),
            weekday: d.getDay(),
            person,
            monthKey,
            dateInferred: !isLastAndOnTarget,
            sourceSnapshotId: point.snapshotId,
          });
        }
        prevDate = ptDate;
        prevCount = point.count;
      }
    }
  }

  events.sort((a, b) => (a.date === b.date ? a.person.localeCompare(b.person) : a.date.localeCompare(b.date)));
  return events;
}

function distributeDates(start: Date, end: Date, n: number, monthStart: Date, monthEnd: Date): Date[] {
  const lo = clampDay(start, monthStart, monthEnd);
  const hi = clampDay(end, monthStart, monthEnd);
  const days = Math.max(0, daysBetween(lo, hi));

  if (n === 1) return [hi];

  if (days === 0) return Array(n).fill(hi);

  const dates: Date[] = [];
  for (let i = 0; i < n; i++) {
    const frac = (i + 1) / n;
    const offset = Math.round(days * frac);
    const d = new Date(lo.getFullYear(), lo.getMonth(), lo.getDate() + offset);
    dates.push(d);
  }
  return dates;
}

function clampDay(d: Date, lo: Date, hi: Date): Date {
  if (d < lo) return new Date(lo);
  if (d > hi) return new Date(hi);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function daysBetween(a: Date, b: Date): number {
  const ms = b.getTime() - a.getTime();
  return Math.round(ms / 86_400_000);
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
