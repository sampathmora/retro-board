# Sprint Retro Board

A Trello-style sprint retrospective board built with Next.js, TypeScript, and Tailwind CSS. Boards persist in the browser, so you can run a retro without accounts or a backend.

## Features

- Multiple boards and templates: Classic Retro, Start / Stop / Continue, 4Ls, and Mad / Sad / Glad
- Sample Sprint 42 board on first visit, plus New Blank Board and Clear Sample Data
- Drag-and-drop cards and columns, with move buttons for keyboard and mobile
- Card details: author, labels, assignee, done checkbox, votes
- Facilitator tools: blur / brainstorm mode, countdown timer, search, and label filters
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

Board data lives in `localStorage` under `sprint-retro-board-v1`. Export JSON if you want to archive a retro or share it with someone else.
