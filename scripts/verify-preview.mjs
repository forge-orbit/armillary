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
    { width: 1440, height: 900, scheme: "light", hasTouch: false, shot: "t07-light-1440.png" },
    { width: 1440, height: 900, scheme: "dark", hasTouch: false, shot: "t07-dark-1440.png" },
    { width: 1440, height: 900, scheme: "light", hasTouch: true },
    { width: 820, height: 1024, scheme: "light", hasTouch: true },
    { width: 820, height: 1024, scheme: "dark", hasTouch: true },
    { width: 390, height: 844, scheme: "light", hasTouch: true },
    { width: 390, height: 844, scheme: "dark", hasTouch: false },
    {
      width: 390,
      height: 844,
      scheme: "dark",
      hasTouch: true,
      shot: "t07-dark-390.png",
      sectionShot: "t07-section-dark-390.png",
    },
    {
      width: 320,
      height: 740,
      scheme: "light",
      hasTouch: true,
      shot: "t07-light-320.png",
      sectionShot: "t07-section-light-320.png",
    },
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
    await page.locator("[data-mermaid] svg").waitFor({ state: "visible", timeout: 10_000 });
    await page.evaluate(() => document.fonts.ready);

    // Ensure all 13 distinct bundled agent logo keys loaded cleanly and fallbacks rendered.
    const logoCheck = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll("[data-agent-logo-img]")];
      const keys = new Set(
        imgs.map((img) => img.getAttribute("data-agent-logo-key")).filter(Boolean),
      );
      const broken = imgs
        .filter(
          (img) => !(img instanceof HTMLImageElement) || !img.complete || img.naturalWidth === 0,
        )
        .map((img) => img.getAttribute("data-agent-logo-key"));
      const fallbackCount = document.querySelectorAll('[data-agent-logo-state="fallback"]').length;
      return { total: imgs.length, distinctKeys: keys.size, broken, fallbackCount };
    });
    if (
      logoCheck.distinctKeys !== 13 ||
      logoCheck.broken.length > 0 ||
      logoCheck.fallbackCount === 0
    ) {
      failures.push(
        `${entry.scheme} ${entry.width}x${entry.height}: agent logos distinct=${logoCheck.distinctKeys} total=${logoCheck.total} fallbacks=${logoCheck.fallbackCount} broken=${JSON.stringify(logoCheck.broken)}`,
      );
    }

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
    if (entry.sectionShot) {
      await page
        .locator("[data-sessions-inbox-shell-showcase]")
        .screenshot({ path: resolve(shotDir, entry.sectionShot) });
    }
    if (entry.width === 320 && entry.scheme === "light") {
      await page
        .getByRole("table", { name: "Invitation history" })
        .screenshot({ path: resolve(shotDir, "t07-invitations-light-320.png") });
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

  // Clean dialog closes immediately on Escape and restores focus; `?` inside an open overlay is ignored.
  const cleanDialogTrigger = page.getByRole("button", { name: "Open clean dialog" });
  await cleanDialogTrigger.click();
  const cleanDialog = page.getByRole("dialog", { name: /Read-only preview dialog/i });
  await cleanDialog.waitFor({ timeout: 3000 });
  await page.keyboard.press("?");
  if (await page.getByRole("dialog", { name: /Keyboard shortcuts/i }).isVisible()) {
    failures.push("KeyboardShortcutsDialog opened while another overlay was open");
  }
  await page.keyboard.press("Escape");
  await cleanDialog.waitFor({ state: "hidden" });
  const focusAfterCleanDialog = await page.evaluate(() =>
    document.activeElement?.textContent?.trim(),
  );
  if (focusAfterCleanDialog !== "Open clean dialog") {
    failures.push(
      `Expected focus to return to 'Open clean dialog', got '${focusAfterCleanDialog}'`,
    );
  }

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

  // Drawer opens, closes cleanly on Escape, and restores focus to its trigger.
  const drawerTrigger = page.getByRole("button", { name: "Open drawer" });
  await drawerTrigger.click();
  const drawer = page.getByRole("dialog", { name: /Component Inspector/i });
  await drawer.waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "hidden" });
  const focusAfterDrawer = await page.evaluate(() => document.activeElement?.textContent?.trim());
  if (focusAfterDrawer !== "Open drawer") {
    failures.push(`Expected focus to return to 'Open drawer', got '${focusAfterDrawer}'`);
  }
  console.log(
    "[interactive] overlays, dirty discard guard, focus return, and keyboard shortcuts passed",
  );

  // Ticket 06: SendBackDialog empty confirm disabled, dirty discard guard, and submit.
  await page.getByRole("button", { name: "Open send-back dialog" }).click();
  const sendBackDialog = page.getByRole("dialog", { name: /Send ARM-9 back for changes/i });
  await sendBackDialog.waitFor({ timeout: 3000 });
  const sendBackText = (await sendBackDialog.textContent()) ?? "";
  if (!/moves back to Todo/i.test(sendBackText) || /in progress/i.test(sendBackText)) {
    failures.push(
      `SendBackDialog copy must mention moving back to Todo (never In Progress): ${sendBackText}`,
    );
  }
  const sendBackSubmit = sendBackDialog.getByRole("button", { name: "Send back" });
  if (!(await sendBackSubmit.isDisabled())) {
    failures.push("SendBackDialog submit button should be disabled when feedback is empty");
  }
  await sendBackDialog.getByLabel(/Feedback/i).fill("Dark mode logo plate looks crisp.");
  await page.keyboard.press("Escape");
  await page.getByText(/Discard send-back feedback\?/i).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await page.getByText(/Discard send-back feedback\?/i).waitFor({ state: "hidden" });
  await sendBackSubmit.click();
  await sendBackDialog.waitFor({ state: "hidden" });
  await page
    .getByText(/Last feedback: Dark mode logo plate looks crisp\./i)
    .waitFor({ timeout: 3000 });
  console.log("[interactive] SendBackDialog dirty guard & submit passed");

  // Ticket 06: KnowledgeTagsInput validation, add, and remove.
  const tagsSection = page.locator("[data-knowledge-tags-input]").first();
  const tagsInput = tagsSection.locator("#preview-knowledge-tags");
  await tagsInput.fill("Bad_Tag");
  await tagsSection.getByRole("button", { name: "Add tag" }).click();
  await tagsSection.getByText(/Use a lowercase slug tag/i).waitFor({ timeout: 3000 });
  await tagsInput.fill("runbooks");
  await tagsSection.getByRole("button", { name: "Add tag" }).click();
  const newTagPill = tagsSection.locator('[data-knowledge-tag-pill="runbooks"]');
  await newTagPill.waitFor({ timeout: 3000 });
  await newTagPill.getByRole("button").click();
  await newTagPill.waitFor({ state: "hidden" });
  console.log("[interactive] KnowledgeTagsInput add/validate/remove passed");

  // Ticket 06: IssueFilterBar scope change filters rows and reset restores them.
  const domainIssueList = page.getByRole("list", { name: "Sample domain issues" });
  await page.locator('[data-issue-scope="review"]').click();
  const filteredRows = await domainIssueList.getByRole("listitem").count();
  const filteredText = (await domainIssueList.textContent()) ?? "";
  if (filteredRows !== 1 || !filteredText.includes("ARM-9")) {
    failures.push(
      `Expected IssueFilterBar 'review' to show only ARM-9, got ${filteredRows} rows: ${filteredText}`,
    );
  }
  await page.getByRole("button", { name: "Reset" }).click();
  const restoredRows = await domainIssueList.getByRole("listitem").count();
  const allPressed = await page.locator('[data-issue-scope="all"]').getAttribute("aria-pressed");
  if (allPressed !== "true" || restoredRows !== 3) {
    failures.push(
      `Expected IssueFilterBar reset to restore 3 rows and all aria-pressed=true, got rows=${restoredRows} aria-pressed='${allPressed}'`,
    );
  }
  console.log("[interactive] IssueFilterBar scope change & reset passed");

  // Ticket 07: WorkspaceSwitcher, ProjectNav, SearchPalette (keyboard + IME + error/retry), QuestionCard, SessionInspector.
  const switcherTrigger = page.locator("[data-workspace-switcher-trigger]");
  await switcherTrigger.click();
  await page.getByRole("menuitem", { name: /Personal/i }).click();
  const switchedLabel = (await switcherTrigger.textContent()) ?? "";
  if (!switchedLabel.includes("Personal")) {
    failures.push(`WorkspaceSwitcher did not switch to Personal: '${switchedLabel}'`);
  }
  console.log("[interactive] WorkspaceSwitcher switch passed");

  const docNav = page.locator('[data-project-nav="proj-docs"]');
  await docNav.locator("[data-project-nav-trigger]").click();
  await docNav.getByRole("link", { name: "Board" }).waitFor({ timeout: 3000 });
  console.log("[interactive] ProjectNav expand passed");

  await page.locator("[data-sidebar-search]").click();
  const paletteDialog = page.getByRole("dialog", { name: /^Search$/i });
  await paletteDialog.waitFor({ timeout: 3000 });
  const searchInput = paletteDialog.locator("#command-palette-search");
  await searchInput.press("ArrowDown");
  const firstActive = await paletteDialog
    .locator('[data-search-active="true"]')
    .getAttribute("data-search-result-id");
  await searchInput.press("ArrowDown");
  const secondActive = await paletteDialog
    .locator('[data-search-active="true"]')
    .getAttribute("data-search-result-id");
  await searchInput.press("ArrowUp");
  const backToFirst = await paletteDialog
    .locator('[data-search-active="true"]')
    .getAttribute("data-search-result-id");
  if (
    !firstActive ||
    !secondActive ||
    firstActive === secondActive ||
    backToFirst !== firstActive
  ) {
    failures.push(
      `SearchPalette ArrowDown/ArrowUp did not cycle active item: first=${firstActive} second=${secondActive} back=${backToFirst}`,
    );
  }
  await searchInput.fill("ARM-14");
  await paletteDialog.getByText(/Verify SearchPalette IME guard/i).waitFor({ timeout: 3000 });
  // IME composition guard: Enter with isComposing must not close the dialog.
  await searchInput.evaluate((el) => {
    const evt = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(evt, "isComposing", { value: true });
    el.dispatchEvent(evt);
  });
  if (!(await paletteDialog.isVisible())) {
    failures.push("SearchPalette closed during IME composition Enter");
  }
  // Non-composing Enter selects the active item and closes the dialog.
  await searchInput.press("Enter");
  await paletteDialog.waitFor({ state: "hidden" });

  // mod+k opens and toggles closed.
  await page.keyboard.press("Control+k");
  await paletteDialog.waitFor({ timeout: 3000 });
  await searchInput.fill("no-match-xyz-999");
  await paletteDialog.getByRole("heading", { name: /No results for/i }).waitFor({ timeout: 3000 });
  await page.keyboard.press("Control+k");
  await paletteDialog.waitFor({ state: "hidden" });

  // Loading state inside SearchPalette.
  await page.getByLabel("Simulate search loading").click();
  await page.keyboard.press("Control+k");
  await paletteDialog.waitFor({ timeout: 3000 });
  await searchInput.fill("ARM");
  await paletteDialog.locator('[aria-label="Searching workspace"]').waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await paletteDialog.waitFor({ state: "hidden" });
  await page.getByLabel("Simulate search loading").click();

  // Retryable error state inside SearchPalette.
  await page.getByLabel("Simulate search error (Retry banner)").click();
  await page.keyboard.press("Control+k");
  await paletteDialog.waitFor({ timeout: 3000 });
  await searchInput.fill("ARM");
  await paletteDialog.getByText(/Could not search workspace/i).waitFor({ timeout: 3000 });
  await paletteDialog.getByRole("button", { name: "Retry" }).click();
  await paletteDialog.getByText(/Extract Orrery theme/i).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await paletteDialog.waitFor({ state: "hidden" });
  console.log(
    "[interactive] SearchPalette keyboard, IME, loading, empty, and retryable error passed",
  );

  // Answer the focused pending QuestionCard via Plan B.
  const openQuestionCard = page.locator('[data-question-id="q-open"]');
  await openQuestionCard.getByRole("button", { name: "Go with Plan B" }).click();
  await page
    .locator('[data-question-id="q-open"][data-inbox-card="resolved"]')
    .waitFor({ timeout: 3000 });
  console.log("[interactive] QuestionCard Plan B resolution passed");

  // Toggle inline SessionInspector (assert aria-expanded) and open compact drawer.
  const hideInspectorBtn = page.getByRole("button", { name: "Hide session inspector" });
  await hideInspectorBtn.click();
  const showInspectorBtn = page.getByRole("button", { name: "Show session inspector" });
  if ((await showInspectorBtn.getAttribute("aria-expanded")) !== "false") {
    failures.push("SessionInspector aria-expanded should be 'false' after hiding");
  }
  await showInspectorBtn.click();
  if (
    (await page
      .getByRole("button", { name: "Hide session inspector" })
      .getAttribute("aria-expanded")) !== "true"
  ) {
    failures.push("SessionInspector aria-expanded should be 'true' after showing");
  }
  await page.getByRole("button", { name: "Open inspector drawer" }).click();
  const inspectorDrawer = page.getByRole("dialog", { name: /Session Inspector Drawer/i });
  await inspectorDrawer.waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  await inspectorDrawer.waitFor({ state: "hidden" });
  console.log("[interactive] SessionInspector toggle & drawer passed");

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
