"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { CardModal } from "@/components/card-modal";
import { BoardColumn } from "@/components/column";
import { CardPreview } from "@/components/retro-card";
import { useRetro } from "@/context/retro-context";
import { findColumnByCardId } from "@/lib/board-ops";
import type { Card } from "@/lib/types";

function columnIdFromDndId(id: string): string | null {
  if (id.startsWith("column:")) return id.slice("column:".length);
  if (id.startsWith("column-drop:")) return id.slice("column-drop:".length);
  return null;
}

export function BoardView() {
  const { board, addColumn, moveCard, reorderColumns } = useRetro();
  const [activeCard, setActiveCard] = useState<Card | null>(null);
  const [openCard, setOpenCard] = useState<{ card: Card; columnId: string } | null>(
    null,
  );
  const [addingColumn, setAddingColumn] = useState(false);
  const [columnTitle, setColumnTitle] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const columnIds = useMemo(
    () => board.columns.map((column) => `column:${column.id}`),
    [board.columns],
  );

  function resolveColumnId(id: string): string | null {
    return columnIdFromDndId(id) ?? findColumnByCardId(board, id)?.id ?? null;
  }

  function onDragStart(event: DragStartEvent) {
    const id = String(event.active.id);
    if (id.startsWith("column:")) return;
    const column = findColumnByCardId(board, id);
    const card = column?.cards.find((item) => item.id === id) ?? null;
    setActiveCard(card);
  }

  function onDragOver(event: DragOverEvent) {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId || activeId.startsWith("column:")) return;

    const fromColumnId = resolveColumnId(activeId);
    const toColumnId = resolveColumnId(overId);
    if (!fromColumnId || !toColumnId || fromColumnId === toColumnId) return;

    const toColumn = board.columns.find((column) => column.id === toColumnId);
    if (!toColumn) return;
    const overIndex = toColumn.cards.findIndex((card) => card.id === overId);
    moveCard(activeId, toColumnId, overIndex >= 0 ? overIndex : toColumn.cards.length);
  }

  function onDragEnd(event: DragEndEvent) {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    setActiveCard(null);
    if (!overId) return;

    if (activeId.startsWith("column:")) {
      const fromId = columnIdFromDndId(activeId);
      const toId = resolveColumnId(overId);
      if (!fromId || !toId || fromId === toId) return;
      const fromIndex = board.columns.findIndex((column) => column.id === fromId);
      const toIndex = board.columns.findIndex((column) => column.id === toId);
      reorderColumns(fromIndex, toIndex);
      return;
    }

    const fromColumn = findColumnByCardId(board, activeId);
    const toColumnId = resolveColumnId(overId);
    if (!fromColumn || !toColumnId) return;
    const toColumn = board.columns.find((column) => column.id === toColumnId);
    if (!toColumn) return;

    const fromIndex = fromColumn.cards.findIndex((card) => card.id === activeId);
    const overIndex = toColumn.cards.findIndex((card) => card.id === overId);
    const toIndex =
      overIndex >= 0
        ? overIndex
        : fromColumn.id === toColumnId
          ? fromIndex
          : toColumn.cards.length;
    if (fromColumn.id === toColumnId && fromIndex === toIndex) return;
    moveCard(activeId, toColumnId, toIndex);
  }

  const liveCard =
    openCard &&
    board.columns
      .flatMap((column) =>
        column.cards.map((card) => ({ card, columnId: column.id })),
      )
      .find((item) => item.card.id === openCard.card.id);

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
      >
        <div
          data-testid="board-scroll"
          className="board-scroll flex min-h-0 flex-1 gap-3 overflow-x-auto px-4 pb-4 pt-3"
        >
          <SortableContext
            items={columnIds}
            strategy={horizontalListSortingStrategy}
          >
            {board.columns.map((column) => (
              <BoardColumn
                key={column.id}
                column={column}
                onOpenCard={(card, columnId) => setOpenCard({ card, columnId })}
              />
            ))}
          </SortableContext>

          <div className="w-[260px] shrink-0">
            {addingColumn ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <input
                  autoFocus
                  data-testid="new-column-input"
                  value={columnTitle}
                  onChange={(event) => setColumnTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      addColumn(columnTitle);
                      setColumnTitle("");
                      setAddingColumn(false);
                    }
                    if (event.key === "Escape") {
                      setAddingColumn(false);
                      setColumnTitle("");
                    }
                  }}
                  placeholder="Column title"
                  className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-3 text-sm"
                />
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    data-testid="add-column-submit"
                    onClick={() => {
                      addColumn(columnTitle);
                      setColumnTitle("");
                      setAddingColumn(false);
                    }}
                    className="h-8 rounded-md bg-blue-600 px-3 text-sm font-medium text-white"
                  >
                    Add column
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingColumn(false);
                      setColumnTitle("");
                    }}
                    className="h-8 px-2 text-sm text-[var(--muted)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                data-testid="add-column"
                onClick={() => setAddingColumn(true)}
                className="flex h-12 w-full items-center gap-2 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--elevated)]/50 px-3 text-sm text-[var(--muted)] hover:bg-[var(--elevated)] hover:text-[var(--text)]"
              >
                <Plus className="h-4 w-4" />
                Add column
              </button>
            )}
          </div>
        </div>
        <DragOverlay>
          {activeCard ? <CardPreview card={activeCard} /> : null}
        </DragOverlay>
      </DndContext>

      {liveCard ? (
        <CardModal
          card={liveCard.card}
          columnId={liveCard.columnId}
          onClose={() => setOpenCard(null)}
        />
      ) : null}
    </>
  );
}
