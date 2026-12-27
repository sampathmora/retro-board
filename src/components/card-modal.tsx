"use client";

import { Trash2, X } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Portal } from "@/components/portal";
import { useRetro } from "@/context/retro-context";
import { useDialogBehavior } from "@/hooks/use-dialog";
import { HIDDEN_META, HIDDEN_NOTE, shouldHideCard } from "@/lib/blur";
import { isActionColumn } from "@/lib/columns";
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
  const { state, board, updateCard, deleteCard, moveCard, voteCard, votesLeft } =
    useRetro();
  const hidden = shouldHideCard(card, state.currentAuthor, state.blurMode);
  const column = board.columns.find((item) => item.id === columnId);
  const showDone = column ? isActionColumn(column) : false;
  const [text, setText] = useState(card.text);
  const [author, setAuthor] = useState(card.author);
  const [assignee, setAssignee] = useState(card.assignee);
  const [labels, setLabels] = useState<LabelId[]>(card.labels);
  const [done, setDone] = useState(card.done);
  const [targetColumn, setTargetColumn] = useState(columnId);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const dirty = useMemo(() => {
    if (hidden) return false;
    return (
      text !== card.text ||
      author !== card.author ||
      assignee !== card.assignee ||
      done !== card.done ||
      targetColumn !== columnId ||
      labels.join() !== card.labels.join()
    );
  }, [hidden, text, card, author, assignee, done, targetColumn, columnId, labels]);

  const requestClose = useCallback(() => {
    if (confirmDelete || discardOpen) return;
    if (dirty) {
      setDiscardOpen(true);
      return;
    }
    onClose();
  }, [confirmDelete, discardOpen, dirty, onClose]);

  useDialogBehavior({
    open: !confirmDelete && !discardOpen,
    onClose: requestClose,
    containerRef: panelRef,
  });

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
      done: showDone ? done : card.done,
    });
    if (targetColumn !== columnId) {
      const next = board.columns.find((item) => item.id === targetColumn);
      moveCard(card.id, targetColumn, next?.cards.length ?? 0);
    }
    onClose();
  }

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-6">
        <button
          type="button"
          className="absolute inset-0 cursor-default"
          aria-label="Close card details"
          onClick={requestClose}
        />
        <div
          ref={panelRef}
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
              onClick={requestClose}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--surface)]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {hidden ? (
            <div className="space-y-3 p-4" data-testid="card-modal-hidden">
              <p className="card-blurred text-sm" aria-hidden="true">
                {HIDDEN_NOTE}
              </p>
              <p className="text-sm leading-6 text-[var(--muted)]">
                This note belongs to another author. Reveal the board to read or edit it.
              </p>
              <p className="sr-only">
                Hidden note. Author {HIDDEN_META}. Reveal the board to see the details.
              </p>
            </div>
          ) : (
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
                    className="mt-1.5 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Assignee
                  <input
                    data-testid="card-assignee-input"
                    value={assignee}
                    onChange={(event) => setAssignee(event.target.value)}
                    placeholder="Optional"
                    className="mt-1.5 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 placeholder:text-[var(--muted)]"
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
                        aria-pressed={active}
                        onClick={() => toggleLabel(label.id)}
                        className={`h-9 rounded-full px-2.5 text-xs font-medium ring-1 ${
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

              {showDone ? (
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
              ) : null}

              <label className="block text-sm font-medium">
                Column
                <select
                  data-testid="card-column-select"
                  value={targetColumn}
                  onChange={(event) => setTargetColumn(event.target.value)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3"
                >
                  {board.columns.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] px-4 py-3">
            {hidden ? (
              <span />
            ) : (
              <button
                type="button"
                data-testid="delete-card"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-sm text-rose-700 hover:bg-rose-500/10 dark:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            )}
            <div className="flex gap-2">
              {hidden ? null : (
                <button
                  type="button"
                  disabled={!card.voted && votesLeft <= 0}
                  onClick={() => voteCard(card.id)}
                  className="inline-flex h-11 items-center rounded-lg border border-[var(--border)] px-3 text-sm disabled:opacity-40"
                >
                  {card.voted ? "Remove vote" : "Vote"} · {card.votes}
                </button>
              )}
              {hidden ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-11 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500"
                >
                  Close
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="save-card"
                  onClick={save}
                  className="inline-flex h-11 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500"
                >
                  Save
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this card?"
        body="The note will be removed from the board. You can undo right after."
        confirmLabel="Delete card"
        danger
        testId="confirm-delete-card"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteCard(card.id);
          setConfirmDelete(false);
          onClose();
        }}
      />
      <ConfirmDialog
        open={discardOpen}
        title="Discard unsaved changes?"
        body="Your edits to this card will be lost."
        confirmLabel="Discard"
        danger
        testId="discard-card-changes"
        onCancel={() => setDiscardOpen(false)}
        onConfirm={() => {
          setDiscardOpen(false);
          onClose();
        }}
      />
    </Portal>
  );
}
