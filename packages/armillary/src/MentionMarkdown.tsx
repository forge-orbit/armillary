import { useMemo } from "react";
import { type IssueReference, Markdown, type MarkdownProps } from "./Markdown.tsx";
import type { MentionActor, MentionAgent, MentionHuman } from "./mentions.ts";

export interface MentionMarkdownProps {
  children: string;
  humans?: readonly MentionHuman[];
  agents?: readonly MentionAgent[];
  mentionActors?: readonly MentionActor[];
  issueRefs?: readonly IssueReference[];
  isAttachmentUrl?: MarkdownProps["isAttachmentUrl"];
  resolveIssueUrl?: MarkdownProps["resolveIssueUrl"];
  resolveMentionUrl?: MarkdownProps["resolveMentionUrl"];
}

const EMPTY_HUMANS: readonly MentionHuman[] = [];
const EMPTY_AGENTS: readonly MentionAgent[] = [];

/** Markdown with issue links and @mention badges resolved from supplied actors. */
export function MentionMarkdown({
  children,
  humans = EMPTY_HUMANS,
  agents = EMPTY_AGENTS,
  mentionActors,
  issueRefs,
  isAttachmentUrl,
  resolveIssueUrl,
  resolveMentionUrl,
}: MentionMarkdownProps) {
  const actors = useMemo<readonly MentionActor[]>(
    () => (mentionActors !== undefined ? mentionActors : [...humans, ...agents]),
    [mentionActors, humans, agents],
  );

  return (
    <Markdown
      mentionActors={actors}
      {...(issueRefs !== undefined ? { issueRefs } : {})}
      {...(isAttachmentUrl !== undefined ? { isAttachmentUrl } : {})}
      {...(resolveIssueUrl !== undefined ? { resolveIssueUrl } : {})}
      {...(resolveMentionUrl !== undefined ? { resolveMentionUrl } : {})}
    >
      {children}
    </Markdown>
  );
}
