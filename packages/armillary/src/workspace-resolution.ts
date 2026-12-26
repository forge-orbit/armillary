import type { WorkspaceSummary } from "./workspace-format.ts";

export const LAST_WORKSPACE_STORAGE_KEY = "armillary.lastWorkspaceId";

export interface RouteWorkspaceParams {
  workspaceId?: string;
  projectId?: string;
  issueId?: string;
  knowledgeEntryId?: string;
}

export function readLastWorkspaceId(storageKey = LAST_WORKSPACE_STORAGE_KEY): string | null {
  try {
    if (typeof window === "undefined" || typeof window.localStorage === "undefined") return null;
    const value = window.localStorage.getItem(storageKey);
    return value !== null && value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

export function writeLastWorkspaceId(
  workspaceId: string,
  storageKey = LAST_WORKSPACE_STORAGE_KEY,
): void {
  try {
    if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
    window.localStorage.setItem(storageKey, workspaceId);
  } catch {
    // Ignore storage quota or private-mode access errors.
  }
}

export function extractRouteWorkspaceParams(
  matches: ReadonlyArray<{ params?: Record<string, unknown> }>,
): RouteWorkspaceParams {
  const result: RouteWorkspaceParams = {};
  for (const match of matches) {
    const params = match.params;
    if (params === undefined) continue;
    if (typeof params.workspaceId === "string" && params.workspaceId.length > 0) {
      result.workspaceId = params.workspaceId;
    }
    if (typeof params.projectId === "string" && params.projectId.length > 0) {
      result.projectId = params.projectId;
    }
    if (typeof params.issueId === "string" && params.issueId.length > 0) {
      result.issueId = params.issueId;
    }
    if (typeof params.entryId === "string" && params.entryId.length > 0) {
      result.knowledgeEntryId = params.entryId;
    }
  }
  return result;
}

export function resolveActiveWorkspace<T extends Pick<WorkspaceSummary, "id" | "kind">>({
  workspaces,
  routeWorkspaceId,
  lastWorkspaceId,
}: {
  workspaces: readonly T[];
  routeWorkspaceId: string | undefined;
  lastWorkspaceId: string | null;
}): T | null {
  if (workspaces.length === 0) return null;
  if (routeWorkspaceId !== undefined) {
    const fromRoute = workspaces.find((workspace) => workspace.id === routeWorkspaceId);
    if (fromRoute !== undefined) return fromRoute;
  }
  if (lastWorkspaceId !== null) {
    const fromStorage = workspaces.find((workspace) => workspace.id === lastWorkspaceId);
    if (fromStorage !== undefined) return fromStorage;
  }
  return workspaces.find((workspace) => workspace.kind === "personal") ?? workspaces[0] ?? null;
}
