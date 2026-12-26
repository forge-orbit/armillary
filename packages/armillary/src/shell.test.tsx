import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProjectNav, resolveProjectNavSection } from "./ProjectNav.tsx";
import {
  buildEmptySearchItems,
  buildSearchResultItems,
  groupPaletteItems,
  SearchPalette,
  type SearchPaletteProject,
  type WorkspaceSearchResult,
} from "./SearchPalette.tsx";
import {
  formatProjectSummary,
  formatWorkspaceCounts,
  type WorkspaceSummary,
} from "./workspace-format.ts";
import {
  extractRouteWorkspaceParams,
  LAST_WORKSPACE_STORAGE_KEY,
  readLastWorkspaceId,
  resolveActiveWorkspace,
  writeLastWorkspaceId,
} from "./workspace-resolution.ts";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher.tsx";

const personal: WorkspaceSummary = {
  id: "ws-personal",
  kind: "personal",
  name: "Personal",
  projectCount: 1,
  memberCount: 1,
  activeAgentCount: 0,
};

const shared: WorkspaceSummary = {
  id: "ws-shared",
  kind: "shared",
  name: "Forge Orbit",
  projectCount: 4,
  memberCount: 6,
  activeAgentCount: 2,
};

const project: SearchPaletteProject = {
  id: "proj-1",
  name: "Armillary",
  key: "ARM",
  description: "Design system",
  openCount: 12,
  inReviewCount: 3,
  activeAgentCount: 2,
};

describe("workspace-format", () => {
  it("formats singular and plural counts", () => {
    expect(formatWorkspaceCounts({ projectCount: 1, memberCount: 1, activeAgentCount: 1 })).toBe(
      "1 project · 1 member · 1 active agent",
    );
    expect(formatWorkspaceCounts({ projectCount: 4, memberCount: 6, activeAgentCount: 0 })).toBe(
      "4 projects · 6 members · 0 active agents",
    );
    expect(formatProjectSummary({ openCount: 29, inReviewCount: 14 })).toBe(
      "29 open · 14 in review",
    );
  });
});

describe("workspace-resolution", () => {
  const workspaces = [shared, personal];

  it("prefers route workspace over last-selected and default personal workspace", () => {
    expect(
      resolveActiveWorkspace({
        workspaces,
        routeWorkspaceId: shared.id,
        lastWorkspaceId: personal.id,
      })?.id,
    ).toBe(shared.id);
    expect(
      resolveActiveWorkspace({
        workspaces,
        routeWorkspaceId: undefined,
        lastWorkspaceId: shared.id,
      })?.id,
    ).toBe(shared.id);
    expect(
      resolveActiveWorkspace({
        workspaces,
        routeWorkspaceId: undefined,
        lastWorkspaceId: "ws-deleted",
      })?.id,
    ).toBe(personal.id);
    expect(
      resolveActiveWorkspace({
        workspaces: [],
        routeWorkspaceId: "ws-x",
        lastWorkspaceId: "ws-y",
      }),
    ).toBeNull();
  });

  it("extracts owning resource ids from route matches", () => {
    expect(
      extractRouteWorkspaceParams([
        { params: {} },
        { params: { workspaceId: "ws-1" } },
        { params: { projectId: "proj-2", issueId: "iss-3", entryId: "kn-4" } },
      ]),
    ).toEqual({
      workspaceId: "ws-1",
      projectId: "proj-2",
      issueId: "iss-3",
      knowledgeEntryId: "kn-4",
    });
  });

  it("persists and reads last workspace id safely", () => {
    expect(readLastWorkspaceId()).toBeNull();
    const store = new Map<string, string>();
    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => store.get(key) ?? null,
          setItem: (key: string, value: string) => {
            store.set(key, value);
          },
        },
      },
    });
    try {
      writeLastWorkspaceId("ws-shared");
      expect(store.get(LAST_WORKSPACE_STORAGE_KEY)).toBe("ws-shared");
      expect(readLastWorkspaceId()).toBe("ws-shared");
    } finally {
      Object.defineProperty(globalThis, "window", { configurable: true, value: originalWindow });
    }
  });
});

describe("WorkspaceSwitcher & ProjectNav", () => {
  it("renders WorkspaceSwitcher trigger label", () => {
    const html = renderToStaticMarkup(
      <WorkspaceSwitcher workspaces={[shared, personal]} activeWorkspace={shared} />,
    );
    expect(html).toContain('data-workspace-switcher=""');
    expect(html).toContain("Forge Orbit");
  });

  it("resolves active project nav sections and renders tree items", () => {
    expect(resolveProjectNavSection("p1", "/board/p1")).toBe("board");
    expect(resolveProjectNavSection("p1", "/projects/p1")).toBe("issues");
    expect(resolveProjectNavSection("p1", "/projects/p1", "knowledge")).toBe("knowledge");
    expect(resolveProjectNavSection("p1", "/projects/p1", "settings")).toBe("settings");
    expect(resolveProjectNavSection("p1", "/history/project/p1")).toBe("other");
    expect(resolveProjectNavSection("p1", "/inbox")).toBeNull();

    const withSettings = renderToStaticMarkup(
      <ProjectNav
        project={{ id: "p1", name: "Armillary", activeAgentCount: 2 }}
        activeSection="board"
        canSeeSettings
      />,
    );
    expect(withSettings).toContain('data-project-nav-dot="active"');
    expect(withSettings).toContain("Board");
    expect(withSettings).toContain("Settings");

    const withoutSettings = renderToStaticMarkup(
      <ProjectNav
        project={{ id: "p2", name: "Docs", activeAgentCount: 0 }}
        defaultOpen
        canSeeSettings={false}
      />,
    );
    expect(withoutSettings).toContain('data-project-nav-dot="idle"');
    expect(withoutSettings).not.toContain("Settings");
  });
});

describe("SearchPalette", () => {
  it("builds empty jump items and grouped search result items", () => {
    const emptyItems = buildEmptySearchItems({
      workspaces: [shared],
      activeWorkspace: shared,
      projects: [project],
      counts: { inboxCount: 2, reviewCount: 5, unreadNotifications: 3 },
    });
    expect(emptyItems.some((item) => item.href === `/projects/${project.id}/issues/new`)).toBe(
      true,
    );
    expect(emptyItems.some((item) => item.href === `/workspaces/${shared.id}/review`)).toBe(true);
    expect(
      emptyItems.some(
        (item) =>
          item.href === `/workspaces/${shared.id}` && item.workspaceIdToPersist === shared.id,
      ),
    ).toBe(true);

    const data: WorkspaceSearchResult = {
      projects: [{ id: "p-1", name: "Armillary", key: "ARM", description: "Core UI" }],
      issues: [
        {
          id: "i-1",
          projectName: "Armillary",
          identifier: "ARM-8",
          title: "Command Palette",
          status: "in_progress",
          priority: "high",
        },
      ],
      knowledge: [
        {
          id: "k-1",
          projectName: "Armillary",
          title: "Search Runbook",
          tags: ["search", "ux"],
        },
      ],
      agents: [{ id: "a-1", name: "Claude Code", harness: "claude-code" }],
    };

    const items = buildSearchResultItems(data, "ws-shared");
    expect(items.map((item) => [item.group, item.href])).toEqual([
      ["Projects", "/projects/p-1"],
      ["Issues", "/issues/i-1"],
      ["Knowledge", "/knowledge/k-1"],
      ["Agents", "/workspaces/ws-shared?tab=agents"],
    ]);

    const grouped = groupPaletteItems(items);
    expect(grouped.map((g) => g.group)).toEqual(["Projects", "Issues", "Knowledge", "Agents"]);
    expect(grouped.flatMap((g) => g.items.map((x) => x.flatIndex))).toEqual([0, 1, 2, 3]);
  });

  it("renders closed trigger and open quick-action list via SSR", () => {
    const closed = renderToStaticMarkup(
      <SearchPalette
        workspaces={[shared]}
        activeWorkspace={shared}
        projects={[project]}
        counts={{ inboxCount: 1 }}
      />,
    );
    expect(closed).toContain('data-sidebar-search=""');
    expect(closed).not.toContain('open=""');

    const open = renderToStaticMarkup(
      <SearchPalette
        isOpen
        workspaces={[shared]}
        activeWorkspace={shared}
        projects={[project]}
        counts={{ inboxCount: 1 }}
      />,
    );
    expect(open).toContain("Searching in Forge Orbit");
    expect(open).toContain("Quick actions");
    expect(open).toContain("Create new issue in Armillary");
  });
});
