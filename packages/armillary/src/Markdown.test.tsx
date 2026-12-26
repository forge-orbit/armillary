import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown, safeMarkdownUrl } from "./Markdown.tsx";

describe("Markdown", () => {
  it("sanitizes unsafe URL schemes while preserving safe and relative links", () => {
    expect(safeMarkdownUrl("javascript:alert(1)")).toBe("");
    expect(safeMarkdownUrl("data:text/html,<script>alert(1)</script>")).toBe("");
    expect(safeMarkdownUrl("//evil.example/path")).toBe("");
    expect(safeMarkdownUrl("https://example.com/docs")).toBe("https://example.com/docs");
    expect(safeMarkdownUrl("mailto:team@example.com")).toBe("mailto:team@example.com");
    expect(safeMarkdownUrl("/projects/1/issues")).toBe("/projects/1/issues");

    const unsafeHtml = renderToStaticMarkup(<Markdown>{"[click](javascript:alert(1))"}</Markdown>);
    expect(unsafeHtml).not.toContain("javascript:");
  });

  it("renders GFM tables, issue refs with custom resolver, and mentions", () => {
    const html = renderToStaticMarkup(
      <Markdown
        issueRefs={[{ id: "iss-1", number: 8, identifier: "ARM-8", title: "Extract components" }]}
        mentionActors={[
          {
            type: "agent",
            id: "a1",
            slug: "codex",
            name: "Codex Worker",
            avatarUrl: null,
          },
        ]}
        resolveIssueUrl={(ref) => `/work/${ref.identifier}`}
        resolveMentionUrl={(actor) => `/team/${actor.type}/${actor.id}`}
      >
        {"See ARM-8 and @codex.\n\n| Col |\n| --- |\n| Val |"}
      </Markdown>,
    );

    expect(html).toContain('href="/work/ARM-8"');
    expect(html).toContain("ARM-8");
    expect(html).toContain('data-mention-kind="agent"');
    expect(html).toContain('data-color="teal"');
    expect(html).toMatch(/<table\b/);
    expect(html).toContain("Val");
  });

  it("only renders images when the Consumer attachment predicate allows the URL", () => {
    const blocked = renderToStaticMarkup(
      <Markdown>{"![tracker](https://evil.example/px.png)"}</Markdown>,
    );
    expect(blocked).not.toMatch(/<img\b/);
    expect(blocked).toContain("[image: tracker]");

    const allowed = renderToStaticMarkup(
      <Markdown isAttachmentUrl={(url) => url.startsWith("/attachments/")}>
        {"![diagram](/attachments/arch.png)"}
      </Markdown>,
    );
    expect(allowed).toContain('src="/attachments/arch.png"');
    expect(allowed).toContain('data-armillary-attachment="true"');
  });
});
