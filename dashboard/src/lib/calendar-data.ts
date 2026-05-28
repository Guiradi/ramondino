import { events, dailyLog } from "./data";

export function dayMapsForAllYears(): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const d of dailyLog) {
    const y = d.date.slice(0, 4);
    if (!out[y]) out[y] = {};
    out[y][d.date] = d.count;
  }
  return out;
}

export function dayMapsForPerson(person: string): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const ev of events) {
    if (ev.person !== person) continue;
    const y = ev.date.slice(0, 4);
    if (!out[y]) out[y] = {};
    out[y][ev.date] = (out[y][ev.date] ?? 0) + 1;
  }
  return out;
}
