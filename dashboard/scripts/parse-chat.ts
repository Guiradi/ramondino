import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { tokenize } from "./lib/tokenize.js";
import { classify, resolveMonthKey } from "./lib/classify.js";
import { reconcile } from "./lib/reconcile.js";
import { expandEvents } from "./lib/expand-events.js";
import {
  CANONICAL_NAMES,
  resolveCanonical,
  slugFor,
} from "./lib/normalize.js";
import type {
  DailyLog,
  MonthlyTotals,
  Participant,
  ParserMeta,
  Snapshot,
} from "./lib/types.js";

const PARSER_VERSION = "1.0.0";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const SOURCE_CANDIDATES = [
  resolve(ROOT, "source", "chat.txt"),
  resolve(ROOT, "..", "WhatsApp Chat with Projeto RAMON DINO.txt"),
];
const DATA_DIR = resolve(ROOT, "data");

function findSource(): string | null {
  for (const path of SOURCE_CANDIDATES) {
    if (existsSync(path)) return path;
  }
  return null;
}

function main() {
  const SOURCE = findSource();
  if (!SOURCE) {
    console.warn(
      `[parse-chat] AVISO: arquivo fonte não encontrado em ${SOURCE_CANDIDATES.join(" ou ")}`,
    );
    console.warn(`[parse-chat] Pulando re-parse — usando JSONs existentes em ${DATA_DIR}`);
    return;
  }
  console.log(`[parse-chat] lendo ${SOURCE}`);
  const raw = readFileSync(SOURCE, "utf8");
  const hash = createHash("sha256").update(raw).digest("hex");

  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

  const metaPath = join(DATA_DIR, "meta.json");
  if (existsSync(metaPath)) {
    try {
      const prev: ParserMeta = JSON.parse(readFileSync(metaPath, "utf8"));
      if (prev.sourceHash === hash && prev.parserVersion === PARSER_VERSION) {
        console.log(`[parse-chat] cache hit (hash inalterado), pulando re-parse`);
        return;
      }
    } catch {
      /* sigamos */
    }
  }

  const warnings: Array<{ line: number; msg: string }> = [];
  console.log(`[parse-chat] tokenizando...`);
  const messages = tokenize(raw);
  console.log(`[parse-chat] ${messages.length} mensagens identificadas`);

  console.log(`[parse-chat] classificando e construindo snapshots...`);
  const snapshots: Snapshot[] = [];
  const whatsappNamesByCanonical: Map<string, Set<string>> = new Map();

  for (const msg of messages) {
    if (msg.sender) {
      const senderCanonical = resolveCanonical(msg.sender);
      if (senderCanonical) {
        if (!whatsappNamesByCanonical.has(senderCanonical)) {
          whatsappNamesByCanonical.set(senderCanonical, new Set());
        }
        whatsappNamesByCanonical.get(senderCanonical)!.add(msg.sender);
      }
    }

    const c = classify(msg);
    if (c.kind === "scoreboard_manual" || c.kind === "scoreboard_metaai") {
      const resolved = resolveMonthKey(c.monthLabel ?? null, msg.ts);
      if (!resolved) {
        warnings.push({ line: msg.lineStart, msg: `monthLabel inválido: ${c.monthLabel}` });
        continue;
      }
      const id = `s${snapshots.length}_${msg.lineStart}`;
      let postedBy: string | null = null;
      if (msg.sender) {
        postedBy = resolveCanonical(msg.sender) ?? msg.sender;
      }
      snapshots.push({
        id,
        ts: msg.ts.toISOString(),
        monthKey: resolved.monthKey,
        postedBy,
        source: c.kind === "scoreboard_manual" ? "manual" : "metaai",
        entries: c.entries,
        sourceLines: [msg.lineStart, msg.lineEnd],
        retroactive: resolved.retroactive,
      });
    }
  }

  console.log(`[parse-chat] ${snapshots.length} snapshots de pontuação extraídos`);

  console.log(`[parse-chat] reconciliando...`);
  const { timeline, finalCounts, reconciliation } = reconcile(snapshots);

  console.log(`[parse-chat] expandindo eventos...`);
  const events = expandEvents(timeline);
  console.log(`[parse-chat] ${events.length} eventos de treino gerados`);

  const monthlyTotals: MonthlyTotals[] = [];
  const mks = Array.from(finalCounts.keys()).sort();
  for (const mk of mks) {
    const totals: Record<string, number> = {};
    let total = 0;
    for (const [person, count] of finalCounts.get(mk)!) {
      totals[person] = count;
      total += count;
    }
    monthlyTotals.push({ monthKey: mk, totals, total });
  }

  const dailyMap: Map<string, Set<string>> = new Map();
  for (const ev of events) {
    if (!dailyMap.has(ev.date)) dailyMap.set(ev.date, new Set());
    dailyMap.get(ev.date)!.add(ev.person);
  }
  const dailyLog: DailyLog[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, set]) => ({ date, people: Array.from(set).sort(), count: set.size }));

  const participantStats: Map<string, { firstSeen: string | null; lastSeen: string | null; maxCount: number }> = new Map();
  for (const snap of snapshots) {
    for (const [person, count] of Object.entries(snap.entries)) {
      const cur = participantStats.get(person) ?? { firstSeen: null, lastSeen: null, maxCount: 0 };
      if (cur.firstSeen === null || snap.ts < cur.firstSeen) cur.firstSeen = snap.ts;
      if (cur.lastSeen === null || snap.ts > cur.lastSeen) cur.lastSeen = snap.ts;
      if (count > cur.maxCount) cur.maxCount = count;
      participantStats.set(person, cur);
    }
  }

  const participants: Participant[] = Object.keys(CANONICAL_NAMES).map((canonical) => {
    const stats = participantStats.get(canonical);
    return {
      canonical,
      slug: slugFor(canonical),
      aliases: CANONICAL_NAMES[canonical],
      whatsappNames: Array.from(whatsappNamesByCanonical.get(canonical) ?? []).sort(),
      ghost: !stats || stats.maxCount === 0,
      firstSeen: stats?.firstSeen ?? null,
      lastSeen: stats?.lastSeen ?? null,
    };
  });

  const meta: ParserMeta = {
    parsedAt: new Date().toISOString(),
    sourceFile: SOURCE!,
    sourceHash: hash,
    parserVersion: PARSER_VERSION,
    totalLines: raw.split(/\r?\n/).length,
    totalMessages: messages.length,
    totalSnapshots: snapshots.length,
    totalEvents: events.length,
    warnings,
  };

  writeJson("snapshots.json", snapshots);
  writeJson("events.json", events);
  writeJson("participants.json", participants);
  writeJson("monthly_totals.json", monthlyTotals);
  writeJson("daily_log.json", dailyLog);
  writeJson("reconciliation.json", reconciliation);
  writeJson("meta.json", meta);

  console.log(`[parse-chat] OK!`);
  console.log(`  mensagens:   ${messages.length}`);
  console.log(`  snapshots:   ${snapshots.length}`);
  console.log(`  eventos:     ${events.length}`);
  console.log(`  meses:       ${monthlyTotals.length}`);
  console.log(`  participantes: ${participants.length} (${participants.filter((p) => !p.ghost).length} ativos)`);
}

function writeJson(name: string, data: unknown) {
  const path = join(DATA_DIR, name);
  writeFileSync(path, JSON.stringify(data, null, 2), "utf8");
}

main();
