import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon } from "@astryxdesign/core/Icon";
import { Item } from "@astryxdesign/core/Item";
import { Kbd } from "@astryxdesign/core/Kbd";
import { Stack, StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  Bell,
  BookOpen,
  Building2,
  CircleCheck,
  FolderKanban,
  Inbox,
  LayoutGrid,
  ListChecks,
  Plus,
  Search,
  User,
} from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { AgentLogo } from "./AgentLogo.tsx";
import { EmptyState } from "./EmptyState.tsx";
import { FeedbackBanner } from "./FeedbackBanner.tsx";
import { LoadingRows } from "./LoadingRows.tsx";
import { OverlayDialog } from "./Overlay.tsx";
import { type IssuePriority, PriorityBadge } from "./PriorityBadge.tsx";
import { isImeEvent, useAppShortcuts } from "./shortcuts.ts";
import { type IssueStatus, StatusPill } from "./StatusPill.tsx";
import {
  formatProjectSummary,
  formatWorkspaceCounts,
  type ProjectSummaryCounts,
  type WorkspaceSummary,
} from "./workspace-format.ts";
import { LAST_WORKSPACE_STORAGE_KEY, writeLastWorkspaceId } from "./workspace-resolution.ts";

export const SEARCH_DEBOUNCE_MS = 180;

export interface SearchPaletteProject extends ProjectSummaryCounts {
  id: string;
  name: string;
  key: string;
  activeAgentCount: number;
  description?: string | null;
}

export interface SearchResultProject {
  id: string;
  name: string;
  key: string;
  description?: string | null;
}

export interface SearchResultIssue {
  id: string;
  identifier: string;
  title: string;
  projectName: string;
  status: IssueStatus;
  priority: IssuePriority;
}

export interface SearchResultKnowledge {
  id: string;
  title: string;
  projectName: string;
  tags: readonly string[];
}

export interface SearchResultAgent {
  id: string;
  name: string;
  harness?: string | null | undefined;
}

export interface WorkspaceSearchResult {
  projects: readonly SearchResultProject[];
  issues: readonly SearchResultIssue[];
  knowledge: readonly SearchResultKnowledge[];
  agents: readonly SearchResultAgent[];
}

export interface SearchPaletteItem {
  id: string;
  group: string;
  label: ReactNode;
  description?: string;
  href: string;
  startContent?: ReactNode;
  endContent?: ReactNode;
  workspaceIdToPersist?: string;
}

export interface SearchPaletteCounts {
  inboxCount?: number;
  reviewCount?: number;
  unreadNotifications?: number;
}

export interface SearchResultHrefResolvers {
  projectHref?: (project: SearchResultProject) => string;
  issueHref?: (issue: SearchResultIssue) => string;
  knowledgeHref?: (entry: SearchResultKnowledge) => string;
  agentsHref?: (workspaceId: string) => string;
}

export function buildEmptySearchItems({
  workspaces,
  activeWorkspace,
  projects,
  counts,
}: {
  workspaces: readonly WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  projects: readonly SearchPaletteProject[];
  counts: SearchPaletteCounts;
}): SearchPaletteItem[] {
  const items: SearchPaletteItem[] = [];
  const firstProject = projects[0];
  if (firstProject !== undefined) {
    items.push({
      id: `quick-new-issue-${firstProject.id}`,
      group: "Quick actions",
      label: `Create new issue in ${firstProject.name}`,
      description: "Jump straight to issue composer",
      href: `/projects/${firstProject.id}/issues/new`,
      startContent: <Icon icon={Plus} size="sm" color="secondary" aria-hidden="true" />,
    });
  }
  items.push(
    {
      id: "quick-my-work",
      group: "Quick actions",
      label: "My work",
      description: "Active sessions, questions, and assigned issues",
      href: "/my-work",
      startContent: <Icon icon={CircleCheck} size="sm" color="secondary" aria-hidden="true" />,
    },
    {
      id: "quick-inbox",
      group: "Quick actions",
      label: "Inbox",
      description: "Agent questions awaiting an answer",
      href: "/inbox",
      startContent: <Icon icon={Inbox} size="sm" color="secondary" aria-hidden="true" />,
      endContent:
        counts.inboxCount !== undefined && counts.inboxCount > 0 ? (
          <Badge label={counts.inboxCount > 99 ? "99+" : counts.inboxCount} variant="neutral" />
        ) : undefined,
    },
  );
  if (activeWorkspace !== null) {
    items.push({
      id: "quick-review-queue",
      group: "Quick actions",
      label:
        counts.reviewCount !== undefined && counts.reviewCount > 0
          ? `Open Review Queue (${counts.reviewCount} waiting)`
          : "Open Review Queue",
      description: "Triage agent work ready for review",
      href: `/workspaces/${activeWorkspace.id}/review`,
      startContent: <Icon icon={ListChecks} size="sm" color="secondary" aria-hidden="true" />,
    });
  }
  items.push(
    {
      id: "quick-notifications",
      group: "Quick actions",
      label: "Notifications",
      description: "Unread updates and mentions",
      href: "/notifications",
      startContent: <Icon icon={Bell} size="sm" color="secondary" aria-hidden="true" />,
      endContent:
        counts.unreadNotifications !== undefined && counts.unreadNotifications > 0 ? (
          <Badge
            label={counts.unreadNotifications > 99 ? "99+" : counts.unreadNotifications}
            variant="orange"
          />
        ) : undefined,
    },
    {
      id: "quick-workspaces",
      group: "Quick actions",
      label: "All workspaces",
      description: "Switch active workspace or create a shared space",
      href: "/",
      startContent: <Icon icon={LayoutGrid} size="sm" color="secondary" aria-hidden="true" />,
    },
  );

  for (const project of projects) {
    items.push({
      id: `jump-project-${project.id}`,
      group: activeWorkspace ? `Projects in ${activeWorkspace.name}` : "Projects",
      label: `${project.key} · ${project.name}`,
      description: formatProjectSummary(project),
      href: `/projects/${project.id}`,
      startContent: <Icon icon={FolderKanban} size="sm" color="secondary" aria-hidden="true" />,
      endContent:
        project.activeAgentCount > 0 ? (
          <StatusPill
            status="active_agent"
            label={`${project.activeAgentCount} working`}
            size="sm"
            hasIcon={false}
          />
        ) : undefined,
    });
  }

  for (const workspace of workspaces) {
    items.push({
      id: `jump-workspace-${workspace.id}`,
      group: "Workspaces",
      label: workspace.name,
      description: `${workspace.kind === "personal" ? "Personal" : "Shared"} · ${formatWorkspaceCounts(workspace)}`,
      href: `/workspaces/${workspace.id}`,
      workspaceIdToPersist: workspace.id,
      startContent: (
        <Icon
          icon={workspace.kind === "personal" ? User : Building2}
          size="sm"
          color="secondary"
          aria-hidden="true"
        />
      ),
      endContent:
        workspace.id === activeWorkspace?.id ? (
          <StatusPill status="active_agent" label="Active" size="sm" hasIcon={false} />
        ) : undefined,
    });
  }

  return items;
}

export function buildSearchResultItems(
  data: WorkspaceSearchResult,
  workspaceId: string,
  resolvers: SearchResultHrefResolvers = {},
): SearchPaletteItem[] {
  const items: SearchPaletteItem[] = [];
  const projectHref = resolvers.projectHref ?? ((p) => `/projects/${p.id}`);
  const issueHref = resolvers.issueHref ?? ((i) => `/issues/${i.id}`);
  const knowledgeHref = resolvers.knowledgeHref ?? ((k) => `/knowledge/${k.id}`);
  const agentsHref = resolvers.agentsHref ?? ((wsId) => `/workspaces/${wsId}?tab=agents`);

  for (const project of data.projects) {
    items.push({
      id: `res-project-${project.id}`,
      group: "Projects",
      label: `${project.key} · ${project.name}`,
      ...(project.description ? { description: project.description } : {}),
      href: projectHref(project),
      startContent: <Icon icon={FolderKanban} size="sm" color="secondary" aria-hidden="true" />,
    });
  }

  for (const issue of data.issues) {
    items.push({
      id: `res-issue-${issue.id}`,
      group: "Issues",
      label: `${issue.identifier} · ${issue.title}`,
      description: issue.projectName,
      href: issueHref(issue),
      endContent: (
        <Stack direction="horizontal" vAlign="center" gap={1.5}>
          {issue.priority !== "none" && <PriorityBadge priority={issue.priority} size="sm" />}
          <StatusPill status={issue.status} size="sm" hasIcon={false} />
        </Stack>
      ),
    });
  }

  for (const entry of data.knowledge) {
    const tagSummary = entry.tags.length > 0 ? ` · ${entry.tags.slice(0, 3).join(", ")}` : "";
    items.push({
      id: `res-knowledge-${entry.id}`,
      group: "Knowledge",
      label: entry.title,
      description: `${entry.projectName}${tagSummary}`,
      href: knowledgeHref(entry),
      startContent: <Icon icon={BookOpen} size="sm" color="secondary" aria-hidden="true" />,
    });
  }

  for (const agent of data.agents) {
    items.push({
      id: `res-agent-${agent.id}`,
      group: "Agents",
      label: agent.name,
      description: "Workspace agent",
      href: agentsHref(workspaceId),
      startContent: <AgentLogo name={agent.name} harness={agent.harness} size="sm" alt="" />,
    });
  }

  return items;
}

export function groupPaletteItems(
  items: readonly SearchPaletteItem[],
): Array<{ group: string; items: Array<{ item: SearchPaletteItem; flatIndex: number }> }> {
  const groups: Array<{
    group: string;
    items: Array<{ item: SearchPaletteItem; flatIndex: number }>;
  }> = [];
  const byName = new Map<string, Array<{ item: SearchPaletteItem; flatIndex: number }>>();
  items.forEach((item, flatIndex) => {
    let bucket = byName.get(item.group);
    if (bucket === undefined) {
      bucket = [];
      byName.set(item.group, bucket);
      groups.push({ group: item.group, items: bucket });
    }
    bucket.push({ item, flatIndex });
  });
  return groups;
}

const EMPTY_COUNTS: SearchPaletteCounts = {};
const EMPTY_PROJECTS: readonly SearchPaletteProject[] = [];
const EMPTY_WORKSPACES: readonly WorkspaceSummary[] = [];

export interface SearchPaletteProps {
  workspaces?: readonly WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  projects?: readonly SearchPaletteProject[];
  counts?: SearchPaletteCounts;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onQueryChange?: (debouncedQuery: string) => void;
  searchResults?: WorkspaceSearchResult | null;
  isLoading?: boolean;
  error?: string | Error | null;
  onRetry?: () => void;
  emptyItems?: readonly SearchPaletteItem[];
  resultItems?: readonly SearchPaletteItem[];
  storageKey?: string;
  onSelectItem?: (item: SearchPaletteItem) => void;
  onNavigate?: () => void;
  triggerLabel?: string;
}

export function SearchPalette({
  workspaces = EMPTY_WORKSPACES,
  activeWorkspace,
  projects = EMPTY_PROJECTS,
  counts = EMPTY_COUNTS,
  isOpen: controlledOpen,
  onOpenChange,
  onQueryChange,
  searchResults = null,
  isLoading = false,
  error = null,
  onRetry,
  emptyItems,
  resultItems,
  storageKey = LAST_WORKSPACE_STORAGE_KEY,
  onSelectItem,
  onNavigate,
  triggerLabel = "Search…",
}: SearchPaletteProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const debounceTimerRef = useRef<number | undefined>(undefined);
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());

  const isOpen = controlledOpen ?? uncontrolledOpen;
  const [prevControlledOpen, setPrevControlledOpen] = useState(isOpen);

  function clearDebounceTimer() {
    if (debounceTimerRef.current !== undefined) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = undefined;
    }
  }

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== undefined) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = undefined;
      }
    };
  }, []);

  if (isOpen !== prevControlledOpen) {
    setPrevControlledOpen(isOpen);
    if (!isOpen) {
      setInputValue("");
      setDebouncedQuery("");
      setActiveIndex(0);
    }
  }

  function resetPaletteState() {
    clearDebounceTimer();
    setInputValue("");
    setDebouncedQuery("");
    setActiveIndex(0);
    onQueryChange?.("");
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      resetPaletteState();
    }
    if (controlledOpen === undefined) {
      setUncontrolledOpen(open);
    }
    onOpenChange?.(open);
  }

  function handleInputChange(nextValue: string) {
    setInputValue(nextValue);
    setActiveIndex(0);
    clearDebounceTimer();
    const trimmed = nextValue.trim();
    if (trimmed.length === 0) {
      setDebouncedQuery("");
      onQueryChange?.("");
      return;
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = undefined;
      setDebouncedQuery(trimmed);
      onQueryChange?.(trimmed);
    }, SEARCH_DEBOUNCE_MS);
  }

  useAppShortcuts([
    {
      keys: "mod+k",
      allowInInputs: true,
      onPress: (event) => {
        event.preventDefault();
        handleOpenChange(!isOpen);
      },
    },
  ]);

  const trimmedInput = inputValue.trim();
  const isSearchMode = trimmedInput.length > 0;
  const isDebouncing = isSearchMode && trimmedInput !== debouncedQuery;
  const isSearching = isSearchMode && activeWorkspace !== null && (isDebouncing || isLoading);
  const errorMessage =
    error === null
      ? null
      : typeof error === "string"
        ? error
        : error.message || "Check your connection and try again.";

  const items: readonly SearchPaletteItem[] = !isOpen
    ? []
    : !isSearchMode
      ? (emptyItems ?? buildEmptySearchItems({ workspaces, activeWorkspace, projects, counts }))
      : activeWorkspace !== null && !isDebouncing && errorMessage === null && !isLoading
        ? (resultItems ??
          (searchResults !== null ? buildSearchResultItems(searchResults, activeWorkspace.id) : []))
        : [];

  const safeActiveIndex =
    items.length === 0 ? -1 : Math.min(Math.max(activeIndex, 0), items.length - 1);
  const grouped = groupPaletteItems(items);

  function activateItem(item: SearchPaletteItem) {
    if (item.workspaceIdToPersist !== undefined) {
      writeLastWorkspaceId(item.workspaceIdToPersist, storageKey);
    }
    handleOpenChange(false);
    onSelectItem?.(item);
    onNavigate?.();
  }

  function moveActive(delta: number) {
    if (items.length === 0) return;
    const next = (safeActiveIndex + delta + items.length) % items.length;
    setActiveIndex(next);
    const target = items[next];
    if (target !== undefined) {
      itemRefs.current.get(target.id)?.scrollIntoView({ block: "nearest" });
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (isImeEvent(event.nativeEvent)) {
      if (event.key === "Escape") event.stopPropagation();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === "Enter" && safeActiveIndex >= 0) {
      const target = items[safeActiveIndex];
      if (target !== undefined) {
        event.preventDefault();
        activateItem(target);
      }
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        width="100%"
        label={triggerLabel}
        aria-label="Search or jump to"
        icon={<Icon icon={Search} size="xsm" color="secondary" aria-hidden="true" />}
        endContent={<Kbd keys="mod+k" />}
        data-sidebar-search=""
        onClick={() => handleOpenChange(true)}
      />

      <OverlayDialog
        isOpen={isOpen}
        onOpenChange={handleOpenChange}
        purpose="info"
        title="Search"
        {...(isOpen
          ? {
              subtitle:
                activeWorkspace !== null
                  ? `Searching in ${activeWorkspace.name}`
                  : "Jump to pages or workspaces",
            }
          : {})}
        width="38rem"
        maxHeight="75dvh"
        contentLabel="Workspace search results"
        headerEndContent={<Kbd keys="escape" />}
        footer={
          <Stack
            direction="horizontal"
            vAlign="center"
            justify="between"
            gap={3}
            width="100%"
            wrap="wrap"
          >
            <Stack direction="horizontal" vAlign="center" gap={2} wrap="wrap">
              <Stack direction="horizontal" vAlign="center" gap={1}>
                <Kbd keys="up" />
                <Kbd keys="down" />
                <Text as="span" type="supporting" color="secondary">
                  Navigate
                </Text>
              </Stack>
              <Stack direction="horizontal" vAlign="center" gap={1}>
                <Kbd keys="enter" />
                <Text as="span" type="supporting" color="secondary">
                  Open
                </Text>
              </Stack>
            </Stack>
            <Stack direction="horizontal" vAlign="center" gap={1}>
              <Kbd keys="escape" />
              <Text as="span" type="supporting" color="secondary">
                Close
              </Text>
            </Stack>
          </Stack>
        }
      >
        <Stack gap={3} data-search-palette="">
          <TextInput
            label="Search issues, projects, knowledge, or agents"
            isLabelHidden
            id="command-palette-search"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            startIcon={Search}
            hasClear
            hasAutoFocus
            inputMode="search"
            enterKeyHint="go"
            autoComplete="off"
            placeholder="Search issues, projects, knowledge, or agents…"
            width="100%"
          />

          <Divider />

          {isSearchMode && activeWorkspace === null ? (
            <EmptyState
              isCompact
              heading="Select a workspace to search"
              description="Open or create a workspace to search its projects, issues, knowledge, and agents."
            />
          ) : isSearching ? (
            <LoadingRows rows={4} label="Searching workspace" hasLeading hasTrailing />
          ) : isSearchMode && errorMessage !== null ? (
            <FeedbackBanner
              status="error"
              role="alert"
              title="Could not search workspace"
              description={errorMessage}
              {...(onRetry !== undefined
                ? {
                    endContent: (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        label="Retry"
                        onClick={onRetry}
                      />
                    ),
                  }
                : {})}
            />
          ) : items.length === 0 ? (
            <EmptyState
              isCompact
              heading={isSearchMode ? `No results for "${debouncedQuery}"` : "Nothing to jump to"}
              description={
                isSearchMode
                  ? "Try a different issue key, title, knowledge term, or agent name."
                  : "Create a workspace or project to get started."
              }
            />
          ) : (
            <Stack gap={3} data-search-results="">
              {grouped.map(({ group, items: groupItems }) => (
                <Stack key={group} role="region" aria-label={group} gap={1}>
                  <Stack paddingInline={2}>
                    <Text as="span" type="supporting" weight="semibold" color="secondary">
                      {group.toUpperCase()}
                    </Text>
                  </Stack>
                  <Stack gap={0.5}>
                    {groupItems.map(({ item, flatIndex }) => {
                      const isActive = flatIndex === safeActiveIndex;
                      return (
                        <StackItem key={item.id}>
                          <Item
                            ref={(el) => {
                              if (el !== null) {
                                itemRefs.current.set(item.id, el);
                              } else {
                                itemRefs.current.delete(item.id);
                              }
                            }}
                            density="compact"
                            labelLines={1}
                            descriptionLines={1}
                            isHighlighted={isActive}
                            data-search-result-id={item.id}
                            data-search-active={isActive ? "true" : "false"}
                            startContent={item.startContent}
                            label={item.label}
                            description={item.description}
                            endContent={item.endContent}
                            onClick={() => activateItem(item)}
                          />
                        </StackItem>
                      );
                    })}
                  </Stack>
                </Stack>
              ))}
            </Stack>
          )}
        </Stack>
      </OverlayDialog>
    </>
  );
}
