import type { Card } from "./types";

export const HIDDEN_NOTE = "Hidden note";
export const HIDDEN_META = "Hidden";

export function isOwnCard(card: Card, currentAuthor: string): boolean {
  return (
    card.author.trim().toLowerCase() === currentAuthor.trim().toLowerCase()
  );
}

export function shouldHideCard(
  card: Card,
  currentAuthor: string,
  blurMode: boolean,
): boolean {
  return blurMode && !isOwnCard(card, currentAuthor);
}
