"use client";

import { Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useRetro } from "@/context/retro-context";
import { LABELS } from "@/lib/labels";
import type { Card, LabelId } from "@/lib/types";

export function CardModal({
  card,
  columnId,
  onClose,
}: {
  card: Card;
  columnId: string;
  onClose: () => void;
}) {
  const { board, updateCard, deleteCard, moveCard, voteCard } = useRetro();
  const [text, setText] = useState(card.text);
  const [author, setAuthor] = useState(card.author);
  const [assignee, setAssignee] = useState(card.assignee);
  const [labels, setLabels] = useState<LabelId[]>(card.labels);
  const [done, setDone] = useState(card.done);
  const [targetColumn, setTargetColumn] = useState(columnId);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function toggleLabel(id: LabelId) {
    setLabels((current) =>
      current.includes(id)
        ? current.filter((label) => label !== id)
        : [...current, id],
    );
  }

  function save() {
    updateCard(card.id, {
      text: text.trim() || card.text,
      author: author.trim(),
      assignee: assignee.trim(),
      labels,
      done,
    });
    if (targetColumn !== columnId) {
      const column = board.columns.find((item) => item.id === targetColumn);
      moveCard(card.id, targetColumn, column?.cards.length ?? 0);
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-6">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close card details"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-modal-title"
        data-testid="card-modal"
        className="relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[var(--border)] bg-[var(--elevated)] shadow-[var(--shadow)] sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h2 id="card-modal-title" className="font-semibold">
            Card details
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-[var(--surface)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-4">
          <label className="block text-sm font-medium">
            Note
            <textarea
              data-testid="card-text-input"
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={4}
              className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Author
              <input
                data-testid="card-author-input"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3"
              />
            </label>
            <label className="block text-sm font-medium">
              Assignee
              <input
                data-testid="card-assignee-input"
                value={assignee}
                onChange={(event) => setAssignee(event.target.value)}
                placeholder="Optional"
                className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3"
              />
            </label>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Labels</p>
            <div className="flex flex-wrap gap-1.5">
              {LABELS.map((label) => {
                const active = labels.includes(label.id);
                return (
                  <button
                    key={label.id}
                    type="button"
                    data-testid={`label-${label.id}`}
                    onClick={() => toggleLabel(label.id)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
                      active
                        ? label.className
                        : "bg-[var(--surface)] text-[var(--muted)] ring-[var(--border)]"
                    }`}
                  >
                    {label.name}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              data-testid="card-done"
              checked={done}
              onChange={(event) => setDone(event.target.checked)}
              className="h-4 w-4 rounded border-[var(--border)]"
            />
            Mark action item done
          </label>

          <label className="block text-sm font-medium">
            Column
            <select
              data-testid="card-column-select"
              value={targetColumn}
              onChange={(event) => setTargetColumn(event.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3"
            >
              {board.columns.map((column) => (
                <option key={column.id} value={column.id}>
                  {column.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] px-4 py-3">
          <button
            type="button"
            data-testid="delete-card"
            onClick={() => {
              deleteCard(card.id);
              onClose();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-rose-600 hover:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => voteCard(card.id)}
              className="h-10 rounded-lg border border-[var(--border)] px-3 text-sm"
            >
              {card.voted ? "Remove vote" : "Vote"} · {card.votes}
            </button>
            <button
              type="button"
              data-testid="save-card"
              onClick={save}
              className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
