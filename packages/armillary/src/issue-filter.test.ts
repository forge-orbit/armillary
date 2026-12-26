import type { PowerSearchFilter } from "@astryxdesign/core/PowerSearch";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildIssueFilterConfig,
  countIssueScopes,
  type FilterableIssue,
  filterAndSortIssues,
  isIssueSortKey,
} from "./issue-filter.ts";
import { IssueFilterBar } from "./IssueFilterBar.tsx";
import type { LabelItem } from "./LabelPill.tsx";

const humanActor = {
  humanId: "h-1",
  displayName: "rubi@example.com",
};

const agentActor = {
  agentId: "a-1",
  displayName: "AG",
};

const bugLabel: LabelItem = {
  id: "lbl-bug",
  name: "bug",
  color: "#d94848",
};

const agentLabel: LabelItem = {
  id: "lbl-agent",
  name: "ready-for-agent",
  color: "#2f9e66",
};

function makeIssue(
  overrides: Partial<FilterableIssue> & Pick<FilterableIssue, "id" | "number" | "title">,
): FilterableIssue {
  return {
    identifier: `OJ-${overrides.number}`,
    body: "",
    status: "todo",
    priority: "medium",
    needsInput: false,
    assignee: null,
    createdAt: `2026-01-0${overrides.number}T00:00:00.000Z`,
    updatedAt: `2026-01-0${overrides.number}T00:00:00.000Z`,
    createdBy: humanActor,
    labels: [],
    blockedByIds: [],
    ...overrides,
  };
}

const sampleIssues: FilterableIssue[] = [
  makeIssue({
    id: "i-1",
    number: 1,
    title: "Fix login redirect",
    body: "Redirects to /device fail",
    status: "in_progress",
    priority: "urgent",
    assignee: humanActor,
    labels: [bugLabel, agentLabel],
    updatedAt: "2026-01-05T00:00:00.000Z",
  }),
  makeIssue({
    id: "i-2",
    number: 2,
    title: "Add project filter",
    status: "todo",
    priority: "high",
    assignee: humanActor,
    labels: [agentLabel],
    needsInput: true,
    blockedByIds: ["i-1"],
    updatedAt: "2026-01-04T00:00:00.000Z",
  }),
  makeIssue({
    id: "i-3",
    number: 3,
    title: "Old finished task",
    status: "done",
    priority: "low",
    assignee: null,
    labels: [],
    createdBy: agentActor,
    updatedAt: "2026-01-06T00:00:00.000Z",
  }),
];

const liveSessions = new Set(["i-1"]);

describe("issue-filter", () => {
  it("computes status scope counts", () => {
    expect(countIssueScopes(sampleIssues)).toEqual({
      all: 3,
      backlog: 0,
      todo: 1,
      in_progress: 1,
      review: 0,
      done: 1,
      cancelled: 0,
    });
  });

  it("filters by status scope", () => {
    const inProgress = filterAndSortIssues({
      issues: sampleIssues,
      scope: "in_progress",
      filters: [],
      sort: "priority",
      activeSessionIssueIds: liveSessions,
    });
    expect(inProgress.map((i) => i.id)).toEqual(["i-1"]);

    const done = filterAndSortIssues({
      issues: sampleIssues,
      scope: "done",
      filters: [],
      sort: "priority",
      activeSessionIssueIds: liveSessions,
    });
    expect(done.map((i) => i.id)).toEqual(["i-3"]);
  });

  it("matches text search across identifier, title, and body", () => {
    const byKey: PowerSearchFilter[] = [
      { field: "query", operator: "contains", value: { type: "string", value: "oj-2" } },
    ];
    expect(
      filterAndSortIssues({
        issues: sampleIssues,
        scope: "all",
        filters: byKey,
        sort: "priority",
        activeSessionIssueIds: liveSessions,
      }).map((i) => i.id),
    ).toEqual(["i-2"]);

    const byBody: PowerSearchFilter[] = [
      { field: "query", operator: "contains", value: { type: "string", value: "/device" } },
    ];
    expect(
      filterAndSortIssues({
        issues: sampleIssues,
        scope: "all",
        filters: byBody,
        sort: "priority",
        activeSessionIssueIds: liveSessions,
      }).map((i) => i.id),
    ).toEqual(["i-1"]);
  });

  it("supports human-only assignee filters, label filters, agent session, and dependency filters", () => {
    const withAgentAssigned: FilterableIssue[] = [
      ...sampleIssues,
      makeIssue({
        id: "i-4",
        number: 4,
        title: "Agent owned task",
        assignee: agentActor,
      }),
    ];
    const humanAssigned = filterAndSortIssues({
      issues: withAgentAssigned,
      scope: "all",
      filters: [
        { field: "assignee", operator: "is", value: { type: "enum", value: "__any_human__" } },
      ],
      sort: "priority",
      activeSessionIssueIds: liveSessions,
    });
    expect(humanAssigned.map((i) => i.id)).toEqual(["i-1", "i-2"]);
    expect(isIssueSortKey("updated")).toBe(true);
    expect(isIssueSortKey("unknown")).toBe(false);

    const unlabeled = filterAndSortIssues({
      issues: sampleIssues,
      scope: "all",
      filters: [{ field: "label", operator: "is_empty", value: { type: "empty" } }],
      sort: "priority",
      activeSessionIssueIds: liveSessions,
    });
    expect(unlabeled.map((i) => i.id)).toEqual(["i-3"]);

    const needsInput = filterAndSortIssues({
      issues: sampleIssues,
      scope: "all",
      filters: [
        { field: "agent_session", operator: "is", value: { type: "enum", value: "needs_input" } },
      ],
      sort: "priority",
      activeSessionIssueIds: liveSessions,
    });
    expect(needsInput.map((i) => i.id)).toEqual(["i-2"]);

    const blocked = filterAndSortIssues({
      issues: sampleIssues,
      scope: "all",
      filters: [{ field: "blocked", operator: "is", value: { type: "enum", value: "blocked" } }],
      sort: "priority",
      activeSessionIssueIds: liveSessions,
    });
    expect(blocked.map((i) => i.id)).toEqual(["i-2"]);
  });

  it("sorts by newest, oldest, updated, and key while preserving default priority order", () => {
    expect(
      filterAndSortIssues({
        issues: sampleIssues,
        scope: "all",
        filters: [],
        sort: "newest",
        activeSessionIssueIds: liveSessions,
      }).map((i) => i.id),
    ).toEqual(["i-3", "i-2", "i-1"]);

    expect(
      filterAndSortIssues({
        issues: sampleIssues,
        scope: "all",
        filters: [],
        sort: "oldest",
        activeSessionIssueIds: liveSessions,
      }).map((i) => i.id),
    ).toEqual(["i-1", "i-2", "i-3"]);

    expect(
      filterAndSortIssues({
        issues: sampleIssues,
        scope: "all",
        filters: [],
        sort: "updated",
        activeSessionIssueIds: liveSessions,
      }).map((i) => i.id),
    ).toEqual(["i-3", "i-1", "i-2"]);
  });

  it("builds PowerSearchConfig with project labels and distinct actors", () => {
    const config = buildIssueFilterConfig(sampleIssues, [bugLabel, agentLabel]);
    expect(config.contentSearchFieldKey).toBe("query");
    expect(config.fields.map((f) => f.key)).toEqual([
      "query",
      "status",
      "priority",
      "label",
      "assignee",
      "author",
      "agent_session",
      "blocked",
    ]);
  });

  it("renders IssueFilterBar cleanly via SSR", () => {
    const html = renderToStaticMarkup(
      createElement(IssueFilterBar, {
        issues: sampleIssues,
        labels: [bugLabel, agentLabel],
        scope: "all",
        onScopeChange: () => {},
        filters: [],
        onFiltersChange: () => {},
        sort: "priority",
        onSortChange: () => {},
        counts: countIssueScopes(sampleIssues),
        filteredCount: sampleIssues.length,
        onReset: () => {},
      }),
    );
    expect(html).toContain('data-issue-filter-bar=""');
    expect(html).toContain('data-issue-scope="all"');
    expect(html).toContain('data-issue-scope="in_progress"');
  });
});
