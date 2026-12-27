import type { Column } from "./types";

export function isActionColumn(column: Pick<Column, "title">): boolean {
  return /action/i.test(column.title);
}
