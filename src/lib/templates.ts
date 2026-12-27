import { createId } from "./ids";
import type { Board, Column, TemplateId } from "./types";

export type TemplateColumn = {
  title: string;
  accent: string;
};

export type BoardTemplate = {
  id: Exclude<TemplateId, "blank">;
  name: string;
  description: string;
  columns: TemplateColumn[];
};

export const TEMPLATES: BoardTemplate[] = [
  {
    id: "classic",
    name: "Classic Retro",
    description: "Went Well, To Improve, Action Items, and Kudos.",
    columns: [
      { title: "Went Well", accent: "#10b981" },
      { title: "To Improve", accent: "#f59e0b" },
      { title: "Action Items", accent: "#3b82f6" },
      { title: "Kudos", accent: "#8b5cf6" },
    ],
  },
  {
    id: "start-stop-continue",
    name: "Start / Stop / Continue",
    description: "Capture what to start, stop, and keep doing.",
    columns: [
      { title: "Start Doing", accent: "#10b981" },
      { title: "Stop Doing", accent: "#f43f5e" },
      { title: "Continue Doing", accent: "#0ea5e9" },
      { title: "Action Items", accent: "#f59e0b" },
    ],
  },
  {
    id: "four-ls",
    name: "4Ls",
    description: "Liked, Learned, Lacked, and Longed For.",
    columns: [
      { title: "Liked", accent: "#10b981" },
      { title: "Learned", accent: "#3b82f6" },
      { title: "Lacked", accent: "#f59e0b" },
      { title: "Longed For", accent: "#8b5cf6" },
    ],
  },
  {
    id: "mad-sad-glad",
    name: "Mad / Sad / Glad",
    description: "Surface feelings first, then turn them into actions.",
    columns: [
      { title: "Mad", accent: "#f43f5e" },
      { title: "Sad", accent: "#0ea5e9" },
      { title: "Glad", accent: "#10b981" },
      { title: "Action Items", accent: "#f59e0b" },
    ],
  },
];

export const COLUMN_ACCENTS = [
  "#10b981",
  "#f59e0b",
  "#3b82f6",
  "#8b5cf6",
  "#f43f5e",
  "#0ea5e9",
  "#14b8a6",
  "#64748b",
];

export function getTemplate(id: TemplateId): BoardTemplate {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0];
}

export function createColumnsFromTemplate(
  templateId: TemplateId,
): Column[] {
  const template = templateId === "blank" ? getTemplate("classic") : getTemplate(templateId);
  return template.columns.map((column) => ({
    id: createId("col"),
    title: column.title,
    accent: column.accent,
    cards: [],
    sortByVotes: false,
  }));
}

export function createBoard(options: {
  name: string;
  templateId: TemplateId;
  isSample?: boolean;
}): Board {
  const now = Date.now();
  return {
    id: createId("board"),
    name: options.name.trim() || "Untitled Retro",
    templateId: options.templateId === "blank" ? "classic" : options.templateId,
    columns: createColumnsFromTemplate(options.templateId),
    isSample: Boolean(options.isSample),
    createdAt: now,
    updatedAt: now,
  };
}
