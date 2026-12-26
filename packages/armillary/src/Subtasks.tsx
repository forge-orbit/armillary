import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import type { FormEvent } from "react";
import { useState } from "react";
import { TextField } from "./fields.tsx";
import { type IssueStatus, StatusPill } from "./StatusPill.tsx";

export interface SubtaskItem {
  id: string;
  identifier: string;
  title: string;
  status: IssueStatus;
  parentIssueId: string | null;
}

export function subtasksOf<T extends SubtaskItem>(issues: readonly T[], parentId: string): T[] {
  return issues.filter((issue) => issue.parentIssueId === parentId);
}

export function completedSubtaskCount(subtasks: readonly Pick<SubtaskItem, "status">[]): number {
  return subtasks.filter((issue) => issue.status === "done" || issue.status === "cancelled").length;
}

function defaultIssueHref(item: SubtaskItem): string {
  return `#issue-${item.id}`;
}

export interface SubtasksProps {
  issue: Pick<SubtaskItem, "id" | "parentIssueId">;
  issues: readonly SubtaskItem[];
  canContribute?: boolean;
  onCreateSubtask?: (title: string) => Promise<void> | void;
  resolveIssueHref?: (issue: SubtaskItem) => string;
  inputId?: string;
}

export function Subtasks({
  issue,
  issues,
  canContribute = false,
  onCreateSubtask,
  resolveIssueHref = defaultIssueHref,
  inputId = "new-subtask-title",
}: SubtasksProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const subtasks = subtasksOf(issues, issue.id);
  const completed = completedSubtaskCount(subtasks);
  const parent =
    issue.parentIssueId === null ? undefined : issues.find((i) => i.id === issue.parentIssueId);

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || onCreateSubtask === undefined) return;
    const trimmed = title.trim();
    if (trimmed === "") return;
    setSaving(true);
    setError(undefined);
    try {
      await onCreateSubtask(trimmed);
      setTitle("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the subtask.");
    } finally {
      setSaving(false);
    }
  }

  const isSubtask = issue.parentIssueId !== null;

  return (
    <Stack gap={4} data-subtasks-section="">
      <Divider />
      <Stack gap={3}>
        {isSubtask && (
          <Heading level={2} color="inherit">
            Subtasks
          </Heading>
        )}
        {isSubtask ? (
          parent !== undefined ? (
            <Text as="p" display="block" type="supporting" color="secondary">
              Subtask of{" "}
              <Link href={resolveIssueHref(parent)}>
                {parent.identifier} {parent.title}
              </Link>
            </Text>
          ) : (
            <Text as="p" display="block" type="supporting" color="secondary">
              Subtask of another issue.
            </Text>
          )
        ) : (
          <>
            <Stack direction="horizontal" justify="between" vAlign="center" gap={2} wrap="wrap">
              <Heading level={2} color="inherit">
                Subtasks
              </Heading>
              <Token
                label={`${completed} of ${subtasks.length} complete`}
                color={subtasks.length > 0 && completed === subtasks.length ? "green" : "gray"}
                size="sm"
                data-subtask-count={String(subtasks.length)}
                data-completed-subtask-count={String(completed)}
              />
            </Stack>
            {subtasks.length > 0 && (
              <ProgressBar
                label="Subtask progress"
                isLabelHidden
                value={(completed / subtasks.length) * 100}
                variant="success"
              />
            )}
            {subtasks.length === 0 ? (
              <Text as="p" display="block" type="supporting" color="secondary">
                No subtasks yet.
              </Text>
            ) : (
              <Stack as="ul" gap={2}>
                {subtasks.map((subtask) => (
                  <Stack
                    as="li"
                    key={subtask.id}
                    data-subtask-id={subtask.id}
                    data-subtask-status={subtask.status}
                  >
                    <Card variant="muted" padding={2}>
                      <Stack
                        direction="horizontal"
                        justify="between"
                        vAlign="center"
                        gap={2}
                        wrap="wrap"
                      >
                        <Stack direction="horizontal" gap={1.5} vAlign="center" wrap="wrap">
                          <Text as="span" type="code" color="secondary">
                            {subtask.identifier}
                          </Text>
                          <Link href={resolveIssueHref(subtask)} color="primary" weight="medium">
                            {subtask.title}
                          </Link>
                        </Stack>
                        <StatusPill status={subtask.status} size="sm" />
                      </Stack>
                    </Card>
                  </Stack>
                ))}
              </Stack>
            )}
            {canContribute && onCreateSubtask !== undefined && (
              <form onSubmit={(event) => void onCreate(event)}>
                <Stack direction="horizontal" gap={2} vAlign="end" wrap="wrap">
                  <TextField
                    label="Subtask name"
                    id={inputId}
                    htmlName="title"
                    value={title}
                    onChange={setTitle}
                    maxLength={200}
                    placeholder="Add a subtask…"
                    width="min(100%, 24rem)"
                    required
                  />
                  <Button
                    type="submit"
                    size="sm"
                    label="Create subtask"
                    variant="secondary"
                    isDisabled={saving}
                    isLoading={saving}
                  />
                </Stack>
              </form>
            )}
            {error !== undefined && <Banner status="error" role="alert" title={error} />}
          </>
        )}
      </Stack>
    </Stack>
  );
}
