import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Stack, StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Square } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useState } from "react";
import { AgentBadge } from "./AgentBadge.tsx";
import { FeedbackBanner } from "./FeedbackBanner.tsx";
import { TextField } from "./fields.tsx";
import { StatusPill, type StatusPillKind } from "./StatusPill.tsx";
import { formatDateTime, formatFullDateTime, relativeTime } from "./time.ts";

export type WorkSessionStatus = "active" | "completed" | "released" | "expired" | (string & {});

export interface WorkSessionSummary {
  id: string;
  runId: string;
  status: WorkSessionStatus;
  stopRequested: boolean;
  stopRequestedAt: string | null;
  stopReason: string | null;
  createdAt: string;
}

export interface WorkSessionRunInfo {
  id: string;
  agentName: string;
  harness?: string | null | undefined;
  model?: string | null | undefined;
}

export function sessionStatusToPill(status: string): { status: StatusPillKind; label: string } {
  switch (status) {
    case "active":
      return { status: "active_agent", label: "active" };
    case "stopping":
      return { status: "needs_input", label: "stopping" };
    case "completed":
      return { status: "done", label: "completed" };
    case "released":
      return { status: "cancelled", label: "released" };
    case "expired":
      return { status: "backlog", label: "expired" };
    default:
      return { status: "backlog", label: status };
  }
}

export interface SessionStatusProps {
  session: WorkSessionSummary | null | undefined;
  run?: WorkSessionRunInfo | null | undefined;
  canStop?: boolean;
  onRequestStop?: (reason: string) => Promise<void> | void;
  inputId?: string;
  renderAgentBadge?: (agent: { name: string; harness?: string | null | undefined }) => ReactNode;
}

export function SessionStatus({
  session,
  run = null,
  canStop = false,
  onRequestStop,
  inputId = "stop-reason",
  renderAgentBadge,
}: SessionStatusProps) {
  if (session === null || session === undefined) return null;

  const stopping = session.status === "active" && session.stopRequested;
  const status = stopping ? "stopping" : session.status;

  return (
    <Stack gap={3} data-session-id={session.id}>
      <Divider />
      <Stack gap={2}>
        <Stack direction="horizontal" gap={1.5} vAlign="center" justify="between" wrap="wrap">
          {run !== null && run !== undefined ? (
            renderAgentBadge !== undefined ? (
              renderAgentBadge({ name: run.agentName, harness: run.harness })
            ) : (
              <AgentBadge harness={run.harness} name={run.agentName} size="sm" />
            )
          ) : (
            <Text type="supporting" weight="semibold" color="primary">
              Work session
            </Text>
          )}
          <Stack as="span" data-session-status={status}>
            <StatusPill {...sessionStatusToPill(status)} size="sm" />
          </Stack>
        </Stack>
        {session.stopRequested && session.stopRequestedAt !== null && (
          <Text
            as="p"
            display="block"
            type="supporting"
            color="secondary"
            data-stop-requested-at={session.stopRequestedAt}
          >
            Stop requested{" "}
            <time
              dateTime={session.stopRequestedAt}
              title={formatFullDateTime(session.stopRequestedAt)}
            >
              {relativeTime(session.stopRequestedAt)} ({formatDateTime(session.stopRequestedAt)})
            </time>
            {session.stopReason !== null && <> · “{session.stopReason}”</>}
          </Text>
        )}
        {canStop && onRequestStop !== undefined && session.status === "active" && !stopping && (
          <StopAgentForm inputId={inputId} onRequestStop={onRequestStop} />
        )}
      </Stack>
    </Stack>
  );
}

function StopAgentForm({
  inputId,
  onRequestStop,
}: {
  inputId: string;
  onRequestStop: (reason: string) => Promise<void> | void;
}) {
  const [reason, setReason] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setConfirmOpen(true);
  }

  async function onConfirmStop() {
    setSubmitting(true);
    setError(undefined);
    try {
      await onRequestStop(reason);
      setReason("");
      setConfirmOpen(false);
    } catch (cause) {
      setConfirmOpen(false);
      setError(cause instanceof Error ? cause.message : "Could not request a stop.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form onSubmit={onSubmit}>
        <Stack gap={2}>
          <Stack direction="horizontal" gap={1.5} vAlign="end">
            <StackItem size="fill">
              <TextField
                label="Reason (optional)"
                id={inputId}
                htmlName="reason"
                value={reason}
                maxLength={2000}
                onChange={setReason}
                placeholder="Why should the agent stop?"
                size="sm"
                width="100%"
              />
            </StackItem>
            <IconButton
              type="submit"
              size="sm"
              isDisabled={submitting}
              isLoading={submitting}
              label="Stop agent"
              tooltip="Stop agent"
              icon={<Icon icon={Square} />}
              variant="destructive"
            />
          </Stack>
          {error !== undefined && <FeedbackBanner status="error" role="alert" title={error} />}
        </Stack>
      </form>
      <AlertDialog
        isOpen={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Stop active agent session?"
        description={
          reason.trim() === ""
            ? "The agent will be signalled to wrap up and release its claim on this issue."
            : `The agent will be signalled to stop with reason: “${reason.trim()}”.`
        }
        actionLabel="Stop agent"
        actionVariant="destructive"
        isActionLoading={submitting}
        onAction={() => void onConfirmStop()}
      />
    </>
  );
}
