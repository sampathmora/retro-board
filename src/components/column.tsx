"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDownWideNarrow,
  GripVertical,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { RetroCard } from "@/components/retro-card";
import { useRetro } from "@/context/retro-context";
import { shouldHideCard } from "@/lib/blur";
import { visibleCards } from "@/lib/board-ops";
import { isActionColumn } from "@/lib/columns";
import { slugify } from "@/lib/ids";
import type { Card, Column } from "@/lib/types";

export function BoardColumn({
  column,
  onOpenCard,
  mobileHidden,
}: {
  column: Column;
  onOpenCard: (card: Card, columnId: string) => void;
  mobileHidden?: boolean;
}) {
  const {
    state,
    board,
    addCard,
    renameColumn,
    deleteColumn,
    toggleColumnSort,
  } = useRetro();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(column.title);
  const [confirmDelete, setConfirmDelete] = useState(false);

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
  const actionColumn = isActionColumn(column);
  const filtering = Boolean(state.searchQuery || state.filterLabel);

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
      className={`flex w-[min(100%,calc(100vw-1.5rem))] shrink-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] md:w-[272px] ${
        isDragging ? "opacity-50" : ""
      } ${mobileHidden ? "hidden md:flex" : ""}`}
    >
      <header
        className="rounded-t-2xl px-3 pb-2 pt-3"
        style={{ boxShadow: `inset 0 3px 0 ${column.accent}` }}
      >
        <div className="flex items-start gap-1.5">
          <button
            type="button"
            className="mt-0.5 inline-flex h-11 w-8 cursor-grab items-center justify-center text-[var(--muted)] active:cursor-grabbing"
            aria-label={`Drag or use keyboard to reorder ${column.title}`}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            {renaming ? (
              <input
                autoFocus
                aria-label="Column title"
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
                className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--elevated)] px-2 text-sm font-semibold"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTitleDraft(column.title);
                  setRenaming(true);
                }}
                className="block w-full truncate text-left text-sm font-semibold"
              >
                {column.title}
              </button>
            )}
            <p className="text-sm text-[var(--muted)]">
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
            aria-pressed={column.sortByVotes}
            onClick={() => toggleColumnSort(column.id)}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-md ${
              column.sortByVotes
                ? "bg-blue-600 text-white"
                : "text-[var(--muted)] hover:bg-[var(--elevated)]"
            }`}
            aria-label={`Sort ${column.title} by votes`}
            title="Sort by votes"
          >
            <ArrowDownWideNarrow className="h-4 w-4" />
          </button>
          <div className="relative">
            <button
              type="button"
              data-testid={`column-menu-${slug}`}
              onClick={() => setMenuOpen((value) => !value)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--elevated)]"
              aria-label={`${column.title} column menu`}
              aria-expanded={menuOpen}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen ? (
              <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-1 shadow-[var(--shadow)]">
                <button
                  type="button"
                  className="block h-11 w-full rounded-lg px-2 text-left text-sm hover:bg-[var(--surface)]"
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
                  disabled={board.columns.length <= 1}
                  className="flex h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-sm text-rose-700 hover:bg-rose-500/10 disabled:opacity-40 dark:text-rose-300"
                  onClick={() => {
                    setMenuOpen(false);
                    if (column.cards.length === 0) {
                      deleteColumn(column.id);
                      return;
                    }
                    setConfirmDelete(true);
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
        className="flex flex-col gap-2 px-2.5 pb-1"
      >
        <SortableContext
          items={cards.map((card) => card.id)}
          strategy={verticalListSortingStrategy}
        >
          {cards.map((card) => (
            <RetroCard
              key={card.id}
              card={card}
              columnId={column.id}
              hidden={shouldHideCard(card, state.currentAuthor, state.blurMode)}
              dragDisabled={dragDisabled}
              showDone={actionColumn}
              onOpen={() => onOpenCard(card, column.id)}
            />
          ))}
        </SortableContext>
        {cards.length === 0 ? (
          <p
            data-testid={`empty-column-${slug}`}
            className="rounded-xl border border-dashed border-[var(--border)] px-3 py-4 text-sm leading-6 text-[var(--muted)]"
          >
            {filtering
              ? "No cards in this column match the current search or label."
              : "No cards yet. Add the first note below."}
          </p>
        ) : null}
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
              className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-[var(--muted)]"
            />
            <div className="mt-1 flex gap-2">
              <button
                type="button"
                data-testid={`add-card-submit-${slug}`}
                onClick={submitCard}
                className="inline-flex h-11 items-center rounded-md bg-blue-600 px-3 text-sm font-medium text-white"
              >
                Add card
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setDraft("");
                }}
                className="inline-flex h-11 items-center rounded-md px-2 text-sm text-[var(--muted)]"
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
            className="flex h-11 w-full items-center gap-1.5 rounded-lg px-2 text-sm text-[var(--muted)] hover:bg-[var(--elevated)] hover:text-[var(--text)]"
          >
            <Plus className="h-4 w-4" />
            Add card
          </button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete “${column.title}”?`}
        body={`This removes the column and its ${column.cards.length} cards.`}
        confirmLabel="Delete column"
        danger
        testId="confirm-delete-column"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteColumn(column.id);
          setConfirmDelete(false);
        }}
      />
    </section>
  );
}
