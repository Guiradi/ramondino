import type { Snapshot, ReconciliationRecord } from "./types.js";

/**
 * Para cada (monthKey, pessoa), constrói uma série temporal monotônica:
 * só aceita um count se ele é >= maxAceitoAteAgora.
 *
 * Snapshots retroativos contam para o total final do mês ALVO (validation),
 * mas não para inferência de data de eventos.
 *
 * Retorna:
 *  - timeline: para cada (monthKey, pessoa), lista cronológica de [ts, count, snapshotId]
 *    contendo só os pontos não-retroativos
 *  - finalCounts: para cada (monthKey, pessoa), o count máximo conhecido (incluindo retroativos)
 *  - reconciliation: log de conflitos (snapshots que reportaram menos que o max)
 */
export type TimelinePoint = {
  ts: string;
  count: number;
  snapshotId: string;
};

export type Timeline = Map<string, Map<string, TimelinePoint[]>>;

export type ReconciliationResult = {
  timeline: Timeline;
  finalCounts: Map<string, Map<string, number>>;
  reconciliation: ReconciliationRecord[];
};

export function reconcile(snapshots: Snapshot[]): ReconciliationResult {
  const sorted = [...snapshots].sort((a, b) => a.ts.localeCompare(b.ts));

  const timeline: Timeline = new Map();
  const finalCounts: Map<string, Map<string, number>> = new Map();
  const conflicts: Map<string, ReconciliationRecord> = new Map();
  const finalSnapshot: Map<string, { id: string; ts: string }> = new Map();

  const getMonth = (mk: string) => {
    if (!timeline.has(mk)) timeline.set(mk, new Map());
    if (!finalCounts.has(mk)) finalCounts.set(mk, new Map());
    return { tl: timeline.get(mk)!, fc: finalCounts.get(mk)! };
  };

  const monthMax: Map<string, Map<string, number>> = new Map();
  const ensureMax = (mk: string) => {
    if (!monthMax.has(mk)) monthMax.set(mk, new Map());
    return monthMax.get(mk)!;
  };

  for (const snap of sorted) {
    const mk = snap.monthKey;
    const { tl, fc } = getMonth(mk);
    const max = ensureMax(mk);

    for (const [person, count] of Object.entries(snap.entries)) {
      const prevMax = max.get(person) ?? 0;
      if (count >= prevMax) {
        max.set(person, count);
        fc.set(person, count);
        finalSnapshot.set(`${mk}::${person}`, { id: snap.id, ts: snap.ts });

        if (!snap.retroactive) {
          if (!tl.has(person)) tl.set(person, []);
          const arr = tl.get(person)!;
          if (arr.length === 0 || count > arr[arr.length - 1].count) {
            arr.push({ ts: snap.ts, count, snapshotId: snap.id });
          }
        }
      } else {
        const key = `${mk}::${person}`;
        const existing = conflicts.get(key);
        const record: ReconciliationRecord = existing ?? {
          monthKey: mk,
          person,
          finalCount: prevMax,
          finalSnapshotId: finalSnapshot.get(key)?.id ?? "",
          conflicts: [],
        };
        record.conflicts.push({
          snapshotId: snap.id,
          ts: snap.ts,
          reportedCount: count,
          expectedMin: prevMax,
        });
        record.finalCount = prevMax;
        record.finalSnapshotId = finalSnapshot.get(key)?.id ?? record.finalSnapshotId;
        conflicts.set(key, record);
      }
    }
  }

  return {
    timeline,
    finalCounts,
    reconciliation: Array.from(conflicts.values()).sort((a, b) =>
      a.monthKey === b.monthKey ? a.person.localeCompare(b.person) : a.monthKey.localeCompare(b.monthKey),
    ),
  };
}
