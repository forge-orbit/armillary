import { agentLogoAssets, type AgentLogoKey } from "./agent-logo-assets.ts";

export { agentLogoAssets, type AgentLogoKey };

export const AGENT_LOGO_KEYS = [
  "antigravity",
  "claudecode",
  "claude",
  "codex",
  "cursor",
  "deepseek",
  "devin",
  "gemini",
  "hermes",
  "openai",
  "opencode",
  "pi",
  "zhipu",
] as const satisfies readonly AgentLogoKey[];

export const agentLogoLabels: Readonly<Record<AgentLogoKey, string>> = {
  antigravity: "Antigravity",
  claudecode: "Claude Code",
  claude: "Claude",
  codex: "Codex",
  cursor: "Cursor",
  deepseek: "DeepSeek",
  devin: "Devin",
  gemini: "Gemini",
  hermes: "Hermes",
  openai: "OpenAI",
  opencode: "opencode",
  pi: "Pi",
  zhipu: "Zhipu",
};

/**
 * Maps a raw harness identifier (including common CLI/ACP/provider aliases) to
 * one of the 13 bundled SVG logo keys, or `null` when unknown.
 */
export function resolveAgentLogoKey(harness: string | null | undefined): AgentLogoKey | null {
  if (harness === null || harness === undefined) return null;
  const normalized = harness.trim().toLowerCase();
  if (normalized === "") return null;

  // Match more specific products before their parent vendors (e.g. claude-code
  // before claude, openai-codex before openai).
  if (
    normalized === "claudecode" ||
    normalized === "claude-code" ||
    normalized === "claude_code" ||
    normalized === "claude code" ||
    /^(?:acp[-_/\s])?claude[-_\s]?code(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "claudecode";
  }

  if (
    normalized === "claude" ||
    normalized === "anthropic" ||
    normalized === "anthropic-claude" ||
    /^claude(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "claude";
  }

  if (
    normalized === "codex" ||
    normalized === "openai-codex" ||
    normalized === "openai_codex" ||
    /^codex(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "codex";
  }

  if (normalized === "openai" || /^openai(?:[-_/\s]|$)/.test(normalized)) {
    return "openai";
  }

  if (
    normalized === "opencode" ||
    normalized === "open-code" ||
    normalized === "acp-opencode" ||
    /^(?:acp[-_/\s])?open[-_\s]?code(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "opencode";
  }

  if (
    normalized === "antigravity" ||
    normalized === "antigravity-acp" ||
    normalized === "acp-antigravity-acp" ||
    normalized === "google-antigravity" ||
    normalized === "agy" ||
    /^(?:google[-_\s]?)?antigravity(?:[-_/\s]|$)/.test(normalized) ||
    /^agy(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "antigravity";
  }

  if (
    normalized === "deepseek" ||
    normalized === "deep-seek" ||
    /^deep[-_\s]?seek(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "deepseek";
  }

  if (
    normalized === "gemini" ||
    normalized === "google-gemini" ||
    /^(?:google[-_\s]?)?gemini(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "gemini";
  }

  if (
    normalized === "cursor" ||
    normalized === "grok-build" ||
    normalized === "grok_build" ||
    normalized === "grok build" ||
    /^cursor(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "cursor";
  }

  if (
    normalized === "devin" ||
    normalized === "devin-cloud" ||
    normalized === "devin-local" ||
    normalized === "windsurf" ||
    /^devin(?:[-_/\s]|$)/.test(normalized) ||
    /^windsurf(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "devin";
  }

  if (
    normalized === "hermes" ||
    normalized === "hermes-agent" ||
    normalized === "hermes_agent" ||
    /^hermes(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "hermes";
  }

  if (normalized === "pi" || /^pi(?:[-_/\s]|$)/.test(normalized)) {
    return "pi";
  }

  if (
    normalized === "zhipu" ||
    normalized === "zhipu-ai" ||
    normalized === "zhipuai" ||
    normalized === "glm" ||
    normalized === "chatglm" ||
    /^zhipu(?:[-_/\s]|ai|$)/.test(normalized) ||
    /^(?:chat)?glm(?:[-_/\s]|$)/.test(normalized)
  ) {
    return "zhipu";
  }

  return null;
}

/**
 * Computes a deterministic 1–2 character uppercase monogram for fallback agent
 * badges, or `null` when the label has no alphanumeric characters.
 */
export function agentMonogram(label: string | null | undefined): string | null {
  if (label === null || label === undefined) return null;
  const parts = label
    .trim()
    .split(/[\s\-_/]+/)
    .map((part) => part.replaceAll(/[^A-Za-z0-9]/g, ""))
    .filter((part) => part.length > 0);

  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]!}${parts[1]![0]!}`.toUpperCase();
}
