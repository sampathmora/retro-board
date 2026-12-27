"use client";

import { RetroProvider, useRetro } from "@/context/retro-context";
import { BoardView } from "@/components/board-view";
import { TopBar } from "@/components/top-bar";

function RetroShell() {
  const { state, undoLast } = useRetro();

  if (!state.hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--muted)]">
        Loading retro board…
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#board-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[80] focus:rounded-lg focus:bg-[var(--elevated)] focus:px-3 focus:py-2"
      >
        Skip to board
      </a>
      <TopBar />
      <BoardView />
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {state.toast?.message ?? ""}
      </div>
      {state.toast ? (
        <div
          data-testid="toast"
          role="status"
          className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow-lg dark:bg-white dark:text-slate-900"
        >
          <span>{state.toast.message}</span>
          {state.toast.undo && state.canUndo ? (
            <button
              type="button"
              data-testid="toast-undo"
              onClick={undoLast}
              className="rounded-full bg-white/15 px-2.5 py-1 text-sm font-semibold underline-offset-2 hover:underline dark:bg-slate-900/10"
            >
              Undo
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function RetroApp() {
  return (
    <RetroProvider>
      <RetroShell />
    </RetroProvider>
  );
}
