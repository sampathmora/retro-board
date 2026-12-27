import type { LabelId, LabelMeta } from "./types";

export const LABELS: LabelMeta[] = [
  {
    id: "process",
    name: "Process",
    className:
      "bg-sky-500/12 text-sky-700 ring-sky-500/20 dark:text-sky-300 dark:ring-sky-400/25",
  },
  {
    id: "tech-debt",
    name: "Tech Debt",
    className:
      "bg-amber-500/12 text-amber-800 ring-amber-500/20 dark:text-amber-300 dark:ring-amber-400/25",
  },
  {
    id: "tooling",
    name: "Tooling",
    className:
      "bg-violet-500/12 text-violet-700 ring-violet-500/20 dark:text-violet-300 dark:ring-violet-400/25",
  },
  {
    id: "teamwork",
    name: "Teamwork",
    className:
      "bg-emerald-500/12 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-400/25",
  },
  {
    id: "blocker",
    name: "Blocker",
    className:
      "bg-rose-500/12 text-rose-700 ring-rose-500/20 dark:text-rose-300 dark:ring-rose-400/25",
  },
];

export function getLabel(id: LabelId): LabelMeta {
  return LABELS.find((label) => label.id === id) ?? LABELS[0];
}

export function isLabelId(value: unknown): value is LabelId {
  return LABELS.some((label) => label.id === value);
}
