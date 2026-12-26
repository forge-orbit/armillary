import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Selector } from "@astryxdesign/core/Selector";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useState } from "react";
import { FeedbackBanner } from "./FeedbackBanner.tsx";
import { type LabelItem, LabelPill } from "./LabelPill.tsx";

export interface IssueLabelsProps {
  attachedLabels: readonly LabelItem[];
  availableLabels?: readonly LabelItem[];
  canEdit?: boolean;
  onAttach?: (labelId: string) => Promise<void> | void;
  onDetach?: (labelId: string) => Promise<void> | void;
  isDisabled?: boolean;
  selectId?: string;
}

const EMPTY_LABELS: readonly LabelItem[] = [];

export function IssueLabels({
  attachedLabels,
  availableLabels = EMPTY_LABELS,
  canEdit = false,
  onAttach,
  onDetach,
  isDisabled = false,
  selectId = "issue-attach-label",
}: IssueLabelsProps) {
  const [selected, setSelected] = useState("");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const remaining = availableLabels.filter(
    (label) => !attachedLabels.some((attached) => attached.id === label.id),
  );
  const busy = saving || isDisabled;

  async function runAction(action: () => Promise<void> | void, fallbackMessage: string) {
    setSaving(true);
    setError(undefined);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fallbackMessage);
    } finally {
      setSaving(false);
    }
  }

  function handleAttach() {
    if (selected === "" || onAttach === undefined) return;
    void runAction(async () => {
      await onAttach(selected);
      setSelected("");
    }, "Could not attach the label.");
  }

  function handleDetach(labelId: string) {
    if (onDetach === undefined) return;
    void runAction(() => onDetach(labelId), "Could not detach the label.");
  }

  return (
    <Stack gap={2}>
      <Text type="supporting" weight="semibold" color="secondary">
        Labels
      </Text>
      {attachedLabels.length === 0 ? (
        <Text as="p" display="block" type="supporting" color="secondary">
          No labels
        </Text>
      ) : (
        <Stack as="ul" direction="horizontal" gap={1.5} wrap="wrap" width="100%">
          {attachedLabels.map((label) => (
            <Stack
              as="li"
              key={label.id}
              data-issue-label-id={label.id}
              direction="horizontal"
              gap={0.5}
              vAlign="center"
              wrap="wrap"
            >
              <LabelPill label={label} />
              {canEdit && onDetach !== undefined && (
                <IconButton
                  type="button"
                  label={`Remove ${label.name}`}
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon="close" size="xsm" />}
                  isDisabled={busy}
                  onClick={() => handleDetach(label.id)}
                />
              )}
            </Stack>
          ))}
        </Stack>
      )}
      {canEdit && onAttach !== undefined && remaining.length > 0 && (
        <Stack gap={2}>
          <Selector
            label="Attach label"
            id={selectId}
            size="sm"
            width="100%"
            value={selected}
            isDisabled={busy}
            onChange={setSelected}
            placeholder="Choose a label…"
            options={remaining.map((label) => ({ value: label.id, label: label.name }))}
          />
          <Stack hAlign="start">
            <Button
              type="button"
              label="Attach label"
              variant="secondary"
              size="sm"
              isDisabled={busy || selected === ""}
              onClick={handleAttach}
            />
          </Stack>
        </Stack>
      )}
      {error !== undefined && <FeedbackBanner status="error" role="alert" title={error} />}
    </Stack>
  );
}
