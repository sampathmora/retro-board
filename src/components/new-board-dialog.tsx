"use client";

import { X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Portal } from "@/components/portal";
import { useRetro } from "@/context/retro-context";
import { useDialogBehavior } from "@/hooks/use-dialog";
import { TEMPLATES } from "@/lib/templates";
import type { TemplateId } from "@/lib/types";

const DEFAULT_NAME = "Sprint Retro";

export function NewBoardDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { createBoardFromTemplate } = useRetro();
  const [name, setName] = useState(DEFAULT_NAME);
  const [templateId, setTemplateId] = useState<TemplateId>("classic");
  const [discardOpen, setDiscardOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const dirty = name !== DEFAULT_NAME || templateId !== "classic";

  const requestClose = useCallback(() => {
    if (dirty) {
      setDiscardOpen(true);
      return;
    }
    onClose();
  }, [dirty, onClose]);

  useDialogBehavior({
    open: open && !discardOpen,
    onClose: requestClose,
    containerRef: panelRef,
  });

  if (!open) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 sm:items-center sm:p-6">
        <button
          type="button"
          className="absolute inset-0 cursor-default"
          aria-label="Close new board dialog"
          onClick={requestClose}
        />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-board-title"
          data-testid="new-board-dialog"
          className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-[var(--border)] bg-[var(--elevated)] p-5 shadow-[var(--shadow)] sm:rounded-2xl"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 id="new-board-title" className="text-lg font-semibold">
                New retro board
              </h2>
              <p className="text-sm leading-6 text-[var(--muted)]">
                Pick a template. You can rename columns later.
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[var(--surface)]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <label className="mb-4 block text-sm font-medium">
            Board name
            <input
              data-testid="new-board-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3"
            />
          </label>

          <div className="grid gap-2 sm:grid-cols-2">
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                data-testid={`template-${template.id}`}
                aria-pressed={templateId === template.id}
                onClick={() => setTemplateId(template.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  templateId === template.id
                    ? "border-blue-500 bg-blue-500/8 ring-2 ring-blue-500/20"
                    : "border-[var(--border)] hover:bg-[var(--surface)]"
                }`}
              >
                <div className="font-medium">{template.name}</div>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  {template.description}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {template.columns.map((column) => (
                    <span
                      key={column.title}
                      className="rounded-full px-2 py-0.5 text-xs font-medium text-white"
                      style={{ background: column.accent }}
                    >
                      {column.title}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={requestClose}
              className="inline-flex h-11 items-center rounded-lg px-3 text-sm hover:bg-[var(--surface)]"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="create-board-submit"
              onClick={() => {
                createBoardFromTemplate(name, templateId);
                onClose();
              }}
              className="inline-flex h-11 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500"
            >
              Create board
            </button>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={discardOpen}
        title="Discard this new board?"
        body="The name or template you picked will be lost."
        confirmLabel="Discard"
        danger
        testId="discard-new-board"
        onCancel={() => setDiscardOpen(false)}
        onConfirm={() => {
          setDiscardOpen(false);
          onClose();
        }}
      />
    </Portal>
  );
}
