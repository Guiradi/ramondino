import type { Classified, RawMessage, SnapshotEntry } from "./types.js";
import { monthNameToNum, resolveCanonical } from "./normalize.js";

const SYSTEM_PATTERNS: RegExp[] = [
  /added you$/i,
  /created group/i,
  /This message was deleted/i,
  /<Media omitted>/i,
  /joined using this group's invite link/i,
  /left$/i,
  /removed/i,
  /changed (the )?subject|group description/i,
  /Messages and calls are end-to-end encrypted/i,
];

const MANUAL_HEADER_RE = /^\s*\*?\s*(?:Pontua[cç][aã]o|Treinos|Ranking)\s+([A-Za-zÀ-ÿ]+)/i;
const METAAI_LINE_RE = /^\s*(\d+)\.\s+(\S.*?)\s+-\s+(\d+)\s+ponto/i;
const BULLET_RE = /^[\-•·]\s*([A-Za-zÀ-ÿ' ]+?)(?:\s+(\d+))?\s*$/;

const SECTION_BREAK_RE = /^\s*\*\s*[A-Za-zÀ-ÿ]/;
const SKIP_SECTION_RE = /^\s*\*?\s*(?:Acumulado|Total|Resumo|Histórico|Historico|Vendo\b|E os dados)/i;
const METAAI_RANKING_HEADER_RE = /^\s*\*?_?\s*[A-ZÀ-Ý][a-zà-ÿ]+\s+\d{4}\s*\*?_?\s*$/;

/**
 * Tenta extrair o monthLabel ("janeiro", "Dezembro", ...) de qualquer lugar
 * do texto, mesmo quando aparece como "*Treinos Dezembro*".
 */
function findMonthHeader(content: string): string | null {
  const lines = content.split("\n");
  for (const ln of lines) {
    const m = MANUAL_HEADER_RE.exec(ln.trim());
    if (m) return m[1];
  }
  return null;
}

/**
 * Procura por header "*Maio 2026*" tipo do Meta AI moderno (sem palavra Treinos).
 */
function findMetaAiPeriodHeader(content: string): string | null {
  const lines = content.split("\n");
  for (const ln of lines) {
    const t = ln.trim().replace(/[\*_]/g, "");
    const parts = t.split(/\s+/);
    if (parts.length === 2 && /^\d{4}$/.test(parts[1])) {
      if (monthNameToNum(parts[0]) != null) return parts[0];
    }
  }
  return null;
}

/**
 * Classifica uma mensagem. Para scoreboards, coleta entries somente até o
 * próximo separador de seção (linha "*Acumulado*", "*Vendo...*", etc.).
 */
export function classify(msg: RawMessage): Classified {
  if (!msg.sender) {
    return { kind: "system", msg };
  }

  if (SYSTEM_PATTERNS.some((re) => re.test(msg.content))) {
    return { kind: "system", msg };
  }

  const lines = msg.content.split("\n");
  const metaAi = msg.sender === "Meta AI";

  const manualMonth = findMonthHeader(msg.content);
  const periodHeader = metaAi ? findMetaAiPeriodHeader(msg.content) : null;

  const manualEntries = collectManualEntries(lines);
  const metaEntries = collectMetaAiEntries(lines);

  if (metaAi && Object.keys(metaEntries).length >= 3) {
    return {
      kind: "scoreboard_metaai",
      msg,
      monthLabel: periodHeader ?? manualMonth ?? null,
      entries: metaEntries,
    };
  }

  if (manualMonth && Object.keys(manualEntries).length >= 2) {
    return {
      kind: "scoreboard_manual",
      msg,
      monthLabel: manualMonth,
      entries: manualEntries,
    };
  }

  if (metaAi && manualMonth && Object.keys(manualEntries).length >= 2) {
    return {
      kind: "scoreboard_metaai",
      msg,
      monthLabel: manualMonth,
      entries: manualEntries,
    };
  }

  return { kind: "text", msg };
}

/**
 * Coleta bullets do PRIMEIRO bloco contíguo após um header "Pontuacao/Treinos
 * <mês>". O bloco encerra na primeira linha em branco OU na primeira linha que
 * não seja um bullet válido (ex.: "_Comando..._", "E o acumulado:", "*Acumulado*").
 *
 * Isso evita confundir o `*Acumulado*` que vem depois do `*Treinos Dezembro*`
 * em mensagens do Meta AI.
 */
function collectManualEntries(lines: string[]): SnapshotEntry {
  const out: SnapshotEntry = {};
  let inBlock = false;
  let blockClosed = false;

  for (const raw of lines) {
    const line = raw.replace(/^[\s⁠]+/, "").trimEnd();
    const trimmed = line.trim();

    if (blockClosed) continue;

    const header = MANUAL_HEADER_RE.exec(trimmed);
    if (header) {
      inBlock = true;
      continue;
    }

    if (!inBlock) continue;

    if (!trimmed) {
      if (Object.keys(out).length > 0) blockClosed = true;
      continue;
    }

    const b = BULLET_RE.exec(trimmed);
    if (b) {
      const name = b[1].trim();
      const count = b[2] ? parseInt(b[2], 10) : 0;
      const canonical = resolveCanonical(name);
      if (canonical) out[canonical] = count;
      continue;
    }

    if (Object.keys(out).length > 0) {
      blockClosed = true;
    }
  }
  return out;
}

/**
 * Coleta entries do formato `N. Nome - X pontos`. Para na primeira linha que
 * não seja desse padrão após ter iniciado a seção.
 */
function collectMetaAiEntries(lines: string[]): SnapshotEntry {
  const out: SnapshotEntry = {};
  let started = false;
  let lastIdx = 0;

  for (const raw of lines) {
    const line = raw.replace(/^[\s⁠]+/, "").trim();
    if (!line) {
      if (started && !out.__continue) continue;
      continue;
    }

    if (SKIP_SECTION_RE.test(line)) {
      if (started) break;
      continue;
    }

    const m = METAAI_LINE_RE.exec(line);
    if (m) {
      const idx = parseInt(m[1], 10);
      const rawName = m[2].replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();
      const count = parseInt(m[3], 10);
      const canonical = resolveCanonical(rawName);
      if (canonical) {
        out[canonical] = count;
        lastIdx = idx;
        started = true;
      }
      continue;
    }

    if (started) {
      if (/^[A-ZÀ-ſ]/.test(line) && !/^\d/.test(line)) break;
      if (line.startsWith("*") || line.startsWith("_")) break;
      continue;
    }
  }
  return out;
}

/**
 * Resolve o monthKey a partir do label do mês + timestamp da mensagem.
 * Marca como retroativo se o label aponta para um mês ≥2 meses no passado.
 */
export function resolveMonthKey(
  monthLabel: string | null,
  ts: Date,
): { monthKey: string; retroactive: boolean } | null {
  const msgYear = ts.getFullYear();
  const msgMonth = ts.getMonth() + 1;

  if (!monthLabel) {
    const mk = `${msgYear}-${String(msgMonth).padStart(2, "0")}`;
    return { monthKey: mk, retroactive: false };
  }

  const num = monthNameToNum(monthLabel);
  if (num == null) {
    const mk = `${msgYear}-${String(msgMonth).padStart(2, "0")}`;
    return { monthKey: mk, retroactive: false };
  }

  let year = msgYear;
  const diff = msgMonth - num;
  if (diff >= -1 && diff <= 1) {
    year = msgYear;
  } else if (diff > 6) {
    year = msgYear;
  } else if (diff < -6) {
    year = msgYear - 1;
  } else {
    year = msgYear;
  }

  const monthKey = `${year}-${String(num).padStart(2, "0")}`;
  const totalDiffMonths = (msgYear - year) * 12 + (msgMonth - num);
  const retroactive = Math.abs(totalDiffMonths) >= 2;
  return { monthKey, retroactive };
}
