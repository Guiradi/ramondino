import type { RawMessage } from "./types.js";

const HEADER_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{2}), (\d{1,2}):(\d{2}) - (.*)$/;

/**
 * Limpa zero-width characters em uma string. Vimos U+2060, U+200B-F, U+FEFF
 * em bullets como "- ⁠Lily".
 */
function stripZeroWidth(s: string): string {
  return s.replace(/[​-‏⁠﻿‪-‮]/g, "");
}

/**
 * Tokeniza o arquivo de chat em mensagens. Cada mensagem começa com um header
 * `M/D/YY, HH:MM - ` e pode ter linhas-continuação (scoreboards).
 *
 * O sender é opcional — mensagens "system" do WhatsApp não têm `Sender:`.
 */
export function tokenize(content: string): RawMessage[] {
  const lines = content.split(/\r?\n/);
  const out: RawMessage[] = [];

  let current: {
    lineStart: number;
    rawDate: string;
    ts: Date;
    sender: string | null;
    contentLines: string[];
  } | null = null;

  const flush = (lineEnd: number) => {
    if (!current) return;
    out.push({
      lineStart: current.lineStart,
      lineEnd,
      ts: current.ts,
      rawDate: current.rawDate,
      sender: current.sender,
      content: stripZeroWidth(current.contentLines.join("\n").trim()),
    });
    current = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = stripZeroWidth(raw);
    const m = HEADER_RE.exec(line);
    if (m) {
      if (current) flush(i);
      const [, mo, da, yr, hh, mm, rest] = m;
      const year = 2000 + parseInt(yr, 10);
      const month = parseInt(mo, 10) - 1;
      const day = parseInt(da, 10);
      const hour = parseInt(hh, 10);
      const minute = parseInt(mm, 10);
      const ts = new Date(year, month, day, hour, minute);

      let sender: string | null = null;
      let body = rest;
      const sepIdx = rest.indexOf(": ");
      if (sepIdx >= 0 && sepIdx < 80) {
        const candidate = rest.slice(0, sepIdx).trim();
        if (candidate.length > 0 && candidate.length < 60) {
          sender = candidate;
          body = rest.slice(sepIdx + 2);
        }
      }

      current = {
        lineStart: i + 1,
        rawDate: `${mo}/${da}/${yr}`,
        ts,
        sender,
        contentLines: [body],
      };
    } else if (current) {
      current.contentLines.push(line);
    }
  }
  if (current) flush(lines.length);

  return out;
}
