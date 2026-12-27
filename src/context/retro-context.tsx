"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import {
  addCard,
  addColumn,
  deleteCard,
  deleteColumn,
  moveCard,
  moveCardBy,
  moveColumnBy,
  renameColumn,
  reorderColumns,
  toggleColumnSort,
  updateCard,
  voteCard,
} from "@/lib/board-ops";
import { createSampleBoard } from "@/lib/sample";
import {
  createInitialState,
  loadState,
  parseImportedBoards,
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
} from "@/lib/types";

type UiState = {
  hydrated: boolean;
  blurMode: boolean;
  searchQuery: string;
  filterLabel: LabelId | null;
  boardSortByVotes: boolean;
  toast: string | null;
};

type State = PersistedState & UiState;

type Action =
  | { type: "hydrate"; payload: PersistedState }
  | { type: "set-theme"; theme: Theme }
  | { type: "set-author"; author: string }
  | { type: "set-active-board"; boardId: string }
  | { type: "create-board"; name: string; templateId: TemplateId }
  | { type: "rename-board"; boardId: string; name: string }
  | { type: "delete-board"; boardId: string }
  | { type: "clear-sample" }
  | { type: "new-blank-board" }
  | { type: "update-board"; updater: (board: Board) => Board }
  | { type: "set-blur"; value: boolean }
  | { type: "set-search"; query: string }
  | { type: "set-filter-label"; label: LabelId | null }
  | { type: "set-board-sort"; value: boolean }
  | { type: "import-boards"; boards: Board[] }
  | { type: "toast"; message: string | null };

const initialUi: UiState = {
  hydrated: false,
  blurMode: false,
  searchQuery: "",
  filterLabel: null,
  boardSortByVotes: false,
  toast: null,
};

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
            ? { ...board, name, isSample: false, updatedAt: Date.now() }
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
    case "new-blank-board": {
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
    case "toast":
      return { ...state, toast: action.message };
    default:
      return state;
  }
}

type RetroContextValue = {
  state: State;
  board: Board;
  hydrate: () => void;
  setTheme: (theme: Theme) => void;
  setAuthor: (author: string) => void;
  setActiveBoard: (boardId: string) => void;
  createBoardFromTemplate: (name: string, templateId: TemplateId) => void;
  renameBoard: (boardId: string, name: string) => void;
  deleteBoard: (boardId: string) => void;
  clearSample: () => void;
  newBlankBoard: () => void;
  addColumn: (title: string) => void;
  renameColumn: (columnId: string, title: string) => void;
  deleteColumn: (columnId: string) => void;
  reorderColumns: (fromIndex: number, toIndex: number) => void;
  moveColumn: (columnId: string, delta: number) => void;
  toggleColumnSort: (columnId: string) => void;
  addCard: (columnId: string, text: string) => void;
  updateCard: (
    cardId: string,
    patch: Partial<Pick<Card, "text" | "author" | "labels" | "assignee" | "done">>,
  ) => void;
  deleteCard: (cardId: string) => void;
  voteCard: (cardId: string) => void;
  moveCard: (cardId: string, toColumnId: string, toIndex: number) => void;
  moveCardBy: (
    cardId: string,
    direction: "up" | "down" | "left" | "right",
  ) => void;
  setBlurMode: (value: boolean) => void;
  setSearchQuery: (query: string) => void;
  setFilterLabel: (label: LabelId | null) => void;
  setBoardSortByVotes: (value: boolean) => void;
  importJson: (raw: string) => boolean;
  exportJson: () => string;
  showToast: (message: string) => void;
};

const RetroContext = createContext<RetroContextValue | null>(null);

export function RetroProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    ...createInitialState(),
    ...initialUi,
  });

  const hydrate = useCallback(() => {
    dispatch({ type: "hydrate", payload: loadState() });
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!state.hydrated) return;
    saveState({
      version: 1,
      boards: state.boards,
      activeBoardId: state.activeBoardId,
      theme: state.theme,
      currentAuthor: state.currentAuthor,
    });
  }, [
    state.hydrated,
    state.boards,
    state.activeBoardId,
    state.theme,
    state.currentAuthor,
  ]);

  useEffect(() => {
    if (!state.hydrated) return;
    document.documentElement.classList.toggle("dark", state.theme === "dark");
    document.documentElement.style.colorScheme = state.theme;
  }, [state.hydrated, state.theme]);

  useEffect(() => {
    if (!state.toast) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: "toast", message: null });
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [state.toast]);

  const board =
    state.boards.find((item) => item.id === state.activeBoardId) ??
    state.boards[0] ??
    createSampleBoard();

  const value = useMemo<RetroContextValue>(
    () => ({
      state,
      board,
      hydrate,
      setTheme: (theme) => dispatch({ type: "set-theme", theme }),
      setAuthor: (author) => dispatch({ type: "set-author", author }),
      setActiveBoard: (boardId) => dispatch({ type: "set-active-board", boardId }),
      createBoardFromTemplate: (name, templateId) =>
        dispatch({ type: "create-board", name, templateId }),
      renameBoard: (boardId, name) =>
        dispatch({ type: "rename-board", boardId, name }),
      deleteBoard: (boardId) => dispatch({ type: "delete-board", boardId }),
      clearSample: () => dispatch({ type: "clear-sample" }),
      newBlankBoard: () => dispatch({ type: "new-blank-board" }),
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
      moveColumn: (columnId, delta) =>
        dispatch({
          type: "update-board",
          updater: (current) => moveColumnBy(current, columnId, delta),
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
      deleteCard: (cardId) =>
        dispatch({
          type: "update-board",
          updater: (current) => deleteCard(current, cardId),
        }),
      voteCard: (cardId) =>
        dispatch({
          type: "update-board",
          updater: (current) => voteCard(current, cardId),
        }),
      moveCard: (cardId, toColumnId, toIndex) =>
        dispatch({
          type: "update-board",
          updater: (current) => moveCard(current, cardId, toColumnId, toIndex),
        }),
      moveCardBy: (cardId, direction) =>
        dispatch({
          type: "update-board",
          updater: (current) => moveCardBy(current, cardId, direction),
        }),
      setBlurMode: (value) => dispatch({ type: "set-blur", value }),
      setSearchQuery: (query) => dispatch({ type: "set-search", query }),
      setFilterLabel: (label) => dispatch({ type: "set-filter-label", label }),
      setBoardSortByVotes: (value) =>
        dispatch({ type: "set-board-sort", value }),
      importJson: (raw) => {
        try {
          const boards = parseImportedBoards(JSON.parse(raw));
          if (!boards) return false;
          dispatch({ type: "import-boards", boards });
          return true;
        } catch {
          return false;
        }
      },
      exportJson: () =>
        JSON.stringify(
          {
            version: 1,
            boards: state.boards,
            activeBoardId: state.activeBoardId,
            theme: state.theme,
            currentAuthor: state.currentAuthor,
          },
          null,
          2,
        ),
      showToast: (message) => dispatch({ type: "toast", message }),
    }),
    [state, board, hydrate],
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
