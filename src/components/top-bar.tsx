"use client";

import {
  ArrowDownWideNarrow,
  Eye,
  EyeOff,
  LayoutGrid,
  Moon,
  Plus,
  Search,
  Sun,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ExportMenu } from "@/components/export-menu";
import { NewBoardDialog } from "@/components/new-board-dialog";
import { RetroTimer } from "@/components/timer";
import { useRetro } from "@/context/retro-context";
import { LABELS } from "@/lib/labels";

export function TopBar() {
  const {
    state,
    board,
    votesLeft,
    setTheme,
    setAuthor,
    setActiveBoard,
    renameBoard,
    deleteBoard,
    clearSample,
    newClassicBoard,
    setBlurMode,
    setSearchQuery,
    setFilterLabel,
    setBoardSortByVotes,
  } = useRetro();
  const [boardsOpen, setBoardsOpen] = useState(false);
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(board.name);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [blurHint, setBlurHint] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const boardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.key === "/" &&
        !(event.target instanceof HTMLInputElement) &&
        !(event.target instanceof HTMLTextAreaElement)
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape") {
        setBoardsOpen(false);
        setRenaming(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!boardsOpen) return;
    function onPointer(event: MouseEvent) {
      if (!boardsRef.current?.contains(event.target as Node)) {
        setBoardsOpen(false);
        setRenaming(false);
      }
    }
    window.addEventListener("mousedown", onPointer);
    return () => window.removeEventListener("mousedown", onPointer);
  }, [boardsOpen]);

  const hasSample = state.boards.some((item) => item.isSample);

  function enableBlur(next: boolean) {
    setBlurMode(next);
    if (next && typeof window !== "undefined") {
      const seen = window.localStorage.getItem("sprint-retro-blur-hint");
      if (!seen) setBlurHint(true);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--elevated)]/95 backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2 pr-1">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <LayoutGrid className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1
              data-testid="board-title"
              className="truncate text-base font-semibold leading-5"
            >
              {board.name}
            </h1>
            <p className="hidden text-xs leading-4 text-[var(--muted)] sm:block">
              Saved in this browser only
            </p>
          </div>
        </div>

        <div className="relative" ref={boardsRef}>
          <button
            type="button"
            data-testid="board-switcher"
            aria-expanded={boardsOpen}
            aria-haspopup="menu"
            onClick={() => {
              setNameDraft(board.name);
              setBoardsOpen((value) => !value);
            }}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium"
          >
            Boards
          </button>
          {boardsOpen ? (
            <div
              role="menu"
              className="absolute left-0 z-40 mt-2 w-72 rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-2 shadow-[var(--shadow)]"
            >
              <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Boards
              </p>
              <div className="max-h-56 space-y-0.5 overflow-y-auto">
                {state.boards.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    data-testid={`board-option-${item.id}`}
                    onClick={() => {
                      setActiveBoard(item.id);
                      setBoardsOpen(false);
                    }}
                    className={`block h-11 w-full truncate rounded-lg px-2 text-left text-sm ${
                      item.id === board.id
                        ? "bg-blue-600 text-white"
                        : "hover:bg-[var(--surface)]"
                    }`}
                  >
                    {item.name}
                    {item.isSample ? " · sample" : ""}
                  </button>
                ))}
              </div>
              <div className="mt-2 space-y-1 border-t border-[var(--border)] pt-2">
                {renaming ? (
                  <input
                    autoFocus
                    aria-label="Board name"
                    value={nameDraft}
                    onChange={(event) => setNameDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        renameBoard(board.id, nameDraft);
                        setRenaming(false);
                      }
                      if (event.key === "Escape") {
                        setRenaming(false);
                        setNameDraft(board.name);
                      }
                    }}
                    className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-sm"
                  />
                ) : (
                  <button
                    type="button"
                    className="block h-11 w-full rounded-lg px-2 text-left text-sm hover:bg-[var(--surface)]"
                    onClick={() => setRenaming(true)}
                  >
                    Rename board
                  </button>
                )}
                <button
                  type="button"
                  data-testid="new-board"
                  className="flex h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-[var(--surface)]"
                  onClick={() => {
                    setBoardsOpen(false);
                    setNewBoardOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  New board from template
                </button>
                <button
                  type="button"
                  data-testid="new-blank-board"
                  className="block h-11 w-full rounded-lg px-2 text-left text-sm hover:bg-[var(--surface)]"
                  onClick={() => {
                    newClassicBoard();
                    setBoardsOpen(false);
                  }}
                >
                  New Classic board
                </button>
                {hasSample ? (
                  <button
                    type="button"
                    data-testid="clear-sample"
                    className="block h-11 w-full rounded-lg px-2 text-left text-sm hover:bg-[var(--surface)]"
                    onClick={() => {
                      setBoardsOpen(false);
                      setConfirmClear(true);
                    }}
                  >
                    Clear Sample Data
                  </button>
                ) : null}
                <button
                  type="button"
                  data-testid="delete-board"
                  disabled={state.boards.length <= 1}
                  className="block h-11 w-full rounded-lg px-2 text-left text-sm text-rose-700 hover:bg-rose-500/10 disabled:opacity-40 dark:text-rose-300"
                  onClick={() => {
                    setBoardsOpen(false);
                    setConfirmDelete(true);
                  }}
                >
                  Delete board
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search notes, authors, or labels</span>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            ref={searchRef}
            data-testid="search-input"
            value={state.searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search notes, authors, or labels"
            className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-sm placeholder:text-[var(--muted)]"
          />
        </label>

        <label className="flex items-center gap-1.5 text-sm text-[var(--muted)]">
          Writing as
          <input
            data-testid="author-input"
            value={state.currentAuthor}
            onChange={(event) => setAuthor(event.target.value)}
            className="h-11 w-24 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-sm text-[var(--text)]"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-3 pb-2.5 sm:px-4">
        <button
          type="button"
          data-testid="blur-toggle"
          aria-pressed={state.blurMode}
          onClick={() => enableBlur(!state.blurMode)}
          className={`inline-flex h-11 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium ${
            state.blurMode
              ? "border-violet-400/50 bg-violet-500/10 text-violet-800 dark:text-violet-200"
              : "border-[var(--border)] bg-[var(--elevated)]"
          }`}
        >
          {state.blurMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          <span>{state.blurMode ? "Blur on" : "Blur"}</span>
        </button>

        {state.blurMode ? (
          <button
            type="button"
            data-testid="reveal-all"
            onClick={() => setBlurMode(false)}
            className="inline-flex h-11 items-center rounded-lg bg-violet-700 px-2.5 text-sm font-medium text-white"
          >
            Reveal all
          </button>
        ) : null}

        <RetroTimer />

        <button
          type="button"
          data-testid="board-sort-votes"
          aria-pressed={state.boardSortByVotes}
          onClick={() => setBoardSortByVotes(!state.boardSortByVotes)}
          className={`inline-flex h-11 items-center gap-1.5 rounded-lg border px-2.5 text-sm ${
            state.boardSortByVotes
              ? "border-blue-500 bg-blue-600 text-white"
              : "border-[var(--border)] bg-[var(--elevated)]"
          }`}
        >
          <ArrowDownWideNarrow className="h-4 w-4" />
          <span>Sort votes</span>
        </button>

        <ExportMenu />

        <button
          type="button"
          data-testid="theme-toggle"
          role="switch"
          aria-checked={state.theme === "dark"}
          onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
          className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 text-sm"
          aria-label={state.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        >
          {state.theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
          <span>{state.theme === "dark" ? "Light" : "Dark"}</span>
        </button>

        <button
          type="button"
          data-testid="filter-all"
          aria-pressed={state.filterLabel === null}
          onClick={() => setFilterLabel(null)}
          className={`h-11 rounded-full px-3 text-sm font-medium ${
            state.filterLabel === null
              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
              : "bg-[var(--surface)] text-[var(--muted)]"
          }`}
        >
          All labels
        </button>
        {LABELS.map((label) => (
          <button
            key={label.id}
            type="button"
            data-testid={`filter-${label.id}`}
            aria-pressed={state.filterLabel === label.id}
            onClick={() =>
              setFilterLabel(state.filterLabel === label.id ? null : label.id)
            }
            className={`h-11 rounded-full px-3 text-sm font-medium ring-1 ${
              state.filterLabel === label.id
                ? label.className
                : "bg-[var(--surface)] text-[var(--muted)] ring-[var(--border)]"
            }`}
          >
            {label.name}
          </button>
        ))}
        <p
          data-testid="vote-budget"
          className="ml-auto text-sm font-medium text-[var(--text)]"
        >
          {votesLeft} of {state.voteBudget} votes left
        </p>
        {state.blurMode ? (
          <p className="w-full text-sm text-violet-800 dark:text-violet-200">
            Blur mode is on. Other people’s notes stay hidden until you reveal the board.
          </p>
        ) : null}
      </div>

      {blurHint ? (
        <div
          data-testid="blur-hint"
          className="border-t border-[var(--border)] bg-violet-500/10 px-4 py-2 text-sm text-violet-900 dark:text-violet-100"
        >
          First time using Blur? People can write privately. When everyone is ready, choose Reveal all.{" "}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => {
              window.localStorage.setItem("sprint-retro-blur-hint", "1");
              setBlurHint(false);
            }}
          >
            Got it
          </button>
        </div>
      ) : null}

      {newBoardOpen ? (
        <NewBoardDialog open onClose={() => setNewBoardOpen(false)} />
      ) : null}

      <ConfirmDialog
        open={confirmClear}
        title="Clear sample data?"
        body="This removes the sample Sprint 42 board. Your other boards stay. You can undo right after."
        confirmLabel="Clear sample data"
        danger
        testId="confirm-clear-sample"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearSample();
          setConfirmClear(false);
        }}
      />
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete “${board.name}”?`}
        body="This removes the board and its cards from this browser. You can undo right after."
        confirmLabel="Delete board"
        danger
        testId="confirm-delete-board"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteBoard(board.id);
          setConfirmDelete(false);
        }}
      />
    </header>
  );
}
