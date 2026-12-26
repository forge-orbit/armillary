import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  isPendingQuestion,
  QuestionCard,
  QuestionDetails,
  type QuestionItem,
} from "./QuestionDetails.tsx";

const nowMs = Date.parse("2026-12-26T12:00:00.000Z");

const openQuestion: QuestionItem = {
  id: "q-1",
  issueId: "i-1",
  projectKey: "ARM",
  issueNumber: 8,
  issueTitle: "Extract shell navigation",
  status: "open",
  question: "Should SearchPalette persist the last workspace automatically?",
  proposedFallback: "Persist workspace id only on explicit selection.",
  authorizedFallback: null,
  answer: null,
  followUp: null,
  responseDeadlineAt: "2026-12-26T14:00:00.000Z",
  canAnswer: true,
};

const resolvedQuestion: QuestionItem = {
  ...openQuestion,
  id: "q-2",
  status: "answered",
  answer: "Yes, persist on explicit selection.",
  followUp: "Updated unit tests.",
  answeredAt: "2026-12-26T11:30:00.000Z",
};

describe("QuestionDetails", () => {
  it("classifies pending statuses accurately", () => {
    expect(isPendingQuestion({ status: "open" })).toBe(true);
    expect(isPendingQuestion({ status: "paused" })).toBe(true);
    expect(isPendingQuestion({ status: "answered" })).toBe(false);
    expect(isPendingQuestion({ status: "fallback_used" })).toBe(false);
  });

  it("renders attention Plan B styling when pending and resolved state when answered", () => {
    const pendingHtml = renderToStaticMarkup(
      <QuestionDetails question={openQuestion} nowMs={nowMs} />,
    );
    expect(pendingHtml).toContain('data-inbox-fallback="attention"');
    expect(pendingHtml).toContain("Plan B, if you don&#x27;t weigh in");
    expect(pendingHtml).toContain("Persist workspace id only on explicit selection.");

    const nestedHtml = renderToStaticMarkup(
      <QuestionDetails question={openQuestion} nested nowMs={nowMs} />,
    );
    expect(nestedHtml).not.toContain('data-inbox-fallback="attention"');

    const answeredHtml = renderToStaticMarkup(
      <QuestionDetails question={resolvedQuestion} nowMs={nowMs} />,
    );
    expect(answeredHtml).toContain('data-inbox-fallback="resolved"');
    expect(answeredHtml).toContain("Yes, persist on explicit selection.");
    expect(answeredHtml).toContain("Updated unit tests.");
  });
});

describe("QuestionCard", () => {
  it("distinguishes focus agent callout, deadline, Plan B box, and inline answer composer", () => {
    const focusHtml = renderToStaticMarkup(
      <QuestionCard
        question={openQuestion}
        agent={{ name: "Claude Code", harness: "claude-code" }}
        defaultExpanded
        onAnswer={() => {}}
        nowMs={nowMs}
      />,
    );
    expect(focusHtml).toContain('data-inbox-card="open"');
    expect(focusHtml).toContain('data-inbox-agent-callout="focus"');
    expect(focusHtml).toContain("needs a call from you");
    expect(focusHtml).toContain('data-inbox-deadline=""');
    expect(focusHtml).toContain('data-inbox-fallback="attention"');
    expect(focusHtml).toContain("Go with Plan B");
    expect(focusHtml).toContain("Answer question");

    const readOnlyHtml = renderToStaticMarkup(
      <QuestionCard
        question={{ ...openQuestion, canAnswer: false }}
        agent={{ name: "Codex", harness: "codex" }}
        onAnswer={() => {}}
        nowMs={nowMs}
      />,
    );
    expect(readOnlyHtml).toContain('data-inbox-fallback="attention"');
    expect(readOnlyHtml).toContain("Only project contributors can answer this question.");
    expect(readOnlyHtml).not.toContain("Answer question");

    const omittedCallbackHtml = renderToStaticMarkup(
      <QuestionCard
        question={openQuestion}
        agent={{ name: "Codex", harness: "codex" }}
        nowMs={nowMs}
      />,
    );
    expect(omittedCallbackHtml).toContain('data-inbox-fallback="attention"');
    expect(omittedCallbackHtml).not.toContain(
      "Only project contributors can answer this question.",
    );

    const resolvedHtml = renderToStaticMarkup(
      <QuestionCard
        question={resolvedQuestion}
        agent={{ name: "Claude Code", harness: "claude-code" }}
        nowMs={nowMs}
      />,
    );
    expect(resolvedHtml).toContain('data-inbox-card="resolved"');
    expect(resolvedHtml).toContain("Answered");
    expect(resolvedHtml).toContain("Yes, persist on explicit selection.");
  });
});
