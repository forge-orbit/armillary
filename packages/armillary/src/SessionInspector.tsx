import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Section } from "@astryxdesign/core/Section";
import { Selector } from "@astryxdesign/core/Selector";
import { Stack } from "@astryxdesign/core/Stack";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { Check, Copy } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { AgentBadge } from "./AgentBadge.tsx";
import { FeedbackBanner } from "./FeedbackBanner.tsx";
import { HarnessBadge } from "./harness.tsx";
import { type PlanStep, PlanStepsList } from "./PlanStepsList.tsx";
import { QuestionDetails, type QuestionItem } from "./QuestionDetails.tsx";
import type { WorkSessionRunInfo, WorkSessionSummary } from "./SessionStatus.tsx";
import { StatusPill, type StatusPillKind } from "./StatusPill.tsx";
import { TelemetryFacts } from "./telemetry.tsx";
import { formatDateTime, formatFullDateTime } from "./time.ts";

export type ActivityDetailBlockV1 =
  | { version: 1; type: "key_value"; items: readonly { key: string; value: string }[] }
  | { version: 1; type: "table"; columns: readonly string[]; rows: readonly (readonly string[])[] }
  | { version: 1; type: "checklist"; items: readonly { label: string; checked: boolean }[] }
  | {
      version: 1;
      type: "test_results";
      passed: number;
      failed: number;
      skipped?: number;
      cases?: readonly {
        name: string;
        status: "passed" | "failed" | "skipped";
        message?: string;
      }[];
    };

export interface SessionActivityDetail {
  block?: ActivityDetailBlockV1 | undefined;
  [key: string]: unknown;
}

export interface SessionActivityItem {
  id: string;
  kind: string;
  summary: string;
  detail: SessionActivityDetail | null;
  createdAt: string;
}

export interface SessionInspectorSession extends WorkSessionSummary {
  progress: string;
  planSteps: readonly PlanStep[];
  inputTokens: number;
  outputTokens: number;
  costUsdMicros: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export function isActivityDetailBlockV1(value: unknown): value is ActivityDetailBlockV1 {
  if (!isRecord(value) || value.version !== 1) return false;
  switch (value.type) {
    case "key_value":
      return (
        Array.isArray(value.items) &&
        value.items.every(
          (item) =>
            isRecord(item) && typeof item.key === "string" && typeof item.value === "string",
        )
      );
    case "table":
      return (
        isStringArray(value.columns) &&
        Array.isArray(value.rows) &&
        value.rows.every((row) => isStringArray(row))
      );
    case "checklist":
      return (
        Array.isArray(value.items) &&
        value.items.every(
          (item) =>
            isRecord(item) && typeof item.label === "string" && typeof item.checked === "boolean",
        )
      );
    case "test_results": {
      if (!isNonNegativeInt(value.passed) || !isNonNegativeInt(value.failed)) return false;
      if (value.skipped !== undefined && !isNonNegativeInt(value.skipped)) return false;
      if (value.cases !== undefined) {
        if (!Array.isArray(value.cases)) return false;
        return value.cases.every(
          (item) =>
            isRecord(item) &&
            typeof item.name === "string" &&
            (item.status === "passed" || item.status === "failed" || item.status === "skipped") &&
            (item.message === undefined || typeof item.message === "string"),
        );
      }
      return true;
    }
    default:
      return false;
  }
}

export function sessionInspectorStatusPill(displayStatus: string): {
  status: StatusPillKind;
  label: string;
} {
  switch (displayStatus) {
    case "active":
      return { status: "active_agent", label: "Working" };
    case "stopping":
      return { status: "needs_input", label: "Stopping" };
    case "completed":
      return { status: "done", label: "Completed" };
    case "released":
      return { status: "cancelled", label: "Released" };
    case "expired":
      return { status: "backlog", label: "Expired" };
    default:
      return { status: "backlog", label: displayStatus };
  }
}

type BlockType = ActivityDetailBlockV1["type"];
type BlockRenderer = (block: ActivityDetailBlockV1) => ReactNode;

/* eslint-disable react/no-array-index-key -- position disambiguates repeated telemetry values */
const blockRenderers: Record<BlockType, BlockRenderer> = {
  key_value: (block) =>
    block.type === "key_value" ? (
      <Stack data-activity-block-kind="key_value">
        <MetadataList>
          {block.items.map((item, index) => (
            <MetadataListItem key={`${item.key}-${index}`} label={item.key}>
              {item.value}
            </MetadataListItem>
          ))}
        </MetadataList>
      </Stack>
    ) : null,
  table: (block) =>
    block.type === "table" ? (
      <Stack width="100%" maxWidth="100%" isScrollable>
        <Table data-activity-block-kind="table">
          <TableHeader>
            <TableRow>
              {block.columns.map((column, index) => (
                <TableHeaderCell key={`${column}-${index}`}>{column}</TableHeaderCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {block.rows.map((row, rowIndex) => (
              <TableRow key={`${row.join("|")}-${rowIndex}`}>
                {row.map((cell, cellIndex) => (
                  <TableCell key={`${cell}-${cellIndex}`}>{cell}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Stack>
    ) : null,
  checklist: (block) =>
    block.type === "checklist" ? (
      <Stack as="ul" data-activity-block-kind="checklist" gap={0.5}>
        {block.items.map((item, index) => (
          <Stack as="li" key={`${item.label}-${index}`} data-checked={String(item.checked)}>
            <Text type="inherit" color="inherit">
              {item.checked ? "✓" : "○"} {item.label}
            </Text>
          </Stack>
        ))}
      </Stack>
    ) : null,
  test_results: (block) =>
    block.type === "test_results" ? (
      <Stack gap={1} data-activity-block-kind="test_results">
        <Stack direction="horizontal" gap={1} wrap="wrap">
          <Badge variant="success" label={`${block.passed} passed`} />
          <Badge
            variant={block.failed > 0 ? "error" : "neutral"}
            label={`${block.failed} failed`}
          />
          {block.skipped !== undefined && (
            <Badge variant="neutral" label={`${block.skipped} skipped`} />
          )}
        </Stack>
        {block.cases !== undefined && block.cases.length > 0 && (
          <Stack as="ul" gap={0.5}>
            {block.cases.map((testCase, index) => (
              <Stack as="li" key={`${testCase.name}-${index}`} data-test-status={testCase.status}>
                <Stack gap={0.5}>
                  <Text type="inherit" color="inherit">
                    {testCase.name} — {testCase.status}
                  </Text>
                  {testCase.message !== undefined && (
                    <Text as="p" display="block" type="supporting" color="secondary">
                      {testCase.message}
                    </Text>
                  )}
                </Stack>
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>
    ) : null,
};
/* eslint-enable react/no-array-index-key */

function JsonFallback({ detail }: { detail: unknown }) {
  return (
    <Stack data-activity-block="json">
      <Collapsible
        defaultIsOpen={false}
        trigger={
          <Text type="body" weight="semibold">
            Raw activity detail (JSON)
          </Text>
        }
      >
        <Stack paddingBlockStart={1} data-activity-detail="">
          <CodeBlock
            code={JSON.stringify(detail, null, 2)}
            language="json"
            hasLanguageLabel={false}
            size="sm"
            width="100%"
            maxHeight={260}
          />
        </Stack>
      </Collapsible>
    </Stack>
  );
}

function renderDetail(detail: SessionActivityDetail | null): ReactNode {
  const candidate = detail?.block;
  if (isActivityDetailBlockV1(candidate)) {
    return (
      <Stack data-activity-block={candidate.type}>
        {blockRenderers[candidate.type](candidate)}
      </Stack>
    );
  }
  return <JsonFallback detail={detail} />;
}

function ShortId({
  value,
  label,
  onCopyId,
}: {
  value: string;
  label: string;
  onCopyId?: (value: string, label: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopyId?.(value, label);
      if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = undefined;
      }, 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Stack direction="horizontal" gap={1} vAlign="center" wrap="wrap">
      <Tooltip content={value}>
        <Code>{value.slice(0, 8)}</Code>
      </Tooltip>
      <IconButton
        type="button"
        variant="ghost"
        size="sm"
        label={copied ? `Copied ${label}` : `Copy ${label}`}
        tooltip={copied ? "Copied" : `Copy ${label}`}
        icon={<Icon icon={copied ? Check : Copy} />}
        onClick={() => void onCopy()}
      />
    </Stack>
  );
}

const EMPTY_SESSIONS: readonly SessionInspectorSession[] = [];
const EMPTY_ACTIVITIES: readonly SessionActivityItem[] = [];
const EMPTY_RUNS: Readonly<Record<string, WorkSessionRunInfo>> = {};

export interface SessionInspectorDetailsProps {
  sessions?: readonly SessionInspectorSession[];
  runsById?: Readonly<Record<string, WorkSessionRunInfo>>;
  selectedSessionId?: string | null;
  onSelectSessionId?: (sessionId: string) => void;
  activities?: readonly SessionActivityItem[];
  isLoadingSessions?: boolean;
  sessionsError?: string | null;
  isLoadingActivities?: boolean;
  activitiesError?: string | null;
  pendingQuestion?: QuestionItem | null;
  inboxHref?: string;
  canContribute?: boolean;
  compact?: boolean;
  liveStudioLink?: ReactNode;
  onCopyId?: (value: string, label: string) => void;
  renderAgentBadge?: (agent: { name: string; harness?: string | null | undefined }) => ReactNode;
  idPrefix?: string;
}

export function SessionInspectorDetails({
  sessions = EMPTY_SESSIONS,
  runsById = EMPTY_RUNS,
  selectedSessionId,
  onSelectSessionId,
  activities = EMPTY_ACTIVITIES,
  isLoadingSessions = false,
  sessionsError = null,
  isLoadingActivities = false,
  activitiesError = null,
  pendingQuestion = null,
  inboxHref = "/inbox",
  canContribute = false,
  compact = false,
  liveStudioLink,
  onCopyId,
  renderAgentBadge,
  idPrefix = "session-inspector",
}: SessionInspectorDetailsProps) {
  const [localPickedId, setLocalPickedId] = useState<string | null>(null);
  const pickedId = selectedSessionId !== undefined ? selectedSessionId : localPickedId;

  const selected =
    sessions.find((session) => session.id === pickedId) ??
    sessions.find((session) => session.status === "active") ??
    sessions[0];

  const run = selected === undefined ? undefined : runsById[selected.runId];
  const displayStatus =
    selected?.stopRequested && selected.status === "active" ? "stopping" : selected?.status;

  function handleSelectSession(sessionId: string) {
    if (selectedSessionId === undefined) {
      setLocalPickedId(sessionId);
    }
    onSelectSessionId?.(sessionId);
  }

  return (
    <Stack gap={3} paddingBlockStart={2}>
      {isLoadingSessions && (
        <Text as="p" display="block" type="supporting" role="status">
          Loading work sessions…
        </Text>
      )}
      {sessionsError !== null && (
        <FeedbackBanner status="error" role="alert" title={sessionsError} />
      )}
      {!isLoadingSessions && sessionsError === null && selected === undefined && (
        <Stack gap={2}>
          <Text as="p" display="block" type="supporting" color="secondary">
            No work sessions recorded for this issue.
          </Text>
          {liveStudioLink}
        </Stack>
      )}
      {selected !== undefined && (
        <>
          <Selector
            label="Work session"
            id={`${idPrefix}-select`}
            size="sm"
            value={selected.id}
            onChange={handleSelectSession}
            options={sessions.map((session) => ({
              value: session.id,
              label: `${session.status} · ${formatDateTime(session.createdAt)}`,
            }))}
          />
          <Stack direction="horizontal" gap={1.5} vAlign="center" justify="between" wrap="wrap">
            {renderAgentBadge !== undefined ? (
              renderAgentBadge({
                name: run?.agentName ?? "Agent work session",
                harness: run?.harness,
              })
            ) : (
              <AgentBadge harness={run?.harness} name={run?.agentName ?? "Agent"} size="sm" />
            )}
            {displayStatus !== undefined && (
              <Stack as="span" data-inspector-session-status={displayStatus}>
                <StatusPill {...sessionInspectorStatusPill(displayStatus)} size="sm" />
              </Stack>
            )}
          </Stack>
          {liveStudioLink}
          {selected.progress !== "" && (
            <Text as="p" display="block" type="supporting" color="secondary">
              {selected.progress}
            </Text>
          )}
          <PlanStepsList steps={selected.planSteps} headingLevel={3} variant="plain" />
          {pendingQuestion !== null && (
            <Section variant="muted" padding={3} data-pending="true">
              <Stack gap={2}>
                <QuestionDetails question={pendingQuestion} nested />
                {canContribute && (
                  <Link href={inboxHref} color="accent" hasUnderline>
                    Answer in Inbox
                  </Link>
                )}
              </Stack>
            </Section>
          )}
          <Divider />
          <MetadataList>
            <MetadataListItem label="Harness">
              <HarnessBadge harness={run?.harness} empty="Unknown" />
            </MetadataListItem>
            <MetadataListItem label="Model">{run?.model ?? "Unknown"}</MetadataListItem>
            <MetadataListItem label="Run">
              <ShortId
                value={selected.runId}
                label="run ID"
                {...(onCopyId !== undefined ? { onCopyId } : {})}
              />
            </MetadataListItem>
            <MetadataListItem label="Session">
              <ShortId
                value={selected.id}
                label="session ID"
                {...(onCopyId !== undefined ? { onCopyId } : {})}
              />
            </MetadataListItem>
            <TelemetryFacts
              inputTokens={selected.inputTokens}
              outputTokens={selected.outputTokens}
              costUsdMicros={selected.costUsdMicros}
            />
          </MetadataList>
          {!compact && (
            <>
              <Divider />
              <Heading level={3} color="inherit">
                Session activity
              </Heading>
              {isLoadingActivities && (
                <Text as="p" display="block" type="supporting" role="status">
                  Loading session activity…
                </Text>
              )}
              {activitiesError !== null && (
                <FeedbackBanner status="error" role="alert" title={activitiesError} />
              )}
              {!isLoadingActivities && activitiesError === null && activities.length === 0 ? (
                <Text as="p" display="block" type="supporting" color="secondary">
                  No activities recorded yet.
                </Text>
              ) : (
                <Stack as="ol" gap={2} data-activity-timeline="">
                  {activities.map((activity) => (
                    <Stack
                      as="li"
                      key={activity.id}
                      data-activity-id={activity.id}
                      data-activity-kind={activity.kind}
                    >
                      <Card padding={2}>
                        <Stack gap={1.5}>
                          <Stack
                            direction="horizontal"
                            gap={1.5}
                            justify="between"
                            vAlign="center"
                            wrap="wrap"
                          >
                            <Token label={activity.kind} color="gray" size="sm" />
                            <Text type="supporting" color="secondary">
                              <time
                                dateTime={activity.createdAt}
                                title={formatFullDateTime(activity.createdAt)}
                              >
                                {formatDateTime(activity.createdAt)}
                              </time>
                            </Text>
                          </Stack>
                          <Text as="p" display="block" type="body" data-activity-summary="">
                            {activity.summary}
                          </Text>
                          {activity.detail !== null && renderDetail(activity.detail)}
                        </Stack>
                      </Card>
                    </Stack>
                  ))}
                </Stack>
              )}
            </>
          )}
        </>
      )}
    </Stack>
  );
}

export interface SessionInspectorProps extends SessionInspectorDetailsProps {
  initialOpen?: boolean;
}

export function SessionInspector({ initialOpen = false, ...detailsProps }: SessionInspectorProps) {
  const panelId = useId();
  const [open, setOpen] = useState(initialOpen);

  return (
    <Stack gap={2} data-session-inspector="" aria-label="Session inspector">
      <Stack direction="horizontal" gap={2} wrap="wrap" justify="between" vAlign="center">
        <Heading level={2} color="inherit">
          Session inspector
        </Heading>
        <Button
          label={open ? "Hide session inspector" : "Show session inspector"}
          variant={open ? "ghost" : "secondary"}
          size="sm"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        />
      </Stack>
      <Stack id={panelId} hidden={!open}>
        <SessionInspectorDetails {...detailsProps} />
      </Stack>
    </Stack>
  );
}
