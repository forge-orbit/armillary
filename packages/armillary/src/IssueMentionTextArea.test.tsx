import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { IssueMentionTextArea } from "./IssueMentionTextArea.tsx";
import { MentionMarkdown } from "./MentionMarkdown.tsx";
import type { MentionAgent, MentionHuman } from "./mentions.ts";

const humans: readonly MentionHuman[] = [
  {
    type: "human",
    id: "h1",
    handle: "alice",
    displayName: "Alice Smith",
    email: "alice@example.com",
    avatarUrl: null,
  },
];

const agents: readonly MentionAgent[] = [
  {
    type: "agent",
    id: "a1",
    slug: "claude-bot",
    name: "Claude Bot",
    avatarUrl: null,
  },
];

describe("IssueMentionTextArea", () => {
  it("keeps mention suggestions out of the composer's document flow", () => {
    const html = renderToStaticMarkup(
      <IssueMentionTextArea
        label="Comment"
        id="comment"
        htmlName="comment"
        value="Hello @"
        onChange={() => {}}
        rows={4}
        mentionHumans={humans}
        mentionAgents={agents}
        onUploadFile={async () => ({ downloadUrl: "/files/a.png", inline: true })}
      />,
    );

    expect(html).toContain('id="comment"');
    expect(html).toContain('data-attachment-dropzone="on"');
    expect(html).toContain('data-attach-bar=""');
    expect(html).not.toContain('role="listbox"');
    expect(html).toContain("<template>");
  });

  it("hides the attachment dropzone and file bar when onUploadFile is omitted", () => {
    const html = renderToStaticMarkup(
      <IssueMentionTextArea
        label="Comment"
        id="detached-comment"
        htmlName="comment"
        value="Plain note"
        onChange={() => {}}
        rows={3}
      />,
    );

    expect(html).toContain('data-attachment-dropzone="off"');
    expect(html).not.toContain("data-attach-bar");
  });
});

describe("MentionMarkdown", () => {
  it("renders human and agent mention badges from supplied actors", () => {
    const html = renderToStaticMarkup(
      <MentionMarkdown
        humans={humans}
        agents={agents}
        issueRefs={[{ id: "i-1", number: 12, identifier: "ARM-12", title: "Ship labels" }]}
      >
        {"Ping @alice and @claude-bot about #12"}
      </MentionMarkdown>,
    );

    expect(html).toContain("@alice");
    expect(html).toContain("@claude-bot");
    expect(html).toContain("#12");
  });
});
