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

export type TimerPersisted = {
  presetMinutes: number;
  remainingSeconds: number;
  running: boolean;
  endsAt: number | null;
};

export type PersistedState = {
  version: 1;
  boards: Board[];
  activeBoardId: string;
  theme: Theme;
  currentAuthor: string;
  voteBudget: number;
  timer: TimerPersisted;
};

export type LabelMeta = {
  id: LabelId;
  name: string;
  className: string;
};

export const DEFAULT_VOTE_BUDGET = 5;

export const DEFAULT_TIMER: TimerPersisted = {
  presetMinutes: 5,
  remainingSeconds: 5 * 60,
  running: false,
  endsAt: null,
};
