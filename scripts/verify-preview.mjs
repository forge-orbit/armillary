import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import measure from "../.agents/skills/armillary/scripts/measure.mjs";

const repoRoot = resolve(import.meta.dirname, "..");
const port = 4179;
const baseUrl = `http://127.0.0.1:${port}`;
const shotDir = process.env.ARMILLARY_SHOT_DIR ?? resolve(repoRoot, "test-results/preview-shots");
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);

mkdirSync(shotDir, { recursive: true });

function waitForServer(url, timeoutMs = 15_000) {
  const start = Date.now();
  return new Promise((res, rej) => {
    const attempt = async () => {
      try {
        const response = await fetch(url);
        if (response.ok) {
          res();
          return;
        }
      } catch {
        // Retry until ready.
      }
      if (Date.now() - start > timeoutMs) {
        rej(new Error(`Timed out waiting for preview server at ${url}`));
        return;
      }
      setTimeout(attempt, 200);
    };
    void attempt();
  });
}

function checkSamples(report, label, kind, checkHeight, failures) {
  if (report.samples.length === 0) {
    failures.push(`${label}: empty ${kind} sample`);
    return;
  }
  for (const sample of report.samples) {
    if (sample.outsideViewport) {
      failures.push(`${label}: ${kind} #${sample.index} outsideViewport`);
    }
    if (checkHeight && sample.heightMismatch) {
      failures.push(`${label}: ${kind} #${sample.index} height=${sample.height}px (expected 32px)`);
    }
  }
}

const server = spawn(
  resolve(repoRoot, "node_modules/.bin/vite"),
  ["preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
  {
    cwd: resolve(repoRoot, "apps/preview"),
    stdio: "pipe",
  },
);

let browser;
const failures = [];

try {
  await waitForServer(baseUrl);
  browser = await chromium.launch(executablePath ? { executablePath } : {});

  const matrix = [
    { width: 1440, height: 900, scheme: "light", hasTouch: false, shot: "t03-light-1440.png" },
    { width: 1440, height: 900, scheme: "dark", hasTouch: false, shot: "t03-dark-1440.png" },
    { width: 1440, height: 900, scheme: "light", hasTouch: true },
    { width: 820, height: 1024, scheme: "light", hasTouch: true },
    { width: 820, height: 1024, scheme: "dark", hasTouch: true },
    { width: 390, height: 844, scheme: "light", hasTouch: true },
    { width: 390, height: 844, scheme: "dark", hasTouch: false },
    { width: 390, height: 844, scheme: "dark", hasTouch: true, shot: "t03-dark-390.png" },
    { width: 320, height: 740, scheme: "light", hasTouch: true, shot: "t03-light-320.png" },
    { width: 320, height: 740, scheme: "dark", hasTouch: true },
  ];

  for (const entry of matrix) {
    const context = await browser.newContext({
      viewport: { width: entry.width, height: entry.height },
      colorScheme: entry.scheme,
      hasTouch: entry.hasTouch,
    });
    const page = await context.newPage();
    await page.addInitScript((scheme) => {
      localStorage.setItem("armillary.appearance", scheme);
    }, entry.scheme);

    const consoleErrors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "Armillary Preview" }).waitFor();
    await page.evaluate(() => document.fonts.ready);

    const expectedRem = entry.hasTouch ? undefined : 2;
    const actionReport = await page.evaluate(measure, {
      selector: "[data-preview-action]",
      expectedRem,
    });
    const controlReport = await page.evaluate(measure, {
      selector: ":has(> [data-preview-control])",
      expectedRem,
    });

    const label = `${entry.scheme} ${entry.width}x${entry.height} touch=${entry.hasTouch}`;
    console.log(
      `[${label}] overflow=${actionReport.documentOverflow} actions=${actionReport.samples.length} controls=${controlReport.samples.length} consoleErrors=${consoleErrors.length}`,
    );

    if (actionReport.documentOverflow > 1) {
      failures.push(`${label}: documentOverflow=${actionReport.documentOverflow}`);
    }
    checkSamples(actionReport, label, "action", !entry.hasTouch, failures);
    checkSamples(controlReport, label, "control", !entry.hasTouch, failures);
    if (consoleErrors.length > 0) {
      failures.push(`${label}: console errors: ${consoleErrors.join(" | ")}`);
    }

    if (entry.shot) {
      await page.screenshot({ path: resolve(shotDir, entry.shot), fullPage: true });
    }
    await context.close();
  }

  // Interactive check: switching Dark -> Light -> System updates dataset.theme and localStorage.
  const interactiveContext = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    colorScheme: "light",
  });
  const page = await interactiveContext.newPage();
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Armillary Preview" }).waitFor();

  await page.getByRole("button", { name: "Trigger toast" }).click();
  await page.getByRole("button", { name: "Dismiss note" }).waitFor({ timeout: 3000 });
  console.log("[interactive] toast with ToastActionButton passed");

  // Single-key `?` shortcut opens KeyboardShortcutsDialog outside inputs, and closes on Escape.
  await page.keyboard.press("?");
  await page.getByRole("dialog", { name: /Keyboard shortcuts/i }).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: /Keyboard shortcuts/i }).waitFor({ state: "hidden" });

  // `?` inside an editable input must NOT open KeyboardShortcutsDialog.
  const themeInput = page.getByLabel("Theme slug");
  await themeInput.click();
  await page.keyboard.press("?");
  const shortcutVisibleInInput = await page
    .getByRole("dialog", { name: /Keyboard shortcuts/i })
    .isVisible();
  if (shortcutVisibleInInput) {
    failures.push("KeyboardShortcutsDialog opened while typing '?' inside an editable input");
  }
  await themeInput.blur();

  // Clean dialog closes immediately on Escape.
  await page.getByRole("button", { name: "Open clean dialog" }).click();
  await page.getByRole("dialog", { name: /Read-only preview dialog/i }).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await page
    .getByRole("dialog", { name: /Read-only preview dialog/i })
    .waitFor({ state: "hidden" });

  // Dirty dialog shows inline discard bar on first Escape, keeps editing on second Escape,
  // and closes when confirming Discard changes.
  await page.getByRole("button", { name: "Open dirty dialog" }).click();
  const dirtyDialog = page.getByRole("dialog", { name: /Edit component metadata/i });
  await dirtyDialog.waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await page.getByText(/Discard unsaved changes/i).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await page.getByText(/Discard unsaved changes/i).waitFor({ state: "hidden" });
  if (!(await dirtyDialog.isVisible())) {
    failures.push("Dirty OverlayDialog closed on second Escape instead of returning to editing");
  }
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Discard changes/i }).click();
  await dirtyDialog.waitFor({ state: "hidden" });

  // Drawer opens and closes cleanly on Escape.
  await page.getByRole("button", { name: "Open drawer" }).click();
  const drawer = page.getByRole("dialog", { name: /Component Inspector/i });
  await drawer.waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "hidden" });
  console.log("[interactive] overlays, dirty discard guard, and keyboard shortcuts passed");

  // Single-key `?` shortcut opens KeyboardShortcutsDialog outside inputs, and closes on Escape.
  await page.keyboard.press("?");
  await page.getByRole("dialog", { name: /Keyboard shortcuts/i }).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: /Keyboard shortcuts/i }).waitFor({ state: "hidden" });

  // `?` inside an editable input must NOT open KeyboardShortcutsDialog.
  const themeInput = page.getByLabel("Theme slug");
  await themeInput.click();
  await page.keyboard.press("?");
  const shortcutVisibleInInput = await page
    .getByRole("dialog", { name: /Keyboard shortcuts/i })
    .isVisible();
  if (shortcutVisibleInInput) {
    failures.push("KeyboardShortcutsDialog opened while typing '?' inside an editable input");
  }
  await themeInput.blur();

  // Clean dialog closes immediately on Escape.
  await page.getByRole("button", { name: "Open clean dialog" }).click();
  await page.getByRole("dialog", { name: /Read-only preview dialog/i }).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: /Read-only preview dialog/i }).waitFor({ state: "hidden" });

  // Dirty dialog shows inline discard bar on first Escape, keeps editing on second Escape,
  // and closes when confirming Discard changes.
  await page.getByRole("button", { name: "Open dirty dialog" }).click();
  const dirtyDialog = page.getByRole("dialog", { name: /Edit component metadata/i });
  await dirtyDialog.waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await page.getByText(/Discard unsaved changes/i).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await page.getByText(/Discard unsaved changes/i).waitFor({ state: "hidden" });
  if (!(await dirtyDialog.isVisible())) {
    failures.push("Dirty OverlayDialog closed on second Escape instead of returning to editing");
  }
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Discard changes/i }).click();
  await dirtyDialog.waitFor({ state: "hidden" });

  // Drawer opens and closes cleanly on Escape.
  await page.getByRole("button", { name: "Open drawer" }).click();
  const drawer = page.getByRole("dialog", { name: /Component Inspector/i });
  await drawer.waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "hidden" });
  console.log("[interactive] overlays, dirty discard guard, and keyboard shortcuts passed");

  for (const [radioName, expectedAttr, expectedStored] of [
    ["Dark", "dark", "dark"],
    ["Light", "light", "light"],
    ["System", undefined, null],
  ]) {
    await page.getByRole("radio", { name: radioName }).click();
    const state = await page.evaluate(() => ({
      attr: document.documentElement.dataset.theme,
      stored: localStorage.getItem("armillary.appearance"),
    }));
    if (state.attr !== expectedAttr || state.stored !== expectedStored) {
      failures.push(`appearance toggle ${radioName} failed: ${JSON.stringify(state)}`);
    }
  }

  console.log("[interactive] appearance toggle (Dark -> Light -> System) passed");
  await interactiveContext.close();
} finally {
  if (browser) await browser.close();
  server.kill("SIGTERM");
}

if (failures.length > 0) {
  console.error("Browser verification failures:");
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`Screenshots saved to ${shotDir}`);
