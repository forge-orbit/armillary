import { Collapsible } from "@astryxdesign/core/Collapsible";
import { SideNavItem } from "@astryxdesign/core/SideNav";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useState } from "react";

export interface ProjectNavItem {
  id: string;
  name: string;
  activeAgentCount: number;
}

export type ProjectNavLeafSection = "board" | "issues" | "knowledge" | "settings";
export type ProjectNavSection = ProjectNavLeafSection | "other";

export function resolveProjectNavSection(
  projectId: string,
  pathname: string,
  tab?: string | null,
): ProjectNavSection | null {
  if (pathname === `/board/${projectId}`) return "board";
  if (pathname === `/projects/${projectId}`) {
    if (tab === "knowledge") return "knowledge";
    if (tab === "settings") return "settings";
    if (tab === undefined || tab === null || tab === "" || tab === "issues") return "issues";
    return "other";
  }
  if (
    pathname.startsWith(`/projects/${projectId}/`) ||
    pathname === `/history/project/${projectId}` ||
    pathname === `/trash/${projectId}`
  ) {
    return "other";
  }
  return null;
}

function defaultProjectHref(project: ProjectNavItem, section: ProjectNavLeafSection): string {
  const routes: Record<ProjectNavLeafSection, string> = {
    board: `/board/${project.id}`,
    issues: `/projects/${project.id}`,
    knowledge: `/projects/${project.id}?tab=knowledge`,
    settings: `/projects/${project.id}?tab=settings`,
  };
  return routes[section];
}

export interface ProjectNavProps {
  project: ProjectNavItem;
  activeSection?: ProjectNavSection | null;
  canSeeSettings?: boolean;
  defaultOpen?: boolean;
  resolveHref?: (project: ProjectNavItem, section: ProjectNavLeafSection) => string;
  onSelectSection?: (section: ProjectNavLeafSection, href: string) => void;
  onNavigate?: () => void;
}

export function ProjectNav({
  project,
  activeSection = null,
  canSeeSettings = false,
  defaultOpen = false,
  resolveHref = defaultProjectHref,
  onSelectSection,
  onNavigate,
}: ProjectNavProps) {
  const isProjectActive = activeSection !== null;
  const [isOpen, setIsOpen] = useState(defaultOpen || isProjectActive);
  const hasActiveAgent = project.activeAgentCount > 0;

  function makeClickHandler(section: ProjectNavLeafSection, href: string) {
    if (onSelectSection === undefined && onNavigate === undefined) return {};
    return {
      onClick: () => {
        onSelectSection?.(section, href);
        onNavigate?.();
      },
    };
  }

  const sections: readonly { readonly id: ProjectNavLeafSection; readonly label: string }[] = [
    { id: "board", label: "Board" },
    { id: "issues", label: "Issues" },
    { id: "knowledge", label: "Knowledge" },
    ...(canSeeSettings ? [{ id: "settings" as const, label: "Settings" }] : []),
  ];

  return (
    <Stack gap={0.5} data-project-nav={project.id}>
      <Collapsible
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        trigger={
          <Stack
            direction="horizontal"
            vAlign="center"
            gap={1.5}
            width="100%"
            paddingBlock={1}
            paddingInline={0}
            data-project-nav-trigger=""
            data-active={isProjectActive ? "true" : "false"}
          >
            <Stack
              as="span"
              data-project-nav-dot={hasActiveAgent ? "active" : "idle"}
              aria-hidden="true"
            />
            <Text
              as="span"
              type="body"
              size="sm"
              weight={isProjectActive ? "semibold" : "medium"}
              color={isProjectActive ? "primary" : "secondary"}
              maxLines={1}
            >
              {project.name}
            </Text>
          </Stack>
        }
      >
        <Stack gap={0} paddingInlineStart={4} data-project-nav-children="">
          {sections.map(({ id, label }) => {
            const href = resolveHref(project, id);
            return (
              <SideNavItem
                key={id}
                label={label}
                href={href}
                isSelected={activeSection === id}
                size="sm"
                {...makeClickHandler(id, href)}
              />
            );
          })}
        </Stack>
      </Collapsible>
    </Stack>
  );
}
