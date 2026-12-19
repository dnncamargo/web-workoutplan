import { parseCivilDate, type CivilDate } from "./model.ts";

export function getLocalCivilDate(date = new Date()): CivilDate {
  const value = `${date.getFullYear().toString().padStart(4, "0")}-${(date.getMonth() + 1).toString().padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")}`;
  const parsed = parseCivilDate(value);
  if (!parsed) throw new Error("Device returned an invalid local civil date.");
  return parsed;
}
