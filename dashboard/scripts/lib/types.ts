export type RawMessage = {
  lineStart: number;
  lineEnd: number;
  ts: Date;
  rawDate: string;
  sender: string | null;
  content: string;
};

export type SnapshotEntry = Record<string, number>;

export type Snapshot = {
  id: string;
  ts: string;
  monthKey: string;
  postedBy: string | null;
  source: "manual" | "metaai";
  entries: SnapshotEntry;
  sourceLines: [number, number];
  retroactive: boolean;
};

export type Classified =
  | { kind: "system"; msg: RawMessage }
  | { kind: "text"; msg: RawMessage }
  | { kind: "scoreboard_manual"; msg: RawMessage; monthLabel: string; entries: SnapshotEntry }
  | { kind: "scoreboard_metaai"; msg: RawMessage; monthLabel: string | null; entries: SnapshotEntry };

export type Participant = {
  canonical: string;
  slug: string;
  aliases: string[];
  whatsappNames: string[];
  ghost: boolean;
  firstSeen: string | null;
  lastSeen: string | null;
};

export type GymEvent = {
  date: string;
  weekday: number;
  person: string;
  monthKey: string;
  dateInferred: boolean;
  sourceSnapshotId: string;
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

export type ReconciliationRecord = {
  monthKey: string;
  person: string;
  finalCount: number;
  finalSnapshotId: string;
  conflicts: Array<{ snapshotId: string; ts: string; reportedCount: number; expectedMin: number }>;
};

export type ParserMeta = {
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
