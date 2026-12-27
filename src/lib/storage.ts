import { isLabelId } from "./labels";
import { createSampleBoard } from "./sample";
import {
  DEFAULT_TIMER,
  DEFAULT_VOTE_BUDGET,
  type Board,
  type Card,
  type Column,
  type PersistedState,
  type TemplateId,
  type Theme,
  type TimerPersisted,
} from "./types";

export const STORAGE_KEY = "sprint-retro-board-v1";

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

function isTemplateId(value: unknown): value is TemplateId {
  return (
    value === "classic" ||
    value === "start-stop-continue" ||
    value === "four-ls" ||
    value === "mad-sad-glad" ||
    value === "blank"
  );
}

function parseCard(value: unknown): Card | null {
  if (!value || typeof value !== "object") return null;
  const card = value as Partial<Card>;
  if (typeof card.id !== "string" || typeof card.text !== "string") return null;
  return {
    id: card.id,
    text: card.text,
    author: typeof card.author === "string" ? card.author : "",
    labels: Array.isArray(card.labels) ? card.labels.filter(isLabelId) : [],
    votes: typeof card.votes === "number" && card.votes >= 0 ? card.votes : 0,
    voted: Boolean(card.voted),
    assignee: typeof card.assignee === "string" ? card.assignee : "",
    done: Boolean(card.done),
    createdAt: typeof card.createdAt === "number" ? card.createdAt : Date.now(),
  };
}

function parseColumn(value: unknown): Column | null {
  if (!value || typeof value !== "object") return null;
  const column = value as Partial<Column>;
  if (typeof column.id !== "string" || typeof column.title !== "string") {
    return null;
  }
  const cards = Array.isArray(column.cards)
    ? column.cards.map(parseCard).filter((card): card is Card => card !== null)
    : [];
  return {
    id: column.id,
    title: column.title,
    accent: typeof column.accent === "string" ? column.accent : "#64748b",
    cards,
    sortByVotes: Boolean(column.sortByVotes),
  };
}

function parseBoard(value: unknown): Board | null {
  if (!value || typeof value !== "object") return null;
  const board = value as Partial<Board>;
  if (typeof board.id !== "string" || typeof board.name !== "string") return null;
  const columns = Array.isArray(board.columns)
    ? board.columns
        .map(parseColumn)
        .filter((column): column is Column => column !== null)
    : [];
  if (columns.length === 0) return null;
  return {
    id: board.id,
    name: board.name,
    templateId: isTemplateId(board.templateId) ? board.templateId : "classic",
    columns,
    isSample: Boolean(board.isSample),
    createdAt: typeof board.createdAt === "number" ? board.createdAt : Date.now(),
    updatedAt: typeof board.updatedAt === "number" ? board.updatedAt : Date.now(),
  };
}

function parseTimer(value: unknown): TimerPersisted {
  if (!value || typeof value !== "object") return { ...DEFAULT_TIMER };
  const timer = value as Partial<TimerPersisted>;
  const presetMinutes =
    typeof timer.presetMinutes === "number" && timer.presetMinutes >= 1
      ? Math.min(90, Math.round(timer.presetMinutes))
      : DEFAULT_TIMER.presetMinutes;
  const remainingSeconds =
    typeof timer.remainingSeconds === "number" && timer.remainingSeconds >= 0
      ? Math.round(timer.remainingSeconds)
      : presetMinutes * 60;
  const running = Boolean(timer.running);
  const endsAt =
    typeof timer.endsAt === "number" && Number.isFinite(timer.endsAt)
      ? timer.endsAt
      : null;
  return { presetMinutes, remainingSeconds, running, endsAt };
}

export function hydrateTimer(timer: TimerPersisted, now = Date.now()): TimerPersisted {
  if (!timer.running || timer.endsAt == null) {
    return { ...timer, running: false, endsAt: null };
  }
  const remainingSeconds = Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
  if (remainingSeconds === 0) {
    return { ...timer, remainingSeconds: 0, running: false, endsAt: null };
  }
  return { ...timer, remainingSeconds };
}

export function parsePersistedState(value: unknown): PersistedState | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<PersistedState> & { boards?: unknown };
  const boards = Array.isArray(raw.boards)
    ? raw.boards.map(parseBoard).filter((board): board is Board => board !== null)
    : [];
  if (boards.length === 0) return null;
  const activeBoardId =
    typeof raw.activeBoardId === "string" &&
    boards.some((board) => board.id === raw.activeBoardId)
      ? raw.activeBoardId
      : boards[0].id;
  const voteBudget =
    typeof raw.voteBudget === "number" && raw.voteBudget >= 1
      ? Math.min(20, Math.round(raw.voteBudget))
      : DEFAULT_VOTE_BUDGET;
  return {
    version: 1,
    boards,
    activeBoardId,
    theme: isTheme(raw.theme) ? raw.theme : "light",
    currentAuthor:
      typeof raw.currentAuthor === "string" && raw.currentAuthor.trim()
        ? raw.currentAuthor
        : "You",
    voteBudget,
    timer: hydrateTimer(parseTimer(raw.timer)),
  };
}

export function createInitialState(): PersistedState {
  const sample = createSampleBoard();
  return {
    version: 1,
    boards: [sample],
    activeBoardId: sample.id,
    theme: "light",
    currentAuthor: "You",
    voteBudget: DEFAULT_VOTE_BUDGET,
    timer: { ...DEFAULT_TIMER },
  };
}

export function loadState(): PersistedState {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    return parsePersistedState(JSON.parse(raw)) ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveState(state: PersistedState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export type ImportResult =
  | { ok: true; boards: Board[] }
  | { ok: false; error: string };

export function parseImportedBoards(value: unknown): ImportResult {
  if (typeof value === "string") {
    return {
      ok: false,
      error:
        "This file is text, not a board backup. Choose a JSON file exported from Retro Board.",
    };
  }
  if (Array.isArray(value)) {
    const boards = value
      .map(parseBoard)
      .filter((board): board is Board => board !== null);
    if (boards.length === 0) {
      return {
        ok: false,
        error:
          "This JSON list has no usable boards. Each board needs a name and at least one column.",
      };
    }
    return { ok: true, boards };
  }
  if (!value || typeof value !== "object") {
    return {
      ok: false,
      error:
        "This file is not a Retro Board backup. Export JSON from this app, then import that file.",
    };
  }
  const parsed = parsePersistedState(value);
  if (!parsed) {
    return {
      ok: false,
      error:
        "This JSON is missing boards with columns. Use a backup exported from Retro Board.",
    };
  }
  return { ok: true, boards: parsed.boards };
}

export function parseImportText(raw: string): ImportResult {
  try {
    return parseImportedBoards(JSON.parse(raw));
  } catch {
    return {
      ok: false,
      error:
        "This file is not valid JSON. Download a JSON backup from Export, then import that file.",
    };
  }
}
