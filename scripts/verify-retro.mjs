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

  await page.getByTestId("blur-toggle").click();
  await page.getByTestId("reveal-all").waitFor();
  const blurred = await page.locator(".card-blurred").count();
  if (blurred < 1) {
    throw new Error("Blur mode did not blur other authors' cards");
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

  const movedCard = page.getByTestId("card-card-preview-envs");
  await dragCardToColumn(page, "card-card-preview-envs", "column-to-improve");
  const inImprove = page
    .getByTestId("column-to-improve")
    .getByText("Preview environments for every PR finally stuck.");
  if ((await inImprove.count()) === 0) {
    await page.getByTestId("move-right-card-preview-envs").click();
  }
  await page
    .getByTestId("column-to-improve")
    .getByText("Preview environments for every PR finally stuck.")
    .waitFor();
  if ((await movedCard.count()) === 0) {
    throw new Error("Moved card disappeared");
  }

  if (await page.getByTestId("timer-start").isVisible()) {
    await page.getByTestId("timer-toggle").click();
  }
  await page.getByTestId("board-switcher").click();
  await page.getByTestId("new-board").waitFor();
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

  await page.getByTestId("board-switcher").click();
  await page.getByTestId("board-option-board-sprint-42").waitFor();
  await page.getByTestId("board-option-board-sprint-42").click();
  await waitForBoard(page);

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
  await page.screenshot({
    path: path.join(ARTIFACTS, "retro_board_mobile.png"),
    fullPage: false,
  });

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

  await page.getByTestId("move-right-card-oncall").click();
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
