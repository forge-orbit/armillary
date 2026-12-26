import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { armillaryTheme } from "./theme/armillaryTheme.ts";

const pkgRoot = fileURLToPath(new URL("..", import.meta.url));

function definedCustomProperties(css: string): Set<string> {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const defs = new Set<string>();
  for (const match of withoutComments.matchAll(/(--[a-z0-9-]+)\s*:/g)) {
    const name = match[1];
    if (name) defs.add(name);
  }
  return defs;
}

function ruleSelectors(css: string): string[] {
  const selectors: string[] = [];
  let pending = "";
  for (const char of css) {
    if (char === "{") {
      const selector = pending.trim();
      if (selector && !selector.startsWith("@")) selectors.push(selector);
      pending = "";
    } else if (char === "}" || char === ";") {
      pending = "";
    } else {
      pending += char;
    }
  }
  return selectors;
}

type TokenValue = string | readonly [string, string];

function localTokensOf(theme: { localTokens?: Record<string, TokenValue> }) {
  return theme.localTokens ?? {};
}

function colorAt(tokens: Record<string, TokenValue>, name: string, modeIndex: 0 | 1): string {
  const value = tokens[name];
  if (!value) throw new Error(`Missing local token ${name}`);
  if (typeof value !== "string") return value[modeIndex];
  const pairMatch = /^light-dark\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)$/.exec(value.trim());
  const selected = pairMatch ? pairMatch[modeIndex + 1] : value;
  if (!selected) throw new Error(`Malformed light-dark() value for ${name}: ${value}`);
  return selected;
}

function linearize(byte: number): number {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  const digits = match?.[1];
  if (!digits) throw new Error(`Expected 6-digit hex color, got ${hex}`);
  const value = Number.parseInt(digits, 16);
  return (
    0.2126 * linearize((value >> 16) & 0xff) +
    0.7152 * linearize((value >> 8) & 0xff) +
    0.0722 * linearize(value & 0xff)
  );
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const [light, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (light + 0.05) / (dark + 0.05);
}

function lightDarkCalls(value: string): string[] {
  const calls: string[] = [];
  const needle = "light-dark(";
  let start = value.indexOf(needle);
  while (start !== -1) {
    let depth = 0;
    let end = start + needle.length;
    for (; end < value.length; end++) {
      if (value[end] === "(") depth++;
      if (value[end] === ")") {
        if (depth === 0) break;
        depth--;
      }
    }
    calls.push(value.slice(start + needle.length, end));
    start = value.indexOf(needle, end + 1);
  }
  return calls;
}

function topLevelCommaCount(text: string): number {
  let depth = 0;
  let commas = 0;
  for (const char of text) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && depth === 0) commas++;
  }
  return commas;
}

describe("Armillary theme tokens, CSS hygiene, and contrast", () => {
  it("uses the canonical armillary slug and --armillary-* local token prefix", () => {
    expect(armillaryTheme.name).toBe("armillary");
    const keys = Object.keys(localTokensOf(armillaryTheme));
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.filter((key) => key.startsWith("--orrery-"))).toEqual([]);
    const nonInherited = keys.filter((key) => !key.startsWith("--astryx-theme-neutral-"));
    expect(nonInherited.length).toBeGreaterThan(0);
    expect(nonInherited.every((key) => key.startsWith("--armillary-"))).toBe(true);
  });

  it("keeps base.css and styles.css free of custom class selectors and .astryx-* overrides", () => {
    for (const file of ["base.css", "styles.css"]) {
      const css = readFileSync(`${pkgRoot}/src/${file}`, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*@import[^;]*;\s*$/gm, "");
      const selectors = ruleSelectors(css);
      const offenders = selectors.filter((selector) => /\.[A-Za-z_][\w-]*/.test(selector));
      expect(offenders, `custom class selectors in ${file}`).toEqual([]);
    }
  });

  it("keeps base.css and styles.css free of raw color literals", () => {
    const rawColor = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\s*\(/g;
    for (const file of ["base.css", "styles.css"]) {
      const css = readFileSync(`${pkgRoot}/src/${file}`, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*@import[^;]*;\s*$/gm, "");
      expect(css.match(rawColor) ?? [], `raw colors in ${file}`).toEqual([]);

      const colorMixCalls = css.match(/color-mix\([^;{}]*\)/g) ?? [];
      for (const call of colorMixCalls) {
        const inner = call.slice("color-mix(".length, -1);
        const parts = inner
          .split(",")
          .slice(1)
          .map((part) => part.trim().replace(/\s+\d+(?:\.\d+)?%$/, ""));
        for (const token of parts) {
          expect(token).toMatch(/^(?:var\(--[a-z0-9-]+\)|transparent|currentColor)$/);
        }
      }
    }
  });

  it("defines every custom property referenced in base.css and styles.css", () => {
    const baseCss = readFileSync(`${pkgRoot}/src/base.css`, "utf8").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    const stylesCss = readFileSync(`${pkgRoot}/src/styles.css`, "utf8").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    const astryxDefs = definedCustomProperties(
      readFileSync(`${pkgRoot}/node_modules/@astryxdesign/core/dist/astryx.css`, "utf8"),
    );
    const baseDefs = definedCustomProperties(baseCss);
    const themeDefs = definedCustomProperties(
      readFileSync(`${pkgRoot}/src/theme/armillary.css`, "utf8"),
    );
    const available = new Set([...astryxDefs, ...baseDefs, ...themeDefs]);

    const checkedRefs = new Set<string>();
    for (const css of [baseCss, stylesCss]) {
      for (const match of css.matchAll(/var\(\s*(--[a-z0-9-]+)/g)) {
        const name = match[1];
        if (name) checkedRefs.add(name);
      }
    }
    expect(checkedRefs.size).toBeGreaterThan(0);

    const missing = [...checkedRefs].filter((name) => !available.has(name)).toSorted();
    expect(missing, "undefined custom properties in base.css/styles.css").toEqual([]);
  });

  it("uses valid two-argument light-dark() color pairs inside shadow tokens", () => {
    const tokens = localTokensOf(armillaryTheme);
    for (const shadowKey of [
      "--armillary-shadow-card",
      "--armillary-shadow-sheet",
      "--armillary-shadow-overlay",
    ]) {
      const raw = tokens[shadowKey];
      if (typeof raw !== "string") {
        throw new Error(`Expected ${shadowKey} to be a string`);
      }
      const calls = lightDarkCalls(raw);
      expect(calls.length, `${shadowKey} light-dark() calls`).toBeGreaterThan(0);
      for (const args of calls) {
        expect(topLevelCommaCount(args), `${shadowKey} light-dark(${args})`).toBe(1);
      }
    }
  });

  describe("WCAG AA contrast", () => {
    const tokens = localTokensOf(armillaryTheme);
    const modes = [
      [0, "light"],
      [1, "dark"],
    ] as const;

    for (const [modeIndex, mode] of modes) {
      it(`passes text (>= 4.5:1) and control/focus (>= 3.0:1) contrast in ${mode} mode`, () => {
        const text = colorAt(tokens, "--armillary-text", modeIndex);
        const muted = colorAt(tokens, "--armillary-muted", modeIndex);
        const canvas = colorAt(tokens, "--armillary-canvas", modeIndex);
        const surface = colorAt(tokens, "--armillary-surface", modeIndex);
        const recessed = colorAt(tokens, "--armillary-recessed", modeIndex);
        const sidebar = colorAt(tokens, "--armillary-sidebar", modeIndex);
        const accent = colorAt(tokens, "--armillary-accent", modeIndex);
        const accentHover = colorAt(tokens, "--armillary-accent-hover", modeIndex);
        const onAccent = colorAt(tokens, "--armillary-on-accent", modeIndex);
        const agent = colorAt(tokens, "--armillary-agent", modeIndex);
        const agentFill = colorAt(tokens, "--armillary-agent-fill", modeIndex);
        const attentionText = colorAt(tokens, "--armillary-attention-text", modeIndex);
        const attentionFill = colorAt(tokens, "--armillary-attention-fill", modeIndex);
        const attentionLine = colorAt(tokens, "--armillary-attention-line", modeIndex);
        const error = colorAt(tokens, "--armillary-error", modeIndex);
        const errorFill = colorAt(tokens, "--armillary-error-fill", modeIndex);
        const success = colorAt(tokens, "--armillary-success", modeIndex);
        const successFill = colorAt(tokens, "--armillary-success-fill", modeIndex);
        const controlBorder = colorAt(tokens, "--armillary-control-border", modeIndex);
        const cream = colorAt(tokens, "--armillary-cream", modeIndex);
        const ink = colorAt(tokens, "--armillary-ink", modeIndex);

        const textPairs: [string, string, string][] = [
          ["text on canvas", text, canvas],
          ["text on surface", text, surface],
          ["text on recessed", text, recessed],
          ["text on sidebar", text, sidebar],
          ["muted on canvas", muted, canvas],
          ["muted on surface", muted, surface],
          ["muted on recessed", muted, recessed],
          ["muted on sidebar", muted, sidebar],
          ["accent on canvas", accent, canvas],
          ["accent hover on canvas", accentHover, canvas],
          ["on-accent on accent", onAccent, accent],
          ["on-accent on accent hover", onAccent, accentHover],
          ["agent on canvas", agent, canvas],
          ["agent on agent-fill", agent, agentFill],
          ["attention-text on canvas", attentionText, canvas],
          ["attention-text on attention-fill", attentionText, attentionFill],
          ["error on canvas", error, canvas],
          ["error on error-fill", error, errorFill],
          ["success on canvas", success, canvas],
          ["success on success-fill", success, successFill],
          ["cream on ink", cream, ink],
        ];

        for (const [label, fg, bg] of textPairs) {
          expect(contrastRatio(fg, bg), `${label} (${fg} on ${bg})`).toBeGreaterThanOrEqual(4.5);
        }

        const uiPairs: [string, string, string][] = [
          ["control-border on canvas", controlBorder, canvas],
          ["control-border on surface", controlBorder, surface],
          ["control-border on recessed", controlBorder, recessed],
          ["attention-line on canvas", attentionLine, canvas],
          ["attention-line on recessed", attentionLine, recessed],
          ["focus outline (accent) on canvas", accent, canvas],
          ["focus outline (accent) on surface", accent, surface],
          ["focus outline (accent) on recessed", accent, recessed],
        ];

        for (const [label, fg, bg] of uiPairs) {
          expect(contrastRatio(fg, bg), `${label} (${fg} on ${bg})`).toBeGreaterThanOrEqual(3.0);
        }
      });
    }
  });
});
