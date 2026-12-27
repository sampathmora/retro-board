# Sprint Retro Board

A Trello-style sprint retrospective board built with Next.js, TypeScript, and Tailwind CSS. Boards persist in the browser, so you can run a retro without accounts or a backend.

## Features

- Multiple boards and templates: Classic Retro, Start / Stop / Continue, 4Ls, and Mad / Sad / Glad
- Sample Sprint 42 board on first visit, plus New Classic board and Clear Sample Data
- Drag-and-drop cards and columns, including keyboard drag-and-drop
- Card details: author, labels, assignee, votes, and a Done checkbox on action items
- Facilitator tools: blur mode that hides other authors’ notes, countdown timer, search, label filters, and a vote budget
- Markdown summary and JSON backup export / import
- Light and dark themes

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

```bash
npm run lint
npm run build
npm start
```

## Persistence

Board data lives in `localStorage` under `sprint-retro-board-v1`. Nothing is uploaded to a server. Export JSON if you want to archive a retro or share it with someone else.
