import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const ARTIFACTS = "/opt/cursor/artifacts";
const DOWNLOADS = "/tmp/retro-downloads";

fs.mkdirSync(ARTIFACTS, { recursive: true });
fs.mkdirSync(DOWNLOADS, { recursive: true });

function attachConsole(page, bucket) {
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(`console: ${msg.text()}`);
  });
  page.on("pageerror", (error) => {
    bucket.push(`pageerror: ${error.message}`);
  });
}

async function waitForBoard(page) {
  await page.getByTestId("board-title").waitFor({ timeout: 15000 });
  await page.getByTestId("column-went-well").waitFor({ timeout: 15000 });
}

async function dragCardToColumn(page, cardTestId, columnTestId) {
  const card = page.getByTestId(cardTestId);
  const column = page.getByTestId(columnTestId);
  const cardBox = await card.boundingBox();
  const columnBox = await column.boundingBox();
  if (!cardBox || !columnBox) {
    throw new Error(`Missing bounding box for ${cardTestId} or ${columnTestId}`);
  }
  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 16);
  await page.mouse.down();
  await page.mouse.move(
    columnBox.x + columnBox.width / 2,
    columnBox.y + 90,
    { steps: 18 },
  );
  await page.mouse.up();
}

async function runDesktop(browser) {
  const errors = [];
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  attachConsole(page, errors);

  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await waitForBoard(page);

  const title = await page.getByTestId("board-title").innerText();
  if (!title.includes("Sprint 42 Retro")) {
    throw new Error(`Expected sample board, got ${title}`);
  }

  const heading = await page.locator("h1").innerText();
  if (!heading.includes("Sprint 42 Retro")) {
    throw new Error(`Expected h1 board title, got ${heading}`);
  }
  if ((await page.getByTestId("board-title").innerText()) !== heading) {
    throw new Error("Board title test id should match the h1");
  }

  const voteBudget = await page.getByTestId("vote-budget").innerText();
  if (!voteBudget.includes("5 of 5 votes left")) {
    throw new Error(`Expected vote budget, got ${voteBudget}`);
  }

  const addColumn = page.getByTestId("add-column");
  await addColumn.scrollIntoViewIfNeeded();
  const addColumnBox = await addColumn.boundingBox();
  if (!addColumnBox || addColumnBox.x + addColumnBox.width > 1440) {
    throw new Error("Add column is not reachable at 1440px");
  }

  await page.getByTestId("add-card-went-well").click();
  await page.getByTestId("add-card-input-went-well").fill(
    "Playwright added this went-well card",
  );
  await page.getByTestId("add-card-input-went-well").press("Enter");
  await page.getByText("Playwright added this went-well card").waitFor();

  const voteButton = page.getByTestId("vote-card-retry-queue");
  const beforeVotes = Number(
    await page.getByTestId("vote-count-card-retry-queue").innerText(),
  );
  await voteButton.click();
  const afterVotes = Number(
    await page.getByTestId("vote-count-card-retry-queue").innerText(),
  );
  if (afterVotes !== beforeVotes + 1) {
    throw new Error(`Vote count did not increment: ${beforeVotes} -> ${afterVotes}`);
  }
  const afterVoteBudget = await page.getByTestId("vote-budget").innerText();
  if (!afterVoteBudget.includes("4 of 5 votes left")) {
    throw new Error(`Vote budget did not decrease: ${afterVoteBudget}`);
  }

  await page.getByTestId("blur-toggle").click();
  await page.getByTestId("reveal-all").waitFor();
  const blurred = await page.locator(".card-blurred").count();
  if (blurred < 1) {
    throw new Error("Blur mode did not hide other authors' cards");
  }
  if ((await page.getByText("Shipped the billing retry queue").count()) > 0) {
    throw new Error("Blur mode left another author's note in the DOM");
  }
  if ((await page.getByText("Playwright added this went-well card").count()) === 0) {
    throw new Error("Blur mode hid the current author's card");
  }
  await page.getByTestId("reveal-all").click();
  await page.getByTestId("reveal-all").waitFor({ state: "hidden" });

  await page.getByTestId("timer-toggle").click();
  await page.getByTestId("timer-preset-5").click();
  const beforeTimer = await page.getByTestId("timer-display").innerText();
  await page.getByTestId("timer-start").click();
  await page.waitForTimeout(1200);
  const afterTimer = await page.getByTestId("timer-display").innerText();
  if (beforeTimer === afterTimer) {
    throw new Error(`Timer did not start: still ${afterTimer}`);
  }

  await page.reload({ waitUntil: "networkidle" });
  await waitForBoard(page);
  const persistedTimer = await page.getByTestId("timer-display").innerText();
  if (persistedTimer === "5:00") {
    throw new Error("Timer reset after reload");
  }
  if ((await page.getByText("Playwright added this went-well card").count()) === 0) {
    throw new Error("Board changes did not persist across reload");
  }
  await page.getByTestId("board-switcher").click();
  if ((await page.getByText("Sprint 42 Retro · sample").count()) === 0) {
    throw new Error("Sample flag disappeared after editing the board");
  }
  await page.keyboard.press("Escape");

  if ((await page.locator("[data-testid^='move-']").count()) > 0) {
    throw new Error("Move arrow buttons should be removed from cards and columns");
  }
  if ((await page.getByText("Move left").count()) > 0 || (await page.getByText("Move right").count()) > 0) {
    throw new Error("Column move arrows should be removed");
  }

  const movedCard = page.getByTestId("card-card-preview-envs");
  await dragCardToColumn(page, "card-card-preview-envs", "column-to-improve");
  await page
    .getByTestId("column-to-improve")
    .getByText("Preview environments for every PR finally stuck.")
    .waitFor();
  if ((await movedCard.count()) === 0) {
    throw new Error("Moved card disappeared");
  }

  const keyboardHandle = page.getByRole("button", {
    name: /Drag or use keyboard to reorder card: On-call handoff notes/,
  });
  await keyboardHandle.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await page
    .getByTestId("column-to-improve")
    .getByText("On-call handoff notes were actually useful this sprint.")
    .waitFor();

  if (await page.getByTestId("timer-start").isVisible()) {
    await page.getByTestId("timer-toggle").click();
  }
  await page.getByTestId("board-switcher").click();
  await page.getByTestId("new-board").waitFor();
  await page.getByTestId("new-board").click();
  const dialog = page.getByTestId("new-board-dialog");
  await dialog.waitFor();
  const nameField = page.getByTestId("new-board-name");
  await nameField.waitFor();
  const dialogBox = await dialog.boundingBox();
  const nameBox = await nameField.boundingBox();
  if (!dialogBox || dialogBox.y < 0 || dialogBox.y > 200) {
    throw new Error("New board dialog is not fully on screen");
  }
  if (!nameBox || nameBox.y < 0) {
    throw new Error("Board name field is not visible");
  }
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });

  await page.getByTestId("board-switcher").click();
  await page.getByTestId("new-board").click();
  await page.getByTestId("new-board-name").fill("Sprint 43 Start Stop");
  await page.getByTestId("template-start-stop-continue").click();
  await page.getByTestId("create-board-submit").click();
  await page.getByTestId("column-start-doing").waitFor();
  await page.getByTestId("column-stop-doing").waitFor();
  const newTitle = await page.getByTestId("board-title").innerText();
  if (!newTitle.includes("Sprint 43 Start Stop")) {
    throw new Error(`Template board was not created, title=${newTitle}`);
  }
  if ((await page.getByTestId("empty-board").count()) === 0) {
    throw new Error("Empty board did not show a next step");
  }

  await page.getByTestId("board-switcher").click();
  await page.getByTestId("board-option-board-sprint-42").waitFor();
  await page.getByTestId("board-option-board-sprint-42").click();
  await waitForBoard(page);

  await page.getByTestId("search-input").fill("zzzz-no-match");
  await page.getByTestId("search-miss").waitFor();
  await page.getByTestId("clear-search").click();
  await page.getByTestId("search-miss").waitFor({ state: "hidden" });

  await page.getByText("Shipped the billing retry queue without a rollback.").click();
  await page.getByTestId("card-modal").waitFor();
  await page.getByTestId("delete-card").click();
  await page.getByTestId("confirm-delete-card").waitFor();
  await page.getByTestId("confirm-accept").click();
  await page.getByTestId("toast-undo").waitFor();
  await page.getByTestId("toast-undo").click();
  await page.getByText("Shipped the billing retry queue without a rollback.").waitFor();

  const downloadPromise = page.waitForEvent("download");
  await page.getByTestId("export-menu").click();
  await page.getByTestId("download-markdown").click();
  const download = await downloadPromise;
  const downloadPath = path.join(DOWNLOADS, await download.suggestedFilename());
  await download.saveAs(downloadPath);
  const markdown = fs.readFileSync(downloadPath, "utf8");
  if (!markdown.includes("# Sprint 42 Retro") || !markdown.includes("## Action Items")) {
    throw new Error(`Markdown export missing expected sections:\n${markdown}`);
  }
  if (!markdown.includes("vote")) {
    throw new Error("Markdown export missing vote counts");
  }

  if (await page.getByTestId("timer-start").isVisible()) {
    await page.getByTestId("timer-toggle").click();
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: path.join(ARTIFACTS, "retro_board_desktop.png"),
    fullPage: false,
  });

  await context.close();
  return errors;
}

async function runMobile(browser) {
  const errors = [];
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
  });
  const page = await context.newPage();
  attachConsole(page, errors);

  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await waitForBoard(page);

  if ((await page.getByTestId("author-input").count()) === 0) {
    throw new Error("Writing as is missing on mobile");
  }
  if ((await page.getByTestId("column-switcher").count()) === 0) {
    throw new Error("Column switcher is missing on mobile");
  }
  const blurLabel = await page.getByTestId("blur-toggle").innerText();
  if (!blurLabel.toLowerCase().includes("blur")) {
    throw new Error(`Blur control is unlabeled on mobile: ${blurLabel}`);
  }

  await page.screenshot({
    path: path.join(ARTIFACTS, "retro_board_mobile.png"),
    fullPage: false,
  });

  await page.getByTestId("column-tab-kudos").click();
  await page.getByTestId("column-kudos").waitFor();
  await page.getByTestId("add-card-kudos").click();
  await page.getByTestId("add-card-input-kudos").fill("Mobile kudos card");
  await page.getByTestId("add-card-submit-kudos").click();
  await page.getByText("Mobile kudos card").waitFor();

  await page.getByTestId("vote-card-kudos-sam").click();
  await page.getByTestId("blur-toggle").click();
  await page.getByTestId("reveal-all").click();

  await page.getByTestId("timer-toggle").click();
  await page.getByTestId("timer-start").click();
  await page.waitForTimeout(1100);
  if (await page.getByTestId("timer-start").isVisible()) {
    await page.getByTestId("timer-toggle").click();
  }
  await page.evaluate(() => window.scrollTo(0, 0));

  await page.getByTestId("column-tab-went-well").click();
  await page
    .getByTestId("card-card-oncall")
    .getByText("On-call handoff notes were actually useful this sprint.")
    .click();
  await page.getByTestId("card-modal").waitFor();
  await page.getByTestId("card-column-select").selectOption({ label: "To Improve" });
  await page.getByTestId("save-card").click();
  await page.getByTestId("column-tab-to-improve").click();
  await page
    .getByTestId("column-to-improve")
    .getByText("On-call handoff notes were actually useful this sprint.")
    .waitFor();

  await context.close();
  return errors;
}

const browser = await chromium.launch({ headless: true });
try {
  const desktopErrors = await runDesktop(browser);
  const mobileErrors = await runMobile(browser);
  const errors = [...desktopErrors, ...mobileErrors];
  if (errors.length > 0) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  console.log("Playwright verification passed with zero console errors.");
} catch (error) {
  console.error(error);
  process.exit(1);
} finally {
  await browser.close();
}
