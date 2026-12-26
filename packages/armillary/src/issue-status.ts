import type { IssueStatus } from "./StatusPill.tsx";

export const ISSUE_STATUS_VALUES = [
  "backlog",
  "todo",
  "in_progress",
  "review",
  "done",
  "cancelled",
] as const satisfies readonly IssueStatus[];

export const issueStatusLabels: Readonly<Record<IssueStatus, string>> = {
  backlog: "Backlog",
  todo: "Todo",
  in_progress: "In progress",
  review: "Review",
  done: "Done",
  cancelled: "Cancelled",
};

export function isIssueStatus(value: string): value is IssueStatus {
  return (ISSUE_STATUS_VALUES as readonly string[]).includes(value);
}
