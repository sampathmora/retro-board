"use client";

import {
  Eye,
  EyeOff,
  LayoutGrid,
  Moon,
  Plus,
  Search,
  Sun,
  ThumbsUp,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ExportMenu } from "@/components/export-menu";
import { NewBoardDialog } from "@/components/new-board-dialog";
import { RetroTimer } from "@/components/timer";
import { useRetro } from "@/context/retro-context";
import { LABELS } from "@/lib/labels";

export function TopBar() {
  const {
    state,
    board,
    setTheme,
    setAuthor,
    setActiveBoard,
    renameBoard,
    deleteBoard,
    clearSample,
    newBlankBoard,
    setBlurMode,
    setSearchQuery,
    setFilterLabel,
    setBoardSortByVotes,
  } = useRetro();
  const [boardsOpen, setBoardsOpen] = useState(false);
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(board.name);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "/" && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hasSample = state.boards.some((item) => item.isSample);

  return (
    <header className="border-b border-[var(--border)] bg-[var(--elevated)]/85 backdrop-blur-md">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <div className="flex items-center gap-2 pr-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <LayoutGrid className="h-4 w-4" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold leading-4">Retro Board</p>
            <p className="text-[11px] text-[var(--muted)]">Sprint retrospectives</p>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            data-testid="board-switcher"
            onClick={() => {
              setNameDraft(board.name);
              setBoardsOpen((value) => !value);
            }}
            className="inline-flex h-9 max-w-[220px] items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium"
          >
            <span data-testid="board-title" className="truncate">
              {board.name}
            </span>
          </button>
          {boardsOpen ? (
            <div className="absolute left-0 z-40 mt-2 w-72 rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-2 shadow-[var(--shadow)]">
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                Boards
              </p>
              <div className="max-h-56 space-y-0.5 overflow-y-auto">
                {state.boards.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`board-option-${item.id}`}
                    onClick={() => {
                      setActiveBoard(item.id);
                      setBoardsOpen(false);
                    }}
                    className={`block w-full truncate rounded-lg px-2 py-1.5 text-left text-sm ${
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
                    value={nameDraft}
                    onChange={(event) => setNameDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        renameBoard(board.id, nameDraft);
                        setRenaming(false);
                      }
                    }}
                    className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-sm"
                  />
                ) : (
                  <button
                    type="button"
                    className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--surface)]"
                    onClick={() => setRenaming(true)}
                  >
                    Rename board
                  </button>
                )}
                <button
                  type="button"
                  data-testid="new-board"
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--surface)]"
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
                  className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--surface)]"
                  onClick={() => {
                    newBlankBoard();
                    setBoardsOpen(false);
                  }}
                >
                  New Blank Board
                </button>
                {hasSample ? (
                  <button
                    type="button"
                    data-testid="clear-sample"
                    className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--surface)]"
                    onClick={() => {
                      clearSample();
                      setBoardsOpen(false);
                    }}
                  >
                    Clear Sample Data
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={state.boards.length <= 1}
                  className="block w-full rounded-lg px-2 py-1.5 text-left text-sm text-rose-600 hover:bg-rose-500/10 disabled:opacity-40"
                  onClick={() => {
                    deleteBoard(board.id);
                    setBoardsOpen(false);
                  }}
                >
                  Delete board
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <label className="relative min-w-[160px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            ref={searchRef}
            data-testid="search-input"
            value={state.searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search cards  /"
            className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-sm"
          />
        </label>

        <label className="hidden items-center gap-1.5 text-xs text-[var(--muted)] md:flex">
          Writing as
          <input
            data-testid="author-input"
            value={state.currentAuthor}
            onChange={(event) => setAuthor(event.target.value)}
            className="h-9 w-24 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-sm text-[var(--text)]"
          />
        </label>

        <button
          type="button"
          data-testid="blur-toggle"
          onClick={() => setBlurMode(!state.blurMode)}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium ${
            state.blurMode
              ? "border-violet-400/50 bg-violet-500/10 text-violet-700 dark:text-violet-300"
              : "border-[var(--border)] bg-[var(--elevated)]"
          }`}
        >
          {state.blurMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          <span className="hidden sm:inline">
            {state.blurMode ? "Blur on" : "Blur mode"}
          </span>
        </button>

        {state.blurMode ? (
          <button
            type="button"
            data-testid="reveal-all"
            onClick={() => setBlurMode(false)}
            className="inline-flex h-9 items-center rounded-lg bg-violet-600 px-2.5 text-sm font-medium text-white"
          >
            Reveal All
          </button>
        ) : null}

        <RetroTimer />

        <button
          type="button"
          data-testid="board-sort-votes"
          onClick={() => setBoardSortByVotes(!state.boardSortByVotes)}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm ${
            state.boardSortByVotes
              ? "border-blue-500 bg-blue-600 text-white"
              : "border-[var(--border)] bg-[var(--elevated)]"
          }`}
        >
          <ThumbsUp className="h-4 w-4" />
          <span className="hidden lg:inline">Sort votes</span>
        </button>

        <ExportMenu />

        <button
          type="button"
          data-testid="theme-toggle"
          onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--elevated)]"
          aria-label="Toggle theme"
        >
          {state.theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-4 pb-3">
        <button
          type="button"
          data-testid="filter-all"
          onClick={() => setFilterLabel(null)}
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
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
            onClick={() =>
              setFilterLabel(state.filterLabel === label.id ? null : label.id)
            }
            className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
              state.filterLabel === label.id
                ? label.className
                : "bg-[var(--surface)] text-[var(--muted)] ring-[var(--border)]"
            }`}
          >
            {label.name}
          </button>
        ))}
        {state.blurMode ? (
          <p className="ml-auto text-xs text-violet-700 dark:text-violet-300">
            Brainstorm mode: other authors’ cards are blurred.
          </p>
        ) : null}
      </div>

      <NewBoardDialog open={newBoardOpen} onClose={() => setNewBoardOpen(false)} />
    </header>
  );
}
