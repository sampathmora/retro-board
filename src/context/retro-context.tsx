"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import {
  addCard,
  addColumn,
  deleteCard,
  deleteColumn,
  moveCard,
  renameColumn,
  reorderColumns,
  toggleColumnSort,
  updateCard,
  voteCard,
  votesRemaining,
} from "@/lib/board-ops";
import { createSampleBoard } from "@/lib/sample";
import {
  createInitialState,
  loadState,
  parseImportText,
  saveState,
} from "@/lib/storage";
import { createBoard } from "@/lib/templates";
import type {
  Board,
  Card,
  LabelId,
  PersistedState,
  TemplateId,
  Theme,
  TimerPersisted,
} from "@/lib/types";

type ToastState = {
  message: string;
  undo: boolean;
} | null;

type UiState = {
  hydrated: boolean;
  blurMode: boolean;
  searchQuery: string;
  filterLabel: LabelId | null;
  boardSortByVotes: boolean;
  toast: ToastState;
  canUndo: boolean;
};

type State = PersistedState & UiState;

type Action =
  | { type: "hydrate"; payload: PersistedState }
  | { type: "restore"; payload: PersistedState }
  | { type: "set-theme"; theme: Theme }
  | { type: "set-author"; author: string }
  | { type: "set-active-board"; boardId: string }
  | { type: "create-board"; name: string; templateId: TemplateId }
  | { type: "rename-board"; boardId: string; name: string }
  | { type: "delete-board"; boardId: string }
  | { type: "clear-sample" }
  | { type: "new-classic-board" }
  | { type: "update-board"; updater: (board: Board) => Board }
  | { type: "set-blur"; value: boolean }
  | { type: "set-search"; query: string }
  | { type: "set-filter-label"; label: LabelId | null }
  | { type: "set-board-sort"; value: boolean }
  | { type: "import-boards"; boards: Board[] }
  | { type: "set-timer"; timer: TimerPersisted }
  | { type: "toast"; toast: ToastState }
  | { type: "set-can-undo"; value: boolean };

const initialUi: UiState = {
  hydrated: false,
  blurMode: false,
  searchQuery: "",
  filterLabel: null,
  boardSortByVotes: false,
  toast: null,
  canUndo: false,
};

function snapshot(state: State): PersistedState {
  return {
    version: 1,
    boards: state.boards,
    activeBoardId: state.activeBoardId,
    theme: state.theme,
    currentAuthor: state.currentAuthor,
    voteBudget: state.voteBudget,
    timer: state.timer,
  };
}

function updateActiveBoard(state: State, updater: (board: Board) => Board): State {
  return {
    ...state,
    boards: state.boards.map((board) =>
      board.id === state.activeBoardId ? updater(board) : board,
    ),
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return { ...state, ...action.payload, hydrated: true };
    case "restore":
      return { ...state, ...action.payload, canUndo: false };
    case "set-theme":
      return { ...state, theme: action.theme };
    case "set-author":
      return { ...state, currentAuthor: action.author };
    case "set-active-board":
      return { ...state, activeBoardId: action.boardId };
    case "create-board": {
      const board = createBoard({
        name: action.name,
        templateId: action.templateId,
      });
      return {
        ...state,
        boards: [...state.boards, board],
        activeBoardId: board.id,
      };
    }
    case "rename-board": {
      const name = action.name.trim();
      if (!name) return state;
      return {
        ...state,
        boards: state.boards.map((board) =>
          board.id === action.boardId
            ? { ...board, name, updatedAt: Date.now() }
            : board,
        ),
      };
    }
    case "delete-board": {
      if (state.boards.length <= 1) return state;
      const boards = state.boards.filter((board) => board.id !== action.boardId);
      return {
        ...state,
        boards,
        activeBoardId:
          state.activeBoardId === action.boardId
            ? boards[0].id
            : state.activeBoardId,
      };
    }
    case "clear-sample": {
      const remaining = state.boards.filter((board) => !board.isSample);
      if (remaining.length === 0) {
        const blank = createBoard({
          name: "Untitled Retro",
          templateId: "classic",
        });
        return { ...state, boards: [blank], activeBoardId: blank.id };
      }
      return {
        ...state,
        boards: remaining,
        activeBoardId: remaining.some((board) => board.id === state.activeBoardId)
          ? state.activeBoardId
          : remaining[0].id,
      };
    }
    case "new-classic-board": {
      const board = createBoard({
        name: "Untitled Retro",
        templateId: "classic",
      });
      return {
        ...state,
        boards: [...state.boards, board],
        activeBoardId: board.id,
      };
    }
    case "update-board":
      return updateActiveBoard(state, action.updater);
    case "set-blur":
      return { ...state, blurMode: action.value };
    case "set-search":
      return { ...state, searchQuery: action.query };
    case "set-filter-label":
      return { ...state, filterLabel: action.label };
    case "set-board-sort":
      return { ...state, boardSortByVotes: action.value };
    case "import-boards":
      return {
        ...state,
        boards: action.boards,
        activeBoardId: action.boards[0].id,
      };
    case "set-timer":
      return { ...state, timer: action.timer };
    case "toast":
      return { ...state, toast: action.toast };
    case "set-can-undo":
      return { ...state, canUndo: action.value };
    default:
      return state;
  }
}

type RetroContextValue = {
  state: State;
  board: Board;
  votesLeft: number;
  hydrate: () => void;
  setTheme: (theme: Theme) => void;
  setAuthor: (author: string) => void;
  setActiveBoard: (boardId: string) => void;
  createBoardFromTemplate: (name: string, templateId: TemplateId) => void;
  renameBoard: (boardId: string, name: string) => void;
  deleteBoard: (boardId: string) => void;
  clearSample: () => void;
  newClassicBoard: () => void;
  addColumn: (title: string) => void;
  renameColumn: (columnId: string, title: string) => void;
  deleteColumn: (columnId: string) => void;
  reorderColumns: (fromIndex: number, toIndex: number) => void;
  toggleColumnSort: (columnId: string) => void;
  addCard: (columnId: string, text: string) => void;
  updateCard: (
    cardId: string,
    patch: Partial<Pick<Card, "text" | "author" | "labels" | "assignee" | "done">>,
  ) => void;
  deleteCard: (cardId: string) => void;
  voteCard: (cardId: string) => void;
  moveCard: (cardId: string, toColumnId: string, toIndex: number) => void;
  setBlurMode: (value: boolean) => void;
  setSearchQuery: (query: string) => void;
  setFilterLabel: (label: LabelId | null) => void;
  setBoardSortByVotes: (value: boolean) => void;
  setTimer: (timer: TimerPersisted) => void;
  importJson: (raw: string) => { ok: true } | { ok: false; error: string };
  exportJson: () => string;
  showToast: (message: string) => void;
  undoLast: () => void;
};

const RetroContext = createContext<RetroContextValue | null>(null);

export function RetroProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    ...createInitialState(),
    ...initialUi,
  });
  const undoRef = useRef<PersistedState | null>(null);

  const hydrate = useCallback(() => {
    dispatch({ type: "hydrate", payload: loadState() });
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!state.hydrated) return;
    saveState(snapshot(state));
  }, [state]);

  useEffect(() => {
    if (!state.hydrated) return;
    document.documentElement.classList.toggle("dark", state.theme === "dark");
    document.documentElement.style.colorScheme = state.theme;
  }, [state.hydrated, state.theme]);

  useEffect(() => {
    if (!state.toast) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: "toast", toast: null });
    }, state.toast.undo ? 6000 : 2800);
    return () => window.clearTimeout(timer);
  }, [state.toast]);

  const rememberUndo = useCallback(() => {
    undoRef.current = snapshot(state);
    dispatch({ type: "set-can-undo", value: true });
  }, [state]);

  const showUndoToast = useCallback((message: string) => {
    dispatch({ type: "toast", toast: { message, undo: true } });
  }, []);

  const board =
    state.boards.find((item) => item.id === state.activeBoardId) ??
    state.boards[0] ??
    createSampleBoard();

  const votesLeft = votesRemaining(board, state.voteBudget);

  const value = useMemo<RetroContextValue>(
    () => ({
      state,
      board,
      votesLeft,
      hydrate,
      setTheme: (theme) => dispatch({ type: "set-theme", theme }),
      setAuthor: (author) => dispatch({ type: "set-author", author }),
      setActiveBoard: (boardId) => dispatch({ type: "set-active-board", boardId }),
      createBoardFromTemplate: (name, templateId) =>
        dispatch({ type: "create-board", name, templateId }),
      renameBoard: (boardId, name) =>
        dispatch({ type: "rename-board", boardId, name }),
      deleteBoard: (boardId) => {
        rememberUndo();
        dispatch({ type: "delete-board", boardId });
        showUndoToast("Board deleted");
      },
      clearSample: () => {
        rememberUndo();
        dispatch({ type: "clear-sample" });
        showUndoToast("Sample data cleared");
      },
      newClassicBoard: () => dispatch({ type: "new-classic-board" }),
      addColumn: (title) =>
        dispatch({
          type: "update-board",
          updater: (current) => addColumn(current, title),
        }),
      renameColumn: (columnId, title) =>
        dispatch({
          type: "update-board",
          updater: (current) => renameColumn(current, columnId, title),
        }),
      deleteColumn: (columnId) =>
        dispatch({
          type: "update-board",
          updater: (current) => deleteColumn(current, columnId),
        }),
      reorderColumns: (fromIndex, toIndex) =>
        dispatch({
          type: "update-board",
          updater: (current) => reorderColumns(current, fromIndex, toIndex),
        }),
      toggleColumnSort: (columnId) =>
        dispatch({
          type: "update-board",
          updater: (current) => toggleColumnSort(current, columnId),
        }),
      addCard: (columnId, text) =>
        dispatch({
          type: "update-board",
          updater: (current) =>
            addCard(current, columnId, text, state.currentAuthor),
        }),
      updateCard: (cardId, patch) =>
        dispatch({
          type: "update-board",
          updater: (current) => updateCard(current, cardId, patch),
        }),
      deleteCard: (cardId) => {
        rememberUndo();
        dispatch({
          type: "update-board",
          updater: (current) => deleteCard(current, cardId),
        });
        showUndoToast("Card deleted");
      },
      voteCard: (cardId) => {
        const result = voteCard(board, cardId, state.voteBudget);
        if (result.blocked) {
          dispatch({
            type: "toast",
            toast: {
              message: `No votes left. You can use ${state.voteBudget} votes on this board.`,
              undo: false,
            },
          });
          return;
        }
        dispatch({
          type: "update-board",
          updater: () => result.board,
        });
      },
      moveCard: (cardId, toColumnId, toIndex) =>
        dispatch({
          type: "update-board",
          updater: (current) => moveCard(current, cardId, toColumnId, toIndex),
        }),
      setBlurMode: (value) => dispatch({ type: "set-blur", value }),
      setSearchQuery: (query) => dispatch({ type: "set-search", query }),
      setFilterLabel: (label) => dispatch({ type: "set-filter-label", label }),
      setBoardSortByVotes: (value) =>
        dispatch({ type: "set-board-sort", value }),
      setTimer: (timer) => dispatch({ type: "set-timer", timer }),
      importJson: (raw) => {
        const parsed = parseImportText(raw);
        if (!parsed.ok) return parsed;
        rememberUndo();
        dispatch({ type: "import-boards", boards: parsed.boards });
        showUndoToast("Boards imported");
        return { ok: true };
      },
      exportJson: () => JSON.stringify(snapshot(state), null, 2),
      showToast: (message) =>
        dispatch({ type: "toast", toast: { message, undo: false } }),
      undoLast: () => {
        if (!undoRef.current) return;
        dispatch({ type: "restore", payload: undoRef.current });
        undoRef.current = null;
        dispatch({
          type: "toast",
          toast: { message: "Restored the previous board state", undo: false },
        });
      },
    }),
    [state, board, votesLeft, hydrate, rememberUndo, showUndoToast],
  );

  return <RetroContext.Provider value={value}>{children}</RetroContext.Provider>;
}

export function useRetro(): RetroContextValue {
  const context = useContext(RetroContext);
  if (!context) {
    throw new Error("useRetro must be used within RetroProvider");
  }
  return context;
}
