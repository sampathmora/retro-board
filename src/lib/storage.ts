import { isLabelId } from "./labels";
import { createSampleBoard } from "./sample";
import type {
  Board,
  Card,
  Column,
  PersistedState,
  TemplateId,
  Theme,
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
  return {
    version: 1,
    boards,
    activeBoardId,
    theme: isTheme(raw.theme) ? raw.theme : "light",
    currentAuthor:
      typeof raw.currentAuthor === "string" && raw.currentAuthor.trim()
        ? raw.currentAuthor
        : "You",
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

export function parseImportedBoards(value: unknown): Board[] | null {
  if (Array.isArray(value)) {
    const boards = value
      .map(parseBoard)
      .filter((board): board is Board => board !== null);
    return boards.length > 0 ? boards : null;
  }
  const parsed = parsePersistedState(value);
  return parsed?.boards ?? null;
}
