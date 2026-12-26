import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { QuestionItem } from "./QuestionDetails.tsx";
import {
  isActivityDetailBlockV1,
  type SessionActivityItem,
  SessionInspector,
  SessionInspectorDetails,
  type SessionInspectorSession,
} from "./SessionInspector.tsx";
import { SessionStatus, sessionStatusToPill, type WorkSessionRunInfo } from "./SessionStatus.tsx";

const sampleRun: WorkSessionRunInfo = {
  id: "run-12345678",
  agentName: "Codex Worker",
  harness: "codex",
  model: "gpt-5.4",
};

const activeSession: SessionInspectorSession = {
  id: "sess-12345678",
  runId: sampleRun.id,
  status: "active",
  stopRequested: false,
  stopRequestedAt: null,
  stopReason: null,
  createdAt: "2026-12-26T10:00:00.000Z",
  progress: "Running verification checks",
  planSteps: [
    { title: "Extract components", status: "done" },
    { title: "Verify preview", status: "now" },
  ],
  inputTokens: 1200,
  outputTokens: 450,
  costUsdMicros: 15000,
};

const stoppingSession: SessionInspectorSession = {
  ...activeSession,
  id: "sess-stopping",
  stopRequested: true,
  stopRequestedAt: "2026-12-26T10:05:00.000Z",
  stopReason: "Switching scope",
};

const activities: SessionActivityItem[] = [
  {
    id: "act-1",
    kind: "tool",
    summary: "Inspected tokens",
    createdAt: "2026-12-26T10:01:00.000Z",
    detail: {
      block: {
        version: 1,
        type: "key_value",
        items: [{ key: "theme", value: "armillary" }],
      },
    },
  },
  {
    id: "act-2",
    kind: "report",
    summary: "Matrix summary",
    createdAt: "2026-12-26T10:02:00.000Z",
    detail: {
      block: {
        version: 1,
        type: "table",
        columns: ["Viewport", "Overflow"],
        rows: [["320px", "0"]],
      },
    },
  },
  {
    id: "act-3",
    kind: "checklist",
    summary: "Checks",
    createdAt: "2026-12-26T10:03:00.000Z",
    detail: {
      block: {
        version: 1,
        type: "checklist",
        items: [
          { label: "Lint", checked: true },
          { label: "Browser", checked: false },
        ],
      },
    },
  },
  {
    id: "act-4",
    kind: "tests",
    summary: "Unit results",
    createdAt: "2026-12-26T10:04:00.000Z",
    detail: {
      block: {
        version: 1,
        type: "test_results",
        passed: 12,
        failed: 0,
        skipped: 1,
        cases: [{ name: "renders cleanly", status: "passed" }],
      },
    },
  },
  {
    id: "act-5",
    kind: "raw",
    summary: "Unstructured note",
    createdAt: "2026-12-26T10:05:00.000Z",
    detail: { note: "fallback payload" },
  },
];

const pendingQuestion: QuestionItem = {
  id: "q-1",
  issueId: "i-1",
  projectKey: "ARM",
  issueNumber: 8,
  issueTitle: "Shell nav",
  status: "open",
  question: "Keep compact mode default?",
  proposedFallback: "Yes, default to compact.",
  authorizedFallback: null,
  answer: null,
  followUp: null,
  responseDeadlineAt: "2026-12-26T14:00:00.000Z",
};

describe("SessionStatus", () => {
  it("maps statuses and renders active, stopping, and null states", () => {
    expect(sessionStatusToPill("active").label).toBe("active");
    expect(sessionStatusToPill("stopping").status).toBe("needs_input");
    expect(renderToStaticMarkup(<SessionStatus session={null} />)).toBe("");

    const activeHtml = renderToStaticMarkup(
      <SessionStatus session={activeSession} run={sampleRun} canStop onRequestStop={() => {}} />,
    );
    expect(activeHtml).toContain('data-session-status="active"');
    expect(activeHtml).toContain("Codex Worker");
    expect(activeHtml).toContain("Stop agent");

    const stoppingHtml = renderToStaticMarkup(
      <SessionStatus session={stoppingSession} run={sampleRun} canStop onRequestStop={() => {}} />,
    );
    expect(stoppingHtml).toContain('data-session-status="stopping"');
    expect(stoppingHtml).toContain("Switching scope");
    expect(stoppingHtml).not.toContain('label="Reason (optional)"');
  });
});

describe("isActivityDetailBlockV1", () => {
  it("validates all 4 block variants and rejects malformed blocks", () => {
    expect(isActivityDetailBlockV1(activities[0]!.detail?.block)).toBe(true);
    expect(isActivityDetailBlockV1(activities[1]!.detail?.block)).toBe(true);
    expect(isActivityDetailBlockV1(activities[2]!.detail?.block)).toBe(true);
    expect(isActivityDetailBlockV1(activities[3]!.detail?.block)).toBe(true);
    expect(isActivityDetailBlockV1({ version: 2, type: "key_value", items: [] })).toBe(false);
    expect(isActivityDetailBlockV1({ version: 1, type: "unknown" })).toBe(false);
    expect(isActivityDetailBlockV1(null)).toBe(false);
  });
});

describe("SessionInspector", () => {
  it("renders loading, error, empty, full, and compact states", () => {
    expect(renderToStaticMarkup(<SessionInspectorDetails isLoadingSessions />)).toContain(
      "Loading work sessions…",
    );

    expect(
      renderToStaticMarkup(<SessionInspectorDetails sessionsError="Network failed" />),
    ).toContain("Network failed");

    expect(renderToStaticMarkup(<SessionInspectorDetails sessions={[]} />)).toContain(
      "No work sessions recorded for this issue.",
    );

    const fullHtml = renderToStaticMarkup(
      <SessionInspector
        initialOpen
        sessions={[activeSession]}
        runsById={{ [sampleRun.id]: sampleRun }}
        activities={activities}
        pendingQuestion={pendingQuestion}
        canContribute
        inboxHref="/inbox?issue=i-1"
      />,
    );
    expect(fullHtml).toContain('data-activity-block-kind="key_value"');
    expect(fullHtml).toContain('data-activity-block-kind="table"');
    expect(fullHtml).toContain('data-activity-block-kind="checklist"');
    expect(fullHtml).toContain('data-activity-block-kind="test_results"');
    expect(fullHtml).toContain('data-activity-block="json"');
    expect(fullHtml).toContain("Answer in Inbox");
    expect(fullHtml).toContain('href="/inbox?issue=i-1"');

    const compactHtml = renderToStaticMarkup(
      <SessionInspectorDetails
        compact
        sessions={[activeSession]}
        runsById={{ [sampleRun.id]: sampleRun }}
        activities={activities}
      />,
    );
    expect(compactHtml).not.toContain("data-activity-timeline");
  });
});
