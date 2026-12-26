import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Selector } from "@astryxdesign/core/Selector";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useState } from "react";
import {
  type IssuePriority,
  PRIORITY_BADGE_LABELS,
  PRIORITY_BADGE_LEVELS,
} from "./PriorityBadge.tsx";

export const ISSUE_SORT_STEP = 65535;

export const PRIORITY_LABELS: Readonly<Record<IssuePriority, string>> = PRIORITY_BADGE_LABELS;

export function isIssuePriority(value: string): value is IssuePriority {
  return (PRIORITY_BADGE_LEVELS as readonly string[]).includes(value);
}

export function midpointWithinGroup(
  group: readonly { sortOrder: number }[],
  index: number,
  direction: "up" | "down",
): number | undefined {
  const delta = direction === "up" ? -1 : 1;
  const neighbour = group[index + delta];
  if (neighbour === undefined) return undefined;
  const beyond = group[index + 2 * delta];

  const beyondOrder = beyond?.sortOrder ?? neighbour.sortOrder + delta * ISSUE_SORT_STEP;

  if (beyond !== undefined && neighbour.sortOrder === beyond.sortOrder) {
    return direction === "up" ? neighbour.sortOrder - 1 : neighbour.sortOrder + 1;
  }

  return neighbour.sortOrder + (beyondOrder - neighbour.sortOrder) / 2;
}

export interface IssuePriorityControlsProps {
  issueId: string;
  priority: IssuePriority;
  onChangePriority: (priority: IssuePriority) => Promise<void> | void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMove?: (direction: "up" | "down") => Promise<void> | void;
  compact?: boolean;
  showReorder?: boolean;
  isDisabled?: boolean;
}

export function IssuePriorityControls({
  issueId,
  priority,
  onChangePriority,
  canMoveUp = false,
  canMoveDown = false,
  onMove,
  compact = false,
  showReorder = true,
  isDisabled = false,
}: IssuePriorityControlsProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const busy = saving || isDisabled;

  async function runAction(action: () => Promise<void> | void) {
    setSaving(true);
    setError(undefined);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the issue.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack
      direction={showReorder ? "horizontal" : "vertical"}
      gap={1}
      {...(showReorder
        ? { vAlign: compact ? ("center" as const) : ("end" as const) }
        : { width: "100%" })}
      data-issue-order-controls={issueId}
    >
      <Selector
        label="Priority"
        isLabelHidden={compact}
        id={`issue-priority-${issueId}`}
        data-issue-priority-select={issueId}
        size="sm"
        variant={compact ? "secondary" : "input"}
        width={compact ? "7.5rem" : "100%"}
        value={priority}
        isDisabled={busy}
        onChange={(value) => {
          if (isIssuePriority(value)) {
            void runAction(() => onChangePriority(value));
          }
        }}
        options={PRIORITY_BADGE_LEVELS.map((option) => ({
          value: option,
          label: PRIORITY_LABELS[option],
        }))}
      />
      {showReorder && (
        <Stack direction="horizontal" gap={0.5}>
          <IconButton
            type="button"
            size="sm"
            variant="ghost"
            isDisabled={busy || !canMoveUp || onMove === undefined}
            onClick={() => {
              if (onMove !== undefined) void runAction(() => onMove("up"));
            }}
            label="Move up"
            icon={<Icon icon="arrowUp" />}
          />
          <IconButton
            type="button"
            size="sm"
            variant="ghost"
            isDisabled={busy || !canMoveDown || onMove === undefined}
            onClick={() => {
              if (onMove !== undefined) void runAction(() => onMove("down"));
            }}
            label="Move down"
            icon={<Icon icon="arrowDown" />}
          />
        </Stack>
      )}
      {error !== undefined && (
        <Text type="supporting" color="inherit" role="alert">
          {error}
        </Text>
      )}
    </Stack>
  );
}
