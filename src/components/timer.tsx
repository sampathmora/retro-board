"use client";

import { Pause, Play, RotateCcw, Timer as TimerIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const PRESETS = [5, 10, 15];

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function RetroTimer() {
  const [preset, setPreset] = useState(5);
  const [customMinutes, setCustomMinutes] = useState("7");
  const [remaining, setRemaining] = useState(5 * 60);
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const duration = useMemo(() => preset * 60, [preset]);
  const finished = remaining === 0;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          setRunning(false);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  function applyMinutes(minutes: number) {
    const next = Math.max(1, Math.min(90, Math.round(minutes)));
    setPreset(next);
    setRemaining(next * 60);
    setRunning(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        data-testid="timer-toggle"
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex h-9 items-center gap-2 rounded-lg border px-2.5 text-sm font-medium transition ${
          finished
            ? "timer-alert border-rose-400/60 bg-rose-500/10 text-rose-600 dark:text-rose-300"
            : "border-[var(--border)] bg-[var(--elevated)] text-[var(--text)] hover:bg-[var(--surface)]"
        }`}
        aria-expanded={open}
        aria-label="Retro timer"
      >
        <TimerIcon className="h-4 w-4" />
        <span data-testid="timer-display" className="font-mono tabular-nums">
          {formatTime(remaining)}
        </span>
      </button>

      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-3 shadow-[var(--shadow)]">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Facilitator timer
          </p>
          <div className="mb-3 flex gap-1.5">
            {PRESETS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                data-testid={`timer-preset-${minutes}`}
                onClick={() => applyMinutes(minutes)}
                className={`h-8 flex-1 rounded-md text-sm font-medium ${
                  preset === minutes
                    ? "bg-blue-600 text-white"
                    : "bg-[var(--surface)] text-[var(--text)] hover:opacity-90"
                }`}
              >
                {minutes}m
              </button>
            ))}
          </div>
          <label className="mb-3 flex items-center gap-2 text-sm text-[var(--muted)]">
            Custom
            <input
              type="number"
              min={1}
              max={90}
              value={customMinutes}
              onChange={(event) => setCustomMinutes(event.target.value)}
              className="h-8 w-16 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[var(--text)]"
            />
            <button
              type="button"
              onClick={() => applyMinutes(Number(customMinutes) || 1)}
              className="h-8 rounded-md bg-[var(--surface)] px-2 text-sm text-[var(--text)]"
            >
              Set
            </button>
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="timer-start"
              onClick={() => {
                if (remaining === 0) setRemaining(duration);
                setRunning((value) => !value);
              }}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-500"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? "Pause" : "Start"}
            </button>
            <button
              type="button"
              data-testid="timer-reset"
              onClick={() => {
                setRunning(false);
                setRemaining(duration);
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-3 text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
          {finished ? (
            <p className="mt-2 text-sm font-medium text-rose-600 dark:text-rose-300">
              Time is up — wrap the current topic.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
