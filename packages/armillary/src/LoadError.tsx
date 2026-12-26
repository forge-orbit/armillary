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

  if (resolvedStatus === 401) {
    return (
      <Stack gap={4}>
        <Heading level={1} color="inherit">
          {title}
        </Heading>
        <Text as="p" display="block" type="inherit" color="inherit" role="alert">
          Sign in to view this {noun}.
        </Text>
        <Text as="p" display="block" type="inherit" color="inherit">
          <Link href={signInHref}>Sign in</Link>
        </Text>
      </Stack>
    );
  }

  if (resolvedStatus === 404) {
    return (
      <Stack gap={4}>
        <Heading level={1} color="inherit">
          {title}
        </Heading>
        <Text as="p" display="block" type="inherit" color="inherit" role="alert">
          This {noun} does not exist or is not available to you.
        </Text>
        <Text as="p" display="block" type="inherit" color="inherit">
          <Link href={homeHref}>{homeLabel}</Link>
        </Text>
      </Stack>
    );
  }

  if (resolvedStatus === 403) {
    return (
      <Stack gap={4}>
        <Heading level={1} color="inherit">
          {title}
        </Heading>
        <Text as="p" display="block" type="inherit" color="inherit" role="alert">
          You do not have permission to view this {noun}.
        </Text>
        <Text as="p" display="block" type="inherit" color="inherit">
          <Link href={homeHref}>{homeLabel}</Link>
        </Text>
      </Stack>
    );
  }

  return (
    <Stack gap={4}>
      <Heading level={1} color="inherit">
        {title}
      </Heading>
      <Text as="p" display="block" type="inherit" color="inherit" role="alert">
        Could not load this {noun}. Check your connection and try again.
      </Text>
    </Stack>
  );
}
