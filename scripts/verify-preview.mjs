import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import measure from "../.agents/skills/armillary/scripts/measure.mjs";

const repoRoot = resolve(import.meta.dirname, "..");
const port = 4179;
const baseUrl = `http://127.0.0.1:${port}`;
const shotDir =
  "/home/afnan06/.gemini/antigravity/brain/31b1745f-672b-4186-9b73-53676efc1d4a/scratch/preview-shots";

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
  browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });

  const matrix = [
    { width: 1440, height: 900, scheme: "light", hasTouch: false, shot: "t01-light-1440.png" },
    { width: 1440, height: 900, scheme: "dark", hasTouch: false, shot: "t01-dark-1440.png" },
    { width: 820, height: 1024, scheme: "light", hasTouch: true },
    { width: 390, height: 844, scheme: "dark", hasTouch: true, shot: "t01-dark-390.png" },
    { width: 320, height: 740, scheme: "light", hasTouch: true, shot: "t01-light-320.png" },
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
    await page.getByRole("heading", { name: "Armillary Theme Preview" }).waitFor();
    await page.waitForTimeout(200);

    const actionReport = await page.evaluate(measure, {
      selector: "[data-preview-action]",
      expectedRem: entry.hasTouch ? undefined : 2,
    });
    const controlReport = await page.evaluate(measure, {
      selector: ":has(> [data-preview-control])",
      expectedRem: entry.hasTouch ? undefined : 2,
    });

    const label = `${entry.scheme} ${entry.width}x${entry.height} touch=${entry.hasTouch}`;
    console.log(
      `[${label}] overflow=${actionReport.documentOverflow} actions=${actionReport.samples.length} controls=${controlReport.samples.length} consoleErrors=${consoleErrors.length}`,
    );

    if (actionReport.samples.length === 0) {
      failures.push(`${label}: empty [data-preview-action] sample`);
    }
    if (controlReport.samples.length === 0) {
      failures.push(`${label}: empty [data-preview-control] sample`);
    }
    if (actionReport.documentOverflow > 1) {
      failures.push(`${label}: documentOverflow=${actionReport.documentOverflow}`);
    }
    for (const sample of actionReport.samples) {
      if (sample.outsideViewport) {
        failures.push(`${label}: action #${sample.index} outsideViewport`);
      }
      if (!entry.hasTouch && sample.heightMismatch) {
        failures.push(
          `${label}: action #${sample.index} height=${sample.height}px (expected 32px)`,
        );
      }
    }
    for (const sample of controlReport.samples) {
      if (sample.outsideViewport) {
        failures.push(`${label}: control #${sample.index} outsideViewport`);
      }
      if (!entry.hasTouch && sample.heightMismatch) {
        failures.push(
          `${label}: control #${sample.index} height=${sample.height}px (expected 32px)`,
        );
      }
    }
    if (consoleErrors.length > 0) {
      failures.push(`${label}: console errors: ${consoleErrors.join(" | ")}`);
    }

    if (entry.shot) {
      await page.screenshot({ path: resolve(shotDir, entry.shot), fullPage: true });
    }
    await context.close();
  }

  // Interactive check: switching appearance updates dataset.theme and localStorage.
  const interactiveContext = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    colorScheme: "light",
  });
  const page = await interactiveContext.newPage();
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Armillary Theme Preview" }).waitFor();

  await page.getByRole("radio", { name: "Dark" }).click();
  const darkState = await page.evaluate(() => ({
    attr: document.documentElement.dataset.theme,
    stored: localStorage.getItem("armillary.appearance"),
  }));
  if (darkState.attr !== "dark" || darkState.stored !== "dark") {
    failures.push(`appearance toggle dark failed: ${JSON.stringify(darkState)}`);
  }

  await page.getByRole("radio", { name: "Light" }).click();
  const lightState = await page.evaluate(() => ({
    attr: document.documentElement.dataset.theme,
    stored: localStorage.getItem("armillary.appearance"),
  }));
  if (lightState.attr !== "light" || lightState.stored !== "light") {
    failures.push(`appearance toggle light failed: ${JSON.stringify(lightState)}`);
  }

  console.log("[interactive] appearance toggle passed");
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
