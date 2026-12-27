"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ThumbsUp,
} from "lucide-react";
import type { ReactNode } from "react";
import { useRetro } from "@/context/retro-context";
import { getLabel } from "@/lib/labels";
import type { Card } from "@/lib/types";

export function RetroCard({
  card,
  columnId,
  blurred,
  onOpen,
  dragDisabled,
}: {
  card: Card;
  columnId: string;
  blurred: boolean;
  onOpen: () => void;
  dragDisabled: boolean;
}) {
  const { voteCard, moveCardBy } = useRetro();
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

  return (
    <article
      ref={setNodeRef}
      style={style}
      data-testid={`card-${card.id}`}
      data-card-text={card.text}
      className={`group rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-3 shadow-[var(--shadow)] transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-hover)] ${
        isDragging ? "opacity-40" : ""
      } ${card.done ? "opacity-75" : ""}`}
    >
      <div
        {...attributes}
        {...listeners}
        className={dragDisabled ? "" : "cursor-grab active:cursor-grabbing"}
      >
        <button
          type="button"
          onClick={onOpen}
          className="w-full text-left"
        >
          <p
            className={`text-sm leading-5 ${blurred ? "card-blurred" : ""} ${
              card.done ? "line-through" : ""
            }`}
          >
            {card.text}
          </p>
        </button>
      </div>

      {card.labels.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {card.labels.map((id) => {
            const label = getLabel(id);
            return (
              <span
                key={id}
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${label.className}`}
              >
                {label.name}
              </span>
            );
          })}
        </div>
      ) : null}

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0 text-xs text-[var(--muted)]">
          <span className="truncate">{card.author || "Anonymous"}</span>
          {card.assignee ? (
            <span className="ml-1.5 inline-flex items-center gap-1">
              · {card.assignee}
              {card.done ? <Check className="h-3 w-3 text-emerald-500" /> : null}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          data-testid={`vote-${card.id}`}
          onClick={(event) => {
            event.stopPropagation();
            voteCard(card.id);
          }}
          className={`inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs font-medium ${
            card.voted
              ? "bg-blue-600 text-white"
              : "bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]"
          }`}
          aria-label={`Vote for card, ${card.votes} votes`}
        >
          <ThumbsUp className="h-3.5 w-3.5" />
          <span data-testid={`vote-count-${card.id}`}>{card.votes}</span>
        </button>
      </div>

      <div className="mt-2 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <MoveButton
          label="Move card left"
          testId={`move-left-${card.id}`}
          onClick={() => moveCardBy(card.id, "left")}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </MoveButton>
        <MoveButton
          label="Move card up"
          testId={`move-up-${card.id}`}
          onClick={() => moveCardBy(card.id, "up")}
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </MoveButton>
        <MoveButton
          label="Move card down"
          testId={`move-down-${card.id}`}
          onClick={() => moveCardBy(card.id, "down")}
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </MoveButton>
        <MoveButton
          label="Move card right"
          testId={`move-right-${card.id}`}
          onClick={() => moveCardBy(card.id, "right")}
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </MoveButton>
      </div>
    </article>
  );
}

function MoveButton({
  label,
  testId,
  onClick,
  children,
}: {
  label: string;
  testId: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      onClick={onClick}
      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]"
    >
      {children}
    </button>
  );
}

export function CardPreview({ card }: { card: Card }) {
  return (
    <div className="w-[276px] rounded-xl border border-[var(--border)] bg-[var(--elevated)] p-3 shadow-[var(--shadow-hover)]">
      <p className="text-sm leading-5">{card.text}</p>
    </div>
  );
}
