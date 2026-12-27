"use client";

import { Pause, Play, RotateCcw, Timer as TimerIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRetro } from "@/context/retro-context";
import { hydrateTimer } from "@/lib/storage";

const PRESETS = [5, 10, 15];

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function RetroTimer() {
  const { state, setTimer } = useRetro();
  const timer = state.timer;
  const [customMinutes, setCustomMinutes] = useState("7");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => {
      const next = hydrateTimer(timer);
      if (next.remainingSeconds !== timer.remainingSeconds || next.running !== timer.running) {
        setTimer(next);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [timer, setTimer]);

  const duration = useMemo(() => timer.presetMinutes * 60, [timer.presetMinutes]);
  const finished = timer.remainingSeconds === 0;

  function applyMinutes(minutes: number) {
    const next = Math.max(1, Math.min(90, Math.round(minutes)));
    setTimer({
      presetMinutes: next,
      remainingSeconds: next * 60,
      running: false,
      endsAt: null,
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        data-testid="timer-toggle"
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex h-11 items-center gap-2 rounded-lg border px-2.5 text-sm font-medium transition ${
          finished
            ? "timer-alert border-rose-400/60 bg-rose-500/10 text-rose-700 dark:text-rose-300"
            : "border-[var(--border)] bg-[var(--elevated)] text-[var(--text)] hover:bg-[var(--surface)]"
        }`}
        aria-expanded={open}
        aria-label={`Retro timer, ${formatTime(timer.remainingSeconds)} remaining`}
      >
        <TimerIcon className="h-4 w-4" />
        <span className="hidden sm:inline">Timer</span>
        <span data-testid="timer-display" className="font-mono tabular-nums">
          {formatTime(timer.remainingSeconds)}
        </span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Facilitator timer"
          className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-3 shadow-[var(--shadow)]"
        >
          <p className="mb-2 text-sm font-semibold text-[var(--text)]">
            Facilitator timer
          </p>
          <div className="mb-3 flex gap-1.5">
            {PRESETS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                data-testid={`timer-preset-${minutes}`}
                aria-pressed={timer.presetMinutes === minutes}
                onClick={() => applyMinutes(minutes)}
                className={`h-11 flex-1 rounded-md text-sm font-medium ${
                  timer.presetMinutes === minutes
                    ? "bg-blue-600 text-white"
                    : "bg-[var(--surface)] text-[var(--text)] hover:opacity-90"
                }`}
              >
                {minutes}m
              </button>
            ))}
          </div>
          <label className="mb-3 flex items-center gap-2 text-sm text-[var(--muted)]">
            Custom minutes
            <input
              type="number"
              min={1}
              max={90}
              value={customMinutes}
              onChange={(event) => setCustomMinutes(event.target.value)}
              className="h-11 w-16 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[var(--text)]"
            />
            <button
              type="button"
              onClick={() => applyMinutes(Number(customMinutes) || 1)}
              className="h-11 rounded-md bg-[var(--surface)] px-2 text-sm text-[var(--text)]"
            >
              Set
            </button>
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="timer-start"
              onClick={() => {
                const remaining =
                  timer.remainingSeconds === 0 ? duration : timer.remainingSeconds;
                if (timer.running) {
                  setTimer({
                    ...timer,
                    remainingSeconds: remaining,
                    running: false,
                    endsAt: null,
                  });
                  return;
                }
                setTimer({
                  ...timer,
                  remainingSeconds: remaining,
                  running: true,
                  endsAt: Date.now() + remaining * 1000,
                });
              }}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-500"
            >
              {timer.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timer.running ? "Pause" : "Start"}
            </button>
            <button
              type="button"
              data-testid="timer-reset"
              onClick={() => {
                setTimer({
                  presetMinutes: timer.presetMinutes,
                  remainingSeconds: duration,
                  running: false,
                  endsAt: null,
                });
              }}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-3 text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
          {finished ? (
            <p className="mt-2 text-sm font-medium text-rose-700 dark:text-rose-300">
              Time is up. Wrap the current topic.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
