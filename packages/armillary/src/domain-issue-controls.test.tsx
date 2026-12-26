import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { IssueLabels } from "./IssueLabels.tsx";
import {
  ISSUE_SORT_STEP,
  IssuePriorityControls,
  midpointWithinGroup,
} from "./IssuePriorityControls.tsx";
import {
  isValidKnowledgeTag,
  KnowledgeTagsInput,
  parseKnowledgeTagTokens,
} from "./KnowledgeTagsInput.tsx";
import { type LabelItem, LabelPill, tokenColorForHex } from "./LabelPill.tsx";
import { extractErrorStatus, ResourceLoadError } from "./LoadError.tsx";
import { completedSubtaskCount, type SubtaskItem, Subtasks, subtasksOf } from "./Subtasks.tsx";

const labels: LabelItem[] = [
  { id: "l-1", name: "bug", color: "#d94848" },
  { id: "l-2", name: "design-system", color: "#1f8a8a" },
];

const subtasks: SubtaskItem[] = [
  {
    id: "p-1",
    identifier: "ARM-1",
    title: "Parent issue",
    status: "in_progress",
    parentIssueId: null,
  },
  { id: "s-1", identifier: "ARM-2", title: "Done child", status: "done", parentIssueId: "p-1" },
  { id: "s-2", identifier: "ARM-3", title: "Active child", status: "todo", parentIssueId: "p-1" },
];

describe("LabelPill and IssueLabels", () => {
  it("maps known hex colors and falls back to blue", () => {
    expect(tokenColorForHex("#d94848")).toBe("red");
    expect(tokenColorForHex("#1F8A8A")).toBe("teal");
    expect(tokenColorForHex("#123456")).toBe("blue");

    const html = renderToStaticMarkup(<LabelPill label={labels[0]!} />);
    expect(html).toContain('data-label-id="l-1"');
    expect(html).toContain("bug");
  });

  it("renders empty, read-only, and editable IssueLabels states", () => {
    const emptyHtml = renderToStaticMarkup(<IssueLabels attachedLabels={[]} />);
    expect(emptyHtml).toContain("No labels");
    expect(emptyHtml).not.toContain("Attach label");

    const readOnlyHtml = renderToStaticMarkup(
      <IssueLabels attachedLabels={[labels[0]!]} availableLabels={labels} canEdit={false} />,
    );
    expect(readOnlyHtml).toContain("bug");
    expect(readOnlyHtml).not.toContain("Remove bug");
    expect(readOnlyHtml).not.toContain("Attach label");

    const editableHtml = renderToStaticMarkup(
      <IssueLabels
        attachedLabels={[labels[0]!]}
        availableLabels={labels}
        canEdit
        onAttach={() => {}}
        onDetach={() => {}}
      />,
    );
    expect(editableHtml).toContain("Remove bug");
    expect(editableHtml).toContain("Attach label");
  });
});

describe("IssuePriorityControls", () => {
  it("computes midpoint sort orders within a priority group", () => {
    const group = [{ sortOrder: 1000 }, { sortOrder: 2000 }, { sortOrder: 3000 }];
    expect(midpointWithinGroup(group, 1, "up")).toBe(1000 - ISSUE_SORT_STEP / 2);
    expect(midpointWithinGroup(group, 1, "down")).toBe(3000 + ISSUE_SORT_STEP / 2);
    expect(midpointWithinGroup(group, 0, "up")).toBeUndefined();
    expect(midpointWithinGroup(group, 2, "down")).toBeUndefined();
    expect(
      midpointWithinGroup([{ sortOrder: 500 }, { sortOrder: 500 }, { sortOrder: 500 }], 2, "up"),
    ).toBe(499);
  });

  it("renders selector and reorder controls", () => {
    const html = renderToStaticMarkup(
      <IssuePriorityControls
        issueId="i-1"
        priority="high"
        onChangePriority={() => {}}
        canMoveUp
        canMoveDown={false}
        onMove={() => {}}
      />,
    );
    expect(html).toContain('data-issue-order-controls="i-1"');
    expect(html).toContain("Move up");
    expect(html).toContain("Move down");
  });
});

describe("Subtasks", () => {
  it("filters subtasks and counts completed ones", () => {
    const children = subtasksOf(subtasks, "p-1");
    expect(children.map((s) => s.id)).toEqual(["s-1", "s-2"]);
    expect(completedSubtaskCount(children)).toBe(1);
  });

  it("renders parent view with progress and child back-link view", () => {
    const parentHtml = renderToStaticMarkup(
      <Subtasks
        issue={subtasks[0]!}
        issues={subtasks}
        canContribute
        onCreateSubtask={() => {}}
        resolveIssueHref={(item) => `/issues/${item.id}`}
      />,
    );
    expect(parentHtml).toContain("1 of 2 complete");
    expect(parentHtml).toContain('href="/issues/s-1"');
    expect(parentHtml).toContain("Create subtask");

    const childHtml = renderToStaticMarkup(
      <Subtasks
        issue={subtasks[1]!}
        issues={subtasks}
        resolveIssueHref={(i) => `/issues/${i.id}`}
      />,
    );
    expect(childHtml).toContain("Subtask of");
    expect(childHtml).toContain('href="/issues/p-1"');
  });
});

describe("KnowledgeTagsInput", () => {
  it("parses and validates lowercase slug tags", () => {
    expect(parseKnowledgeTagTokens(" Architecture, RUNBOOKS , , api ")).toEqual([
      "architecture",
      "runbooks",
      "api",
    ]);
    expect(isValidKnowledgeTag("design-system-2")).toBe(true);
    expect(isValidKnowledgeTag("Bad_Tag")).toBe(false);
    expect(isValidKnowledgeTag("-leading-dash")).toBe(false);
  });

  it("renders selected tag pills and count", () => {
    const html = renderToStaticMarkup(
      <KnowledgeTagsInput id="tags" tags={["architecture", "api"]} onChange={() => {}} />,
    );
    expect(html).toContain('data-knowledge-tag-pill="architecture"');
    expect(html).toContain("2 / 10");
  });
});

describe("ResourceLoadError", () => {
  it("extracts numeric status and renders 401/403/404/generic feedback", () => {
    expect(extractErrorStatus({ status: 404 })).toBe(404);
    expect(extractErrorStatus(new Error("boom"))).toBeUndefined();

    const unauth = renderToStaticMarkup(
      <ResourceLoadError resource="issue" error={{ status: 401 }} signInHref="/login" />,
    );
    expect(unauth).toContain("Sign in to view this issue.");
    expect(unauth).toContain('href="/login"');

    const forbidden = renderToStaticMarkup(
      <ResourceLoadError resource="board" status={403} homeHref="/home" />,
    );
    expect(forbidden).toContain("You do not have permission to view this board.");
    expect(forbidden).toContain('href="/home"');

    const missing = renderToStaticMarkup(
      <ResourceLoadError resource="project" status={404} homeHref="/projects" />,
    );
    expect(missing).toContain("This project does not exist or is not available to you.");
    expect(missing).toContain('href="/projects"');

    const generic = renderToStaticMarkup(<ResourceLoadError resource="knowledge" />);
    expect(generic).toContain("Could not load this knowledge entry.");
  });
});
