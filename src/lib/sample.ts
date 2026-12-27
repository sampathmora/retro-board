import type { Board, Card, LabelId } from "./types";

function card(
  id: string,
  text: string,
  author: string,
  votes: number,
  labels: LabelId[],
  extras: Partial<Pick<Card, "assignee" | "done">> = {},
): Card {
  return {
    id,
    text,
    author,
    labels,
    votes,
    voted: false,
    assignee: extras.assignee ?? "",
    done: extras.done ?? false,
    createdAt: 1_742_000_000_000 - votes * 36_000,
  };
}

export function createSampleBoard(): Board {
  const now = 1_742_000_000_000;
  return {
    id: "board-sprint-42",
    name: "Sprint 42 Retro",
    templateId: "classic",
    isSample: true,
    createdAt: now,
    updatedAt: now,
    columns: [
      {
        id: "col-went-well",
        title: "Went Well",
        accent: "#10b981",
        sortByVotes: false,
        cards: [
          card(
            "card-retry-queue",
            "Shipped the billing retry queue without a rollback. Failed charges recovered overnight.",
            "Priya",
            4,
            ["tech-debt", "tooling"],
          ),
          card(
            "card-pairing",
            "Pairing on the checkout incident cut time-to-mitigate from 47 minutes to 18.",
            "Jordan",
            3,
            ["teamwork", "process"],
          ),
          card(
            "card-preview-envs",
            "Preview environments for every PR finally stuck. Design could click through before merge.",
            "Maya",
            2,
            ["tooling"],
          ),
          card(
            "card-oncall",
            "On-call handoff notes were actually useful this sprint. No dropped pages.",
            "Sam",
            1,
            ["process"],
          ),
        ],
      },
      {
        id: "col-to-improve",
        title: "To Improve",
        accent: "#f59e0b",
        sortByVotes: false,
        cards: [
          card(
            "card-review-sla",
            "PR reviews sat for two-plus days on the payments service. Authors context-switched twice.",
            "Alex",
            5,
            ["process", "blocker"],
          ),
          card(
            "card-flaky-e2e",
            "Checkout e2e is still flaky on CI. We retried the same job four times on Thursday.",
            "Priya",
            3,
            ["tooling", "tech-debt"],
          ),
          card(
            "card-scope",
            "Mid-sprint scope from support landed without a tradeoff conversation.",
            "Jordan",
            2,
            ["process"],
          ),
        ],
      },
      {
        id: "col-actions",
        title: "Action Items",
        accent: "#3b82f6",
        sortByVotes: false,
        cards: [
          card(
            "card-sla-dashboard",
            "Add a 24-hour review SLA dashboard and ping stale PRs in standup.",
            "Alex",
            4,
            ["process"],
            { assignee: "Maya" },
          ),
          card(
            "card-retry-docs",
            "Document the new billing retry semantics for support and on-call.",
            "Priya",
            2,
            ["tech-debt"],
            { assignee: "Priya", done: true },
          ),
          card(
            "card-quarantine",
            "Quarantine the flaky checkout spec and file a fix-it ticket with an owner.",
            "Sam",
            3,
            ["tooling"],
            { assignee: "Sam" },
          ),
        ],
      },
      {
        id: "col-kudos",
        title: "Kudos",
        accent: "#8b5cf6",
        sortByVotes: false,
        cards: [
          card(
            "card-kudos-sam",
            "Sam stayed late to unblock the mobile release when the signing cert expired.",
            "Maya",
            6,
            ["teamwork"],
          ),
          card(
            "card-kudos-jordan",
            "Jordan wrote the incident timeline while the rest of us were still in the weeds. Huge.",
            "Alex",
            3,
            ["teamwork", "process"],
          ),
        ],
      },
    ],
  };
}
