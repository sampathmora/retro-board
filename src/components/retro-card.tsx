"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical, ThumbsUp } from "lucide-react";
import { useRetro } from "@/context/retro-context";
import { HIDDEN_META, HIDDEN_NOTE } from "@/lib/blur";
import { getLabel } from "@/lib/labels";
import type { Card } from "@/lib/types";

export function RetroCard({
  card,
  columnId,
  hidden,
  onOpen,
  dragDisabled,
  showDone,
}: {
  card: Card;
  columnId: string;
  hidden: boolean;
  onOpen: () => void;
  dragDisabled: boolean;
  showDone: boolean;
}) {
  const { voteCard, votesLeft } = useRetro();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: "card", columnId },
    disabled: dragDisabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const voteDisabled = !card.voted && votesLeft <= 0;

  return (
    <article
      ref={setNodeRef}
      style={style}
      data-testid={`card-${card.id}`}
      data-card-text={hidden ? HIDDEN_NOTE : card.text}
      className={`rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-3 shadow-[var(--shadow)] ${
        isDragging ? "opacity-40" : ""
      } ${card.done && showDone ? "opacity-80" : ""} ${
        dragDisabled ? "" : "cursor-grab active:cursor-grabbing"
      }`}
      {...(dragDisabled ? {} : listeners)}
    >
      <div className="flex items-start gap-1.5">
        <button
          type="button"
          className={`mt-0.5 inline-flex h-11 w-8 shrink-0 items-center justify-center rounded-md text-[var(--muted)] ${
            dragDisabled ? "opacity-40" : "cursor-grab active:cursor-grabbing"
          }`}
          aria-label={
            hidden
              ? "Drag or use keyboard to reorder hidden card"
              : `Drag or use keyboard to reorder card: ${card.text}`
          }
          disabled={dragDisabled}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 flex-1 py-1 text-left"
        >
          {hidden ? (
            <p className="card-blurred text-sm leading-5" aria-hidden="true">
              {HIDDEN_NOTE}
            </p>
          ) : (
            <p
              className={`text-sm leading-5 ${
                card.done && showDone ? "line-through" : ""
              }`}
            >
              {card.text}
            </p>
          )}
          {hidden ? (
            <span className="sr-only">
              Hidden note from another author. Reveal the board to read it.
            </span>
          ) : null}
        </button>
      </div>

      {!hidden && card.labels.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1 pl-9">
          {card.labels.map((id) => {
            const label = getLabel(id);
            return (
              <span
                key={id}
                className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${label.className}`}
              >
                {label.name}
              </span>
            );
          })}
        </div>
      ) : null}

      <div className="mt-2.5 flex items-center justify-between gap-2 pl-9">
        <div className="min-w-0 text-sm text-[var(--muted)]">
          {hidden ? (
            <span aria-hidden="true">{HIDDEN_META}</span>
          ) : (
            <>
              <span className="truncate">{card.author || "Anonymous"}</span>
              {card.assignee ? (
                <span className="ml-1.5 inline-flex items-center gap-1">
                  · {card.assignee}
                  {card.done && showDone ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : null}
                </span>
              ) : null}
            </>
          )}
        </div>
        <button
          type="button"
          data-testid={`vote-${card.id}`}
          disabled={voteDisabled || hidden}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            voteCard(card.id);
          }}
          className={`inline-flex h-11 items-center gap-1 rounded-md px-2 text-sm font-medium disabled:opacity-40 ${
            card.voted
              ? "bg-blue-600 text-white"
              : "bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]"
          }`}
          aria-pressed={card.voted}
          aria-label={
            hidden
              ? "Votes hidden while blur mode is on"
              : `Vote for card, ${card.votes} votes`
          }
        >
          <ThumbsUp className="h-3.5 w-3.5" />
          <span data-testid={`vote-count-${card.id}`}>
            {hidden ? "–" : card.votes}
          </span>
        </button>
      </div>
    </article>
  );
}

export function CardPreview({ card, hidden }: { card: Card; hidden?: boolean }) {
  return (
    <div className="w-[260px] rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-3 shadow-[var(--shadow-hover)]">
      <p className="text-sm leading-5">{hidden ? HIDDEN_NOTE : card.text}</p>
    </div>
  );
}
