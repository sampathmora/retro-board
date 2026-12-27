export const LABEL_IDS = [
  "process",
  "tech-debt",
  "tooling",
  "teamwork",
  "blocker",
] as const;

export type LabelId = (typeof LABEL_IDS)[number];

export type Theme = "light" | "dark";

export type TemplateId =
  | "classic"
  | "start-stop-continue"
  | "four-ls"
  | "mad-sad-glad"
  | "blank";

export type Card = {
  id: string;
  text: string;
  author: string;
  labels: LabelId[];
  votes: number;
  voted: boolean;
  assignee: string;
  done: boolean;
  createdAt: number;
};

export type Column = {
  id: string;
  title: string;
  accent: string;
  cards: Card[];
  sortByVotes: boolean;
};

export type Board = {
  id: string;
  name: string;
  templateId: TemplateId;
  columns: Column[];
  isSample: boolean;
  createdAt: number;
  updatedAt: number;
};

export type PersistedState = {
  version: 1;
  boards: Board[];
  activeBoardId: string;
  theme: Theme;
  currentAuthor: string;
};

export type LabelMeta = {
  id: LabelId;
  name: string;
  className: string;
};
