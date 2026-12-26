import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Stack, StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { type FormEvent, useState } from "react";
import { AgentBadge } from "./AgentBadge.tsx";
import { FeedbackBanner } from "./FeedbackBanner.tsx";
import { StatusPill, type StatusPillKind } from "./StatusPill.tsx";
import { formatDateTime, formatDeadlineStatus, formatFullDateTime } from "./time.ts";

export type QuestionStatus = "open" | "paused" | "answered" | "fallback_used";

export interface QuestionItem {
  id: string;
  issueId: string;
  projectKey: string;
  issueNumber: number;
  issueTitle: string;
  status: QuestionStatus;
  question: string;
  proposedFallback: string;
  authorizedFallback: string | null;
  answer: string | null;
  followUp: string | null;
  responseDeadlineAt: string;
  answeredAt?: string | null;
  resolvedAt?: string | null;
  canAnswer?: boolean;
}

export interface QuestionAgentInfo {
  name: string;
  harness?: string | null | undefined;
}

const statusMeta: Record<QuestionStatus, { status: StatusPillKind; label: string }> = {
  open: { status: "needs_input", label: "Needs input" },
  paused: { status: "needs_input", label: "Paused" },
  answered: { status: "done", label: "Answered" },
  fallback_used: { status: "backlog", label: "Fallback used" },
};

export function isPendingQuestion(question: Pick<QuestionItem, "status">): boolean {
  return question.status === "open" || question.status === "paused";
}

function defaultQuestionIssueHref(question: QuestionItem): string {
  return `/issues/${question.issueId}?inspector=true`;
}

export interface QuestionDetailsProps {
  question: QuestionItem;
  nested?: boolean;
  nowMs?: number;
}

export function QuestionDetails({ question, nested = false, nowMs }: QuestionDetailsProps) {
  const deadline = question.responseDeadlineAt;
  const status = statusMeta[question.status];
  const pending = isPendingQuestion(question);
  const deadlineStatus = formatDeadlineStatus(deadline, nowMs);

  const details = (
    <Stack gap={2}>
      <Stack
        padding={nested ? 0 : 3}
        gap={1}
        {...(nested ? {} : { "data-inbox-fallback": pending ? "attention" : "resolved" })}
      >
        <Text
          as="span"
          type="supporting"
          size="xsm"
          weight="semibold"
          color={pending ? "inherit" : "secondary"}
          {...(pending && !nested ? { "data-inbox-fallback-label": "" } : {})}
        >
          {question.authorizedFallback === null
            ? pending
              ? "Plan B, if you don't weigh in"
              : "Proposed fallback"
            : "Fallback used"}
        </Text>
        <Text as="p" display="block" type="body" size="sm" color="primary">
          {question.authorizedFallback ?? question.proposedFallback}
        </Text>
      </Stack>
      {question.answer !== null && (
        <Stack gap={0.5}>
          <Text as="span" type="supporting" size="xsm" weight="semibold" color="secondary">
            Answer
          </Text>
          <Text
            as="p"
            display="block"
            type="body"
            size="sm"
            color="primary"
            data-question-answer=""
          >
            {question.answer}
          </Text>
        </Stack>
      )}
      {question.followUp !== null && (
        <Stack gap={0.5}>
          <Text as="span" type="supporting" size="xsm" weight="semibold" color="secondary">
            Follow-up
          </Text>
          <Text
            as="p"
            display="block"
            type="body"
            size="sm"
            color="primary"
            data-question-follow-up=""
          >
            {question.followUp}
          </Text>
        </Stack>
      )}
    </Stack>
  );

  return (
    <Stack gap={2}>
      <Stack direction="horizontal" gap={1.5} vAlign="center" justify="between" wrap="wrap">
        <Stack as="span" data-question-status={question.status}>
          <StatusPill status={status.status} label={status.label} size="sm" hasIcon={false} />
        </Stack>
        <Text type="supporting" size="xsm" color="secondary">
          <time dateTime={deadline} title={formatFullDateTime(deadline)}>
            {pending && deadlineStatus !== null
              ? deadlineStatus.label
              : `Deadline ${formatDateTime(deadline)}`}
          </time>
        </Text>
      </Stack>
      <Text
        as="p"
        display="block"
        type="body"
        size="sm"
        color="primary"
        weight="semibold"
        data-question-text=""
      >
        {question.question}
      </Text>
      {nested ? (
        <>
          <Divider />
          {details}
        </>
      ) : (
        details
      )}
    </Stack>
  );
}

export interface QuestionCardProps {
  question: QuestionItem;
  agent?: QuestionAgentInfo | null;
  defaultExpanded?: boolean;
  resolveIssueHref?: (question: QuestionItem) => string;
  onAnswer?: (answer: string, mode: "custom" | "fallback") => Promise<void> | void;
  nowMs?: number;
}

export function QuestionCard({
  question,
  agent = null,
  defaultExpanded = false,
  resolveIssueHref = defaultQuestionIssueHref,
  onAnswer,
  nowMs,
}: QuestionCardProps) {
  const pending = isPendingQuestion(question);
  const [composerOpen, setComposerOpen] = useState(defaultExpanded);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState<"custom" | "fallback" | null>(null);

  const agentName = agent?.name ?? "Agent";
  const deadline = question.responseDeadlineAt;
  const deadlineStatus = formatDeadlineStatus(deadline, nowMs);
  const deadlinePillLabel =
    deadlineStatus === null
      ? "Deadline set"
      : deadlineStatus.isExpired
        ? "Deadline passed"
        : deadlineStatus.label;

  async function submitAnswer(body: string, mode: "custom" | "fallback") {
    const trimmed = body.trim();
    if (trimmed === "" || submitting !== null || onAnswer === undefined) return;
    setSubmitting(mode);
    setError(undefined);
    try {
      await onAnswer(trimmed, mode);
      setAnswer("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not submit the answer. Please try again.",
      );
    } finally {
      setSubmitting(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitAnswer(answer, "custom");
  }

  if (!pending) {
    const meta = statusMeta[question.status];
    const resolvedAt = question.resolvedAt ?? question.answeredAt ?? question.responseDeadlineAt;
    return (
      <Stack as="li" data-question-id={question.id} data-inbox-card="resolved">
        <Card data-pending="false" padding={4}>
          <Stack gap={3}>
            <Stack direction="horizontal" gap={2} justify="between" vAlign="center" wrap="wrap">
              <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
                <Stack as="span" data-question-status={question.status}>
                  <StatusPill status={meta.status} label={meta.label} size="sm" hasIcon={false} />
                </Stack>
                {agent !== null && (
                  <AgentBadge harness={agent.harness} name={agent.name} size="sm" />
                )}
              </Stack>
              <Text type="supporting" size="xsm" color="secondary">
                <time dateTime={resolvedAt} title={formatFullDateTime(resolvedAt)}>
                  {formatDateTime(resolvedAt)}
                </time>
              </Text>
            </Stack>

            <Stack gap={1}>
              <Link href={resolveIssueHref(question)} color="primary" weight="semibold">
                <Stack as="span" direction="horizontal" gap={1.5} vAlign="center" wrap="wrap">
                  <Text as="span" type="code" size="xsm" color="secondary">
                    {question.projectKey}-{question.issueNumber}
                  </Text>
                  <Text as="span" type="body" size="sm" weight="semibold" color="primary">
                    {question.issueTitle}
                  </Text>
                </Stack>
              </Link>
              <Text
                as="p"
                display="block"
                type="body"
                size="sm"
                color="secondary"
                data-question-text=""
              >
                {question.question}
              </Text>
            </Stack>

            <Stack padding={3} gap={2} data-inbox-fallback="resolved">
              <Stack gap={0.5}>
                <Text as="span" type="supporting" size="xsm" weight="semibold" color="secondary">
                  {question.authorizedFallback === null ? "Proposed fallback" : "Fallback used"}
                </Text>
                <Text as="p" display="block" type="body" size="sm" color="primary">
                  {question.authorizedFallback ?? question.proposedFallback}
                </Text>
              </Stack>
              {question.answer !== null && (
                <Stack gap={0.5}>
                  <Text as="span" type="supporting" size="xsm" weight="semibold" color="secondary">
                    Answer
                  </Text>
                  <Text
                    as="p"
                    display="block"
                    type="body"
                    size="sm"
                    color="primary"
                    data-question-answer=""
                  >
                    {question.answer}
                  </Text>
                </Stack>
              )}
              {question.followUp !== null && (
                <Stack gap={0.5}>
                  <Text as="span" type="supporting" size="xsm" weight="semibold" color="secondary">
                    Follow-up
                  </Text>
                  <Text
                    as="p"
                    display="block"
                    type="body"
                    size="sm"
                    color="primary"
                    data-question-follow-up=""
                  >
                    {question.followUp}
                  </Text>
                </Stack>
              )}
            </Stack>
          </Stack>
        </Card>
      </Stack>
    );
  }

  const canAnswer = question.canAnswer !== false && onAnswer !== undefined;

  return (
    <Stack as="li" data-question-id={question.id} data-inbox-card="open">
      <Card data-pending="true" padding={4}>
        <Stack gap={3}>
          <Stack direction="horizontal" gap={2} justify="between" vAlign="center" wrap="wrap">
            <Stack
              as="span"
              direction="horizontal"
              gap={1.5}
              vAlign="center"
              wrap="wrap"
              data-inbox-agent-callout={defaultExpanded ? "focus" : "default"}
            >
              <AgentBadge harness={agent?.harness} name={agentName} size="sm" />
              <Text as="span" type="supporting" size="sm" weight="semibold" color="inherit">
                needs a call from you
              </Text>
              <Stack as="span" data-question-status={question.status}>
                {question.status === "paused" ? (
                  <StatusPill status="needs_input" label="Paused" size="sm" hasIcon={false} />
                ) : (
                  <Text as="span" type="supporting" size="2xs" color="secondary">
                    · Open
                  </Text>
                )}
              </Stack>
            </Stack>
            <Stack as="span" data-inbox-deadline="">
              <time dateTime={deadline} title={formatFullDateTime(deadline)}>
                <StatusPill
                  status={defaultExpanded || deadlineStatus?.isExpired ? "needs_input" : "backlog"}
                  label={deadlinePillLabel}
                  size="sm"
                  hasIcon={false}
                />
              </time>
            </Stack>
          </Stack>

          <Stack gap={1}>
            <Link href={resolveIssueHref(question)} color="primary" weight="semibold">
              <Heading level={3} color="inherit">
                {question.issueTitle}
              </Heading>
            </Link>
            <Text as="p" display="block" type="supporting" color="secondary" data-question-text="">
              <Text as="span" type="code" size="xsm" color="secondary">
                {question.projectKey}-{question.issueNumber}
              </Text>
              {` — ${question.question}`}
            </Text>
          </Stack>

          <Stack
            padding={3}
            gap={1}
            data-inbox-fallback={defaultExpanded ? "attention" : "resolved"}
          >
            <Text
              as="span"
              type="supporting"
              size="xsm"
              weight="semibold"
              color={defaultExpanded ? "inherit" : "secondary"}
              {...(defaultExpanded ? { "data-inbox-fallback-label": "" } : {})}
            >
              Plan B, if you don&apos;t weigh in
            </Text>
            <Text as="p" display="block" type="body" size="sm" color="primary">
              {question.proposedFallback}
            </Text>
          </Stack>

          {canAnswer ? (
            composerOpen ? (
              <form onSubmit={handleSubmit} aria-label="Answer agent question">
                <Stack gap={2}>
                  <Stack direction="horizontal" gap={2} vAlign="center" data-inbox-composer="">
                    <StackItem size="fill">
                      <TextInput
                        id={`answer-${question.id}`}
                        label="Answer"
                        isLabelHidden
                        placeholder={`Or tell ${agentName} what you'd prefer…`}
                        value={answer}
                        onChange={setAnswer}
                        isDisabled={submitting !== null}
                        width="100%"
                      />
                    </StackItem>
                    <StackItem>
                      <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          label="Go with Plan B"
                          isDisabled={submitting !== null}
                          isLoading={submitting === "fallback"}
                          onClick={() => void submitAnswer(question.proposedFallback, "fallback")}
                        />
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          label="Answer question"
                          isDisabled={submitting !== null || answer.trim() === ""}
                          isLoading={submitting === "custom"}
                        />
                      </Stack>
                    </StackItem>
                  </Stack>
                  {error !== undefined && (
                    <FeedbackBanner status="error" role="alert" title={error} />
                  )}
                </Stack>
              </form>
            ) : (
              <Stack gap={2}>
                <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    label="Go with Plan B"
                    isDisabled={submitting !== null}
                    isLoading={submitting === "fallback"}
                    onClick={() => void submitAnswer(question.proposedFallback, "fallback")}
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    label="Reply"
                    isDisabled={submitting !== null}
                    onClick={() => setComposerOpen(true)}
                  />
                </Stack>
                {error !== undefined && (
                  <FeedbackBanner status="error" role="alert" title={error} />
                )}
              </Stack>
            )
          ) : (
            <Text as="p" display="block" type="supporting" size="xsm" color="secondary">
              Only project contributors can answer this question.
            </Text>
          )}
        </Stack>
      </Card>
    </Stack>
  );
}
