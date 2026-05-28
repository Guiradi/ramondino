import eventsJson from "../../data/events.json";
import participantsJson from "../../data/participants.json";
import monthlyTotalsJson from "../../data/monthly_totals.json";
import dailyLogJson from "../../data/daily_log.json";
import snapshotsJson from "../../data/snapshots.json";
import metaJson from "../../data/meta.json";

export type Event = {
  date: string;
  weekday: number;
  person: string;
  monthKey: string;
  dateInferred: boolean;
  sourceSnapshotId: string;
};

export type Participant = {
  canonical: string;
  slug: string;
  aliases: string[];
  whatsappNames: string[];
  ghost: boolean;
  firstSeen: string | null;
  lastSeen: string | null;
};

export type MonthlyTotals = {
  monthKey: string;
  totals: Record<string, number>;
  total: number;
};

export type DailyLog = {
  date: string;
  people: string[];
  count: number;
};

export type Snapshot = {
  id: string;
  ts: string;
  monthKey: string;
  postedBy: string | null;
  source: "manual" | "metaai";
  entries: Record<string, number>;
  sourceLines: [number, number];
  retroactive: boolean;
};

export const events = eventsJson as unknown as Event[];
export const participants = participantsJson as unknown as Participant[];
export const monthlyTotals = monthlyTotalsJson as unknown as MonthlyTotals[];
export const dailyLog = dailyLogJson as unknown as DailyLog[];
export const snapshots = snapshotsJson as unknown as Snapshot[];
export const meta = metaJson as unknown as {
  parsedAt: string;
  sourceFile: string;
  sourceHash: string;
  parserVersion: string;
  totalLines: number;
  totalMessages: number;
  totalSnapshots: number;
  totalEvents: number;
  warnings: Array<{ line: number; msg: string }>;
};

export const activeParticipants = participants.filter((p) => !p.ghost);

export function participantBySlug(slug: string): Participant | undefined {
  return participants.find((p) => p.slug === slug);
}
