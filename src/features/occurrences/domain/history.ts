import type { HistoricalRecord } from "./model.ts";

export function groupOccurrencesBySelectedOn(records: readonly HistoricalRecord[]): Map<string, HistoricalRecord[]> {
  const grouped = new Map<string, HistoricalRecord[]>();
  for (const record of records) grouped.set(record.selectedOn, [...(grouped.get(record.selectedOn) ?? []), record]);
  return grouped;
}
