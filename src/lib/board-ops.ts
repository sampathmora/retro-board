import { createId } from "./ids";
import { COLUMN_ACCENTS } from "./templates";
import type { Board, Card, Column, LabelId } from "./types";

function touch(board: Board): Board {
  return { ...board, updatedAt: Date.now(), isSample: false };
}

export function findColumnByCardId(
  board: Board,
  cardId: string,
): Column | undefined {
  return board.columns.find((column) =>
    column.cards.some((card) => card.id === cardId),
  );
}

export function addColumn(board: Board, title: string): Board {
  const accent = COLUMN_ACCENTS[board.columns.length % COLUMN_ACCENTS.length];
  const column: Column = {
    id: createId("col"),
    title: title.trim() || "New column",
    accent,
    cards: [],
    sortByVotes: false,
  };
  return touch({ ...board, columns: [...board.columns, column] });
}

export function renameColumn(
  board: Board,
  columnId: string,
  title: string,
): Board {
  const next = title.trim();
  if (!next) return board;
  return touch({
    ...board,
    columns: board.columns.map((column) =>
      column.id === columnId ? { ...column, title: next } : column,
    ),
  });
}

export function deleteColumn(board: Board, columnId: string): Board {
  if (board.columns.length <= 1) return board;
  return touch({
    ...board,
    columns: board.columns.filter((column) => column.id !== columnId),
  });
}

export function reorderColumns(
  board: Board,
  fromIndex: number,
  toIndex: number,
): Board {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= board.columns.length ||
    toIndex >= board.columns.length
  ) {
    return board;
  }
  const columns = [...board.columns];
  const [moved] = columns.splice(fromIndex, 1);
  columns.splice(toIndex, 0, moved);
  return touch({ ...board, columns });
}

export function moveColumnBy(
  board: Board,
  columnId: string,
  delta: number,
): Board {
  const fromIndex = board.columns.findIndex((column) => column.id === columnId);
  return reorderColumns(board, fromIndex, fromIndex + delta);
}

export function toggleColumnSort(board: Board, columnId: string): Board {
  return {
    ...board,
    columns: board.columns.map((column) =>
      column.id === columnId
        ? { ...column, sortByVotes: !column.sortByVotes }
        : column,
    ),
  };
}

export function addCard(
  board: Board,
  columnId: string,
  text: string,
  author: string,
): Board {
  const trimmed = text.trim();
  if (!trimmed) return board;
  const card: Card = {
    id: createId("card"),
    text: trimmed,
    author: author.trim() || "You",
    labels: [],
    votes: 0,
    voted: false,
    assignee: "",
    done: false,
    createdAt: Date.now(),
  };
  return touch({
    ...board,
    columns: board.columns.map((column) =>
      column.id === columnId
        ? { ...column, cards: [...column.cards, card] }
        : column,
    ),
  });
}

export function updateCard(
  board: Board,
  cardId: string,
  patch: Partial<
    Pick<Card, "text" | "author" | "labels" | "assignee" | "done" | "votes" | "voted">
  >,
): Board {
  return touch({
    ...board,
    columns: board.columns.map((column) => ({
      ...column,
      cards: column.cards.map((card) =>
        card.id === cardId ? { ...card, ...patch } : card,
      ),
    })),
  });
}

export function deleteCard(board: Board, cardId: string): Board {
  return touch({
    ...board,
    columns: board.columns.map((column) => ({
      ...column,
      cards: column.cards.filter((card) => card.id !== cardId),
    })),
  });
}

export function voteCard(board: Board, cardId: string): Board {
  return touch({
    ...board,
    columns: board.columns.map((column) => ({
      ...column,
      cards: column.cards.map((card) => {
        if (card.id !== cardId) return card;
        if (card.voted) {
          return { ...card, voted: false, votes: Math.max(0, card.votes - 1) };
        }
        return { ...card, voted: true, votes: card.votes + 1 };
      }),
    })),
  });
}

export function moveCard(
  board: Board,
  cardId: string,
  toColumnId: string,
  toIndex: number,
): Board {
  const fromColumn = findColumnByCardId(board, cardId);
  if (!fromColumn) return board;
  const card = fromColumn.cards.find((item) => item.id === cardId);
  if (!card) return board;

  const columns = board.columns.map((column) => ({
    ...column,
    cards: column.cards.filter((item) => item.id !== cardId),
  }));

  const target = columns.find((column) => column.id === toColumnId);
  if (!target) return board;

  const index = Math.max(0, Math.min(toIndex, target.cards.length));
  target.cards = [
    ...target.cards.slice(0, index),
    card,
    ...target.cards.slice(index),
  ];

  return touch({ ...board, columns });
}

export function moveCardBy(
  board: Board,
  cardId: string,
  direction: "up" | "down" | "left" | "right",
): Board {
  const fromColumn = findColumnByCardId(board, cardId);
  if (!fromColumn) return board;
  const fromIndex = fromColumn.cards.findIndex((card) => card.id === cardId);
  const columnIndex = board.columns.findIndex(
    (column) => column.id === fromColumn.id,
  );

  if (direction === "up") {
    return moveCard(board, cardId, fromColumn.id, Math.max(0, fromIndex - 1));
  }
  if (direction === "down") {
    return moveCard(
      board,
      cardId,
      fromColumn.id,
      Math.min(fromColumn.cards.length - 1, fromIndex + 1),
    );
  }

  const targetIndex = direction === "left" ? columnIndex - 1 : columnIndex + 1;
  const target = board.columns[targetIndex];
  if (!target) return board;
  return moveCard(board, cardId, target.id, target.cards.length);
}

export function cardMatches(
  card: Card,
  query: string,
  label: LabelId | null,
): boolean {
  if (label && !card.labels.includes(label)) return false;
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [card.text, card.author, card.assignee, ...card.labels]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

export function visibleCards(
  column: Column,
  query: string,
  label: LabelId | null,
  boardSortByVotes: boolean,
): Card[] {
  const filtered = column.cards.filter((card) =>
    cardMatches(card, query, label),
  );
  if (column.sortByVotes || boardSortByVotes) {
    return [...filtered].sort((a, b) => b.votes - a.votes || b.createdAt - a.createdAt);
  }
  return filtered;
}
