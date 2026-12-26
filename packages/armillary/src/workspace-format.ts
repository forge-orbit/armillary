/** Standalone structural workspace kind compatible with consumer contracts. */
export type WorkspaceKind = "personal" | "shared";

/** Standalone structural workspace summary compatible with consumer contracts. */
export interface WorkspaceSummary {
  id: string;
  kind: WorkspaceKind;
  name: string;
  projectCount: number;
  memberCount: number;
  activeAgentCount: number;
}

/** Standalone structural project counts for navigation summaries. */
export interface ProjectSummaryCounts {
  openCount: number;
  inReviewCount: number;
}

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function formatWorkspaceCounts(
  workspace: Pick<WorkspaceSummary, "projectCount" | "memberCount" | "activeAgentCount">,
): string {
  const parts = [
    pluralize(workspace.projectCount, "project", "projects"),
    pluralize(workspace.memberCount, "member", "members"),
    pluralize(workspace.activeAgentCount, "active agent", "active agents"),
  ];
  return parts.join(" · ");
}

export function formatProjectSummary(project: ProjectSummaryCounts): string {
  return `${project.openCount} open · ${project.inReviewCount} in review`;
}
