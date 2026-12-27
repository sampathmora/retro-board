import { getLabel } from "./labels";
import type { Board, Card, Column } from "./types";

function isActionColumn(column: Column): boolean {
  return /action/i.test(column.title);
}

function formatCard(column: Column, card: Card): string[] {
  const votes =
    card.votes > 0 ? ` (${card.votes} vote${card.votes === 1 ? "" : "s"})` : "";
  const author = card.author ? ` — ${card.author}` : "";
  const prefix = isActionColumn(column) ? `- [${card.done ? "x" : " "}] ` : "- ";
  const lines = [`${prefix}${card.text}${votes}${author}`];
  if (card.labels.length > 0) {
    lines.push(
      `  - Labels: ${card.labels.map((id) => getLabel(id).name).join(", ")}`,
    );
  }
  if (card.assignee) {
    lines.push(`  - Assignee: ${card.assignee}`);
  }
  return lines;
}

export function boardToMarkdown(board: Board): string {
  const lines = [
    `# ${board.name}`,
    "",
    `_Exported ${new Date().toISOString().slice(0, 10)}_`,
    "",
  ];

  for (const column of board.columns) {
    lines.push(`## ${column.title}`, "");
    const cards = [...column.cards].sort((a, b) => b.votes - a.votes);
    if (cards.length === 0) {
      lines.push("_No cards_", "");
      continue;
    }
    for (const card of cards) {
      lines.push(...formatCard(column, card));
    }
    lines.push("");
  }

  const actions = board.columns
    .filter(isActionColumn)
    .flatMap((column) => column.cards);
  if (actions.length > 0) {
    lines.push("## Action Items checklist", "");
    for (const card of actions) {
      const assignee = card.assignee ? ` (@${card.assignee})` : "";
      lines.push(`- [${card.done ? "x" : " "}] ${card.text}${assignee}`);
    }
    lines.push("");
  }

  return lines.join("\n").trim() + "\n";
}

export function downloadTextFile(
  filename: string,
  contents: string,
  mime: string,
): void {
  const blob = new Blob([contents], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
