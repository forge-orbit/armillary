import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";

export type ResourceKind =
  | "project"
  | "board"
  | "issue"
  | "knowledge"
  | "workspace"
  | "history"
  | "trash";

const labels: Record<ResourceKind, { title: string; noun: string }> = {
  project: { title: "Project", noun: "project" },
  board: { title: "Board", noun: "board" },
  issue: { title: "Issue", noun: "issue" },
  knowledge: { title: "Knowledge", noun: "knowledge entry" },
  workspace: { title: "Workspace", noun: "workspace" },
  history: { title: "History", noun: "history" },
  trash: { title: "Trash", noun: "trash" },
};

export function extractErrorStatus(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = Reflect.get(error, "status");
    if (typeof status === "number" && Number.isFinite(status)) return status;
  }
  return undefined;
}

export interface ResourceLoadErrorProps {
  resource: ResourceKind;
  error?: unknown;
  status?: number | undefined;
  signInHref?: string;
  homeHref?: string;
  homeLabel?: string;
}

export function ResourceLoadError({
  resource,
  error,
  status,
  signInHref = "/signin",
  homeHref = "/",
  homeLabel = "Go to your workspaces",
}: ResourceLoadErrorProps) {
  const { title, noun } = labels[resource];
  const resolvedStatus = status ?? extractErrorStatus(error);
  const content =
    resolvedStatus === 401
      ? { message: `Sign in to view this ${noun}.`, link: { href: signInHref, label: "Sign in" } }
      : resolvedStatus === 404
        ? {
            message: `This ${noun} does not exist or is not available to you.`,
            link: { href: homeHref, label: homeLabel },
          }
        : resolvedStatus === 403
          ? {
              message: `You do not have permission to view this ${noun}.`,
              link: { href: homeHref, label: homeLabel },
            }
          : { message: `Could not load this ${noun}. Check your connection and try again.` };

  return (
    <Stack gap={4}>
      <Heading level={1} color="inherit">
        {title}
      </Heading>
      <Text as="p" display="block" type="inherit" color="inherit" role="alert">
        {content.message}
      </Text>
      {content.link !== undefined && (
        <Text as="p" display="block" type="inherit" color="inherit">
          <Link href={content.link.href}>{content.link.label}</Link>
        </Text>
      )}
    </Stack>
  );
}
