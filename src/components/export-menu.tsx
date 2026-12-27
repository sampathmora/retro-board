"use client";

import { Copy, Download, FileJson, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useRetro } from "@/context/retro-context";
import { boardToMarkdown, downloadTextFile } from "@/lib/markdown";
import { slugify } from "@/lib/ids";

export function ExportMenu() {
  const { board, exportJson, importJson, showToast } = useRetro();
  const [open, setOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function copyMarkdown() {
    const markdown = boardToMarkdown(board);
    try {
      await navigator.clipboard.writeText(markdown);
      showToast("Markdown copied to clipboard");
    } catch {
      downloadTextFile(
        `${slugify(board.name) || "retro"}.md`,
        markdown,
        "text/markdown",
      );
      showToast("Clipboard unavailable. Markdown downloaded instead.");
    }
    setOpen(false);
  }

  function downloadMarkdown() {
    const markdown = boardToMarkdown(board);
    downloadTextFile(
      `${slugify(board.name) || "retro"}.md`,
      markdown,
      "text/markdown;charset=utf-8",
    );
    showToast("Markdown downloaded");
    setOpen(false);
  }

  function downloadJson() {
    downloadTextFile(
      `${slugify(board.name) || "retro"}-backup.json`,
      exportJson(),
      "application/json",
    );
    showToast("JSON backup downloaded");
    setOpen(false);
  }

  async function onImport(file: File) {
    const text = await file.text();
    setPendingImport(text);
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        data-testid="export-menu"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 text-sm font-medium hover:bg-[var(--surface)]"
      >
        <Download className="h-4 w-4" />
        Export
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-1.5 shadow-[var(--shadow)]"
        >
          <button
            type="button"
            role="menuitem"
            data-testid="copy-markdown"
            onClick={copyMarkdown}
            className="flex h-11 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm hover:bg-[var(--surface)]"
          >
            <Copy className="h-4 w-4" />
            Copy Markdown summary
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="download-markdown"
            onClick={downloadMarkdown}
            className="flex h-11 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm hover:bg-[var(--surface)]"
          >
            <Download className="h-4 w-4" />
            Download Markdown
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="export-json"
            onClick={downloadJson}
            className="flex h-11 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm hover:bg-[var(--surface)]"
          >
            <FileJson className="h-4 w-4" />
            Export JSON backup
          </button>
          <button
            type="button"
            role="menuitem"
            data-testid="import-json"
            onClick={() => fileRef.current?.click()}
            className="flex h-11 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm hover:bg-[var(--surface)]"
          >
            <Upload className="h-4 w-4" />
            Import JSON backup
          </button>
          <input
            ref={fileRef}
            data-testid="import-json-input"
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onImport(file);
              event.target.value = "";
            }}
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace boards with this backup?"
        body="Importing a JSON backup replaces every board saved in this browser. You can undo right after if this was a mistake."
        confirmLabel="Import backup"
        danger
        testId="confirm-import"
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport == null) return;
          const result = importJson(pendingImport);
          setPendingImport(null);
          if (!result.ok) {
            setImportError(result.error);
          }
        }}
      />

      <ConfirmDialog
        open={importError !== null}
        title="Could not import that file"
        body={importError ?? ""}
        confirmLabel="OK"
        cancelLabel="Close"
        testId="import-error"
        onCancel={() => setImportError(null)}
        onConfirm={() => setImportError(null)}
      />
    </div>
  );
}
