"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDownAZ,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { RetroCard } from "@/components/retro-card";
import { useRetro } from "@/context/retro-context";
import { visibleCards } from "@/lib/board-ops";
import { slugify } from "@/lib/ids";
import type { Card, Column } from "@/lib/types";

export function BoardColumn({
  column,
  onOpenCard,
}: {
  column: Column;
  onOpenCard: (card: Card, columnId: string) => void;
}) {
  const {
    state,
    board,
    addCard,
    renameColumn,
    deleteColumn,
    moveColumn,
    toggleColumnSort,
  } = useRetro();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(column.title);

  const cards = useMemo(
    () =>
      visibleCards(
        column,
        state.searchQuery,
        state.filterLabel,
        state.boardSortByVotes,
      ),
    [column, state.searchQuery, state.filterLabel, state.boardSortByVotes],
  );

  const dragDisabled = Boolean(state.searchQuery || state.filterLabel);
  const slug = slugify(column.title);

  const {
    attributes,
    listeners,
    setNodeRef: setSortableRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `column:${column.id}`,
    data: { type: "column", columnId: column.id },
  });

  const { setNodeRef: setDroppableRef } = useDroppable({
    id: `column-drop:${column.id}`,
    data: { type: "column", columnId: column.id },
  });

  function submitCard() {
    if (!draft.trim()) {
      setAdding(false);
      return;
    }
    addCard(column.id, draft);
    setDraft("");
  }

  function commitRename() {
    renameColumn(column.id, titleDraft);
    setRenaming(false);
  }

  return (
    <section
      ref={setSortableRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      data-testid={`column-${slug}`}
      className={`flex w-[300px] shrink-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <header
        className="rounded-t-2xl px-3 pb-2 pt-3"
        style={{ boxShadow: `inset 0 3px 0 ${column.accent}` }}
      >
        <div className="flex items-start gap-1.5">
          <button
            type="button"
            className="mt-0.5 cursor-grab text-[var(--muted)] active:cursor-grabbing"
            aria-label={`Reorder ${column.title}`}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            {renaming ? (
              <input
                autoFocus
                value={titleDraft}
                onChange={(event) => setTitleDraft(event.target.value)}
                onBlur={commitRename}
                onKeyDown={(event) => {
                  if (event.key === "Enter") commitRename();
                  if (event.key === "Escape") {
                    setTitleDraft(column.title);
                    setRenaming(false);
                  }
                }}
                className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--elevated)] px-2 text-sm font-semibold"
              />
            ) : (
              <button
                type="button"
                onDoubleClick={() => {
                  setTitleDraft(column.title);
                  setRenaming(true);
                }}
                className="block w-full truncate text-left text-sm font-semibold"
              >
                {column.title}
              </button>
            )}
            <p className="text-xs text-[var(--muted)]">
              {cards.length}
              {cards.length !== column.cards.length
                ? ` of ${column.cards.length}`
                : ""}{" "}
              {column.cards.length === 1 ? "card" : "cards"}
            </p>
          </div>
          <button
            type="button"
            data-testid={`sort-${slug}`}
            onClick={() => toggleColumnSort(column.id)}
            className={`rounded-md p-1.5 ${
              column.sortByVotes
                ? "bg-blue-600 text-white"
                : "text-[var(--muted)] hover:bg-[var(--elevated)]"
            }`}
            aria-label={`Sort ${column.title} by votes`}
            title="Sort by votes"
          >
            <ArrowDownAZ className="h-4 w-4" />
          </button>
          <div className="relative">
            <button
              type="button"
              data-testid={`column-menu-${slug}`}
              onClick={() => setMenuOpen((value) => !value)}
              className="rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--elevated)]"
              aria-label={`${column.title} column menu`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen ? (
              <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-1 shadow-[var(--shadow)]">
                <button
                  type="button"
                  className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--surface)]"
                  onClick={() => {
                    setTitleDraft(column.title);
                    setRenaming(true);
                    setMenuOpen(false);
                  }}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--surface)]"
                  onClick={() => {
                    moveColumn(column.id, -1);
                    setMenuOpen(false);
                  }}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Move left
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--surface)]"
                  onClick={() => {
                    moveColumn(column.id, 1);
                    setMenuOpen(false);
                  }}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                  Move right
                </button>
                <button
                  type="button"
                  disabled={board.columns.length <= 1}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-rose-600 hover:bg-rose-500/10 disabled:opacity-40"
                  onClick={() => {
                    if (
                      column.cards.length === 0 ||
                      window.confirm(
                        `Delete “${column.title}” and its ${column.cards.length} cards?`,
                      )
                    ) {
                      deleteColumn(column.id);
                    }
                    setMenuOpen(false);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete column
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <div
        ref={setDroppableRef}
        className="flex min-h-[120px] flex-1 flex-col gap-2 overflow-y-auto px-2.5 pb-2"
      >
        <SortableContext
          items={cards.map((card) => card.id)}
          strategy={verticalListSortingStrategy}
        >
          {cards.map((card) => {
            const blurred =
              state.blurMode &&
              card.author.trim().toLowerCase() !==
                state.currentAuthor.trim().toLowerCase();
            return (
              <RetroCard
                key={card.id}
                card={card}
                columnId={column.id}
                blurred={blurred}
                dragDisabled={dragDisabled}
                onOpen={() => onOpenCard(card, column.id)}
              />
            );
          })}
        </SortableContext>
      </div>

      <div className="p-2.5 pt-1">
        {adding ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-2">
            <textarea
              autoFocus
              data-testid={`add-card-input-${slug}`}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submitCard();
                }
                if (event.key === "Escape") {
                  setAdding(false);
                  setDraft("");
                }
              }}
              placeholder="Write a card, then press Enter"
              rows={3}
              className="w-full resize-none bg-transparent text-sm outline-none"
            />
            <div className="mt-1 flex gap-2">
              <button
                type="button"
                data-testid={`add-card-submit-${slug}`}
                onClick={submitCard}
                className="h-8 rounded-md bg-blue-600 px-3 text-sm font-medium text-white"
              >
                Add card
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setDraft("");
                }}
                className="h-8 rounded-md px-2 text-sm text-[var(--muted)]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-testid={`add-card-${slug}`}
            onClick={() => setAdding(true)}
            className="flex h-9 w-full items-center gap-1.5 rounded-lg px-2 text-sm text-[var(--muted)] hover:bg-[var(--elevated)] hover:text-[var(--text)]"
          >
            <Plus className="h-4 w-4" />
            Add card
          </button>
        )}
      </div>
    </section>
  );
}
