/**
 * Mapeamento canônico de nomes do scoreboard.
 * Chave canônica (esquerda) ← variações conhecidas (direita).
 */
export const CANONICAL_NAMES: Record<string, string[]> = {
  Hektor: ["hektor", "dedos"],
  Takata: ["takata", "placa"],
  Bombonato: ["bombonato", "dinamarques bombonato", "dinamarques"],
  Caio: ["caio", "cain", "cain loyolla"],
  Amanda: ["amanda", "amanda bunn"],
  Pedro: ["pedro", "pedro perez"],
  Guilherme: ["guilherme", "guilherme ferreira", "gui"],
  Hílary: ["hilary", "hílary", "mon coeur"],
  "D'Avila": ["davila", "d avila", "d'avila"],
  Marina: ["marina"],
  Lily: ["lily"],
  Marjory: ["marjory"],
  Julia: ["julia"],
  Carol: ["carol"],
  Thais: ["thais", "thaís"],
  Larissa: ["larissa"],
  Bernardo: ["bernardo"],
  Champs: ["champs"],
};

/** Slug usado para URLs de perfil. */
export const SLUG_OVERRIDE: Record<string, string> = {
  Hílary: "hilary",
  "D'Avila": "davila",
};

/**
 * Remove diacríticos, zero-width chars, pontuação leve, e baixa para lowercase.
 * Usado para matching de aliases.
 */
export function normalizeKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[​-‏⁠﻿]/g, "")
    .replace(/[’`'"]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const ALIAS_INDEX: Map<string, string> = (() => {
  const m = new Map<string, string>();
  for (const canonical of Object.keys(CANONICAL_NAMES)) {
    m.set(normalizeKey(canonical), canonical);
    for (const alias of CANONICAL_NAMES[canonical]) {
      m.set(normalizeKey(alias), canonical);
    }
  }
  return m;
})();

/** Resolve um nome bruto (de scoreboard) para o canônico. Retorna null se desconhecido. */
export function resolveCanonical(rawName: string): string | null {
  const key = normalizeKey(rawName);
  if (!key) return null;
  const direct = ALIAS_INDEX.get(key);
  if (direct) return direct;
  for (const [alias, canonical] of ALIAS_INDEX) {
    if (key === alias) return canonical;
    if (key.startsWith(alias + " ") || key.endsWith(" " + alias)) return canonical;
  }
  return null;
}

export function slugFor(canonical: string): string {
  return SLUG_OVERRIDE[canonical] ?? normalizeKey(canonical).replace(/\s+/g, "-");
}

const MONTHS: Record<string, number> = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  março: 3,
  abril: 4,
  maio: 5,
  junho: 6,
  julho: 7,
  agosto: 8,
  setembro: 9,
  outubro: 10,
  novembro: 11,
  dezembro: 12,
};

/** "fevereiro" → 2. Insensível a acento e case. */
export function monthNameToNum(name: string): number | null {
  const key = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[*_]/g, "")
    .toLowerCase()
    .trim();
  return MONTHS[key] ?? null;
}
