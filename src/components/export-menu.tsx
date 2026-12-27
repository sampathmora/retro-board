"use client";

import { Copy, Download, FileJson, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRetro } from "@/context/retro-context";
import { boardToMarkdown, downloadTextFile } from "@/lib/markdown";
import { slugify } from "@/lib/ids";

export function ExportMenu() {
  const { board, exportJson, importJson, showToast } = useRetro();
  const [open, setOpen] = useState(false);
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
      showToast("Clipboard unavailable — Markdown downloaded");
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
    if (importJson(text)) {
      showToast("Boards imported");
    } else {
      showToast("Could not import that JSON file");
    }
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        data-testid="export-menu"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 text-sm font-medium hover:bg-[var(--surface)]"
      >
        <Download className="h-4 w-4" />
        Export
      </button>
      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-1.5 shadow-[var(--shadow)]">
          <button
            type="button"
            data-testid="copy-markdown"
            onClick={copyMarkdown}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[var(--surface)]"
          >
            <Copy className="h-4 w-4" />
            Copy Markdown summary
          </button>
          <button
            type="button"
            data-testid="download-markdown"
            onClick={downloadMarkdown}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[var(--surface)]"
          >
            <Download className="h-4 w-4" />
            Download Markdown
          </button>
          <button
            type="button"
            data-testid="export-json"
            onClick={downloadJson}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[var(--surface)]"
          >
            <FileJson className="h-4 w-4" />
            Export JSON backup
          </button>
          <button
            type="button"
            data-testid="import-json"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[var(--surface)]"
          >
            <Upload className="h-4 w-4" />
            Import JSON backup
          </button>
          <input
            ref={fileRef}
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
    </div>
  );
}
