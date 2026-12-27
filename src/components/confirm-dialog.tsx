"use client";

import { useCallback, useRef } from "react";
import { Portal } from "@/components/portal";
import { useDialogBehavior } from "@/hooks/use-dialog";

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel = "Cancel",
  danger = false,
  testId = "confirm-dialog",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  testId?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const handleCancel = useCallback(() => onCancel(), [onCancel]);

  useDialogBehavior({
    open,
    onClose: handleCancel,
    containerRef: panelRef,
  });

  if (!open) return null;

  return (
    <Portal>
      <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-6">
        <button
          type="button"
          className="absolute inset-0 cursor-default"
          aria-label="Dismiss confirmation"
          onClick={onCancel}
        />
        <div
          ref={panelRef}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={`${testId}-title`}
          aria-describedby={`${testId}-body`}
          data-testid={testId}
          className="relative z-10 w-full max-w-md rounded-t-2xl border border-[var(--border)] bg-[var(--elevated)] p-5 shadow-[var(--shadow)] sm:rounded-2xl"
        >
          <h2 id={`${testId}-title`} className="text-lg font-semibold">
            {title}
          </h2>
          <p id={`${testId}-body`} className="mt-2 text-sm leading-6 text-[var(--muted)]">
            {body}
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              data-testid="confirm-cancel"
              onClick={onCancel}
              className="inline-flex h-11 items-center rounded-lg px-3 text-sm hover:bg-[var(--surface)]"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              data-testid="confirm-accept"
              onClick={onConfirm}
              className={`inline-flex h-11 items-center rounded-lg px-4 text-sm font-medium text-white ${
                danger ? "bg-rose-600 hover:bg-rose-500" : "bg-blue-600 hover:bg-blue-500"
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
