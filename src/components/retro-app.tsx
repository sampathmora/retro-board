"use client";

import { RetroProvider, useRetro } from "@/context/retro-context";
import { BoardView } from "@/components/board-view";
import { TopBar } from "@/components/top-bar";

function RetroShell() {
  const { state } = useRetro();

  if (!state.hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--muted)]">
        Loading retro board…
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <BoardView />
      {state.toast ? (
        <div
          data-testid="toast"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow-lg dark:bg-white dark:text-slate-900"
        >
          {state.toast}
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
