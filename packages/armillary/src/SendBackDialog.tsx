import { FormLayout } from "@astryxdesign/core/FormLayout";
import { TextArea } from "@astryxdesign/core/TextArea";
import type { FormEvent } from "react";
import { useState } from "react";
import { FeedbackBanner } from "./FeedbackBanner.tsx";
import { OverlayDialog, OverlayDialogActions } from "./Overlay.tsx";

/**
 * Subtitle copy explaining that sending a review issue back always returns it
 * to Todo rather than In Progress.
 */
export function sendBackDialogSubtitle(agentName?: string): string {
  const trimmed = agentName?.trim() ?? "";
  if (trimmed !== "") {
    return `Tell ${trimmed} what needs to change before this issue moves back to Todo.`;
  }
  return "Explain what needs to change before this issue moves back to Todo.";
}

export interface SendBackDialogIssue {
  id: string;
  identifier: string;
}

export interface SendBackDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  issue: SendBackDialogIssue;
  /** Optional agent name referenced in the helper subtitle. */
  agentName?: string | undefined;
  /** Called with the trimmed feedback comment when the user confirms. */
  onSendBack: (feedback: string) => Promise<void> | void;
}

/**
 * Centered send-back dialog that collects required feedback before moving an
 * issue from Review back to Todo. Guards dirty drafts with `OverlayDialog`'s
 * inline discard confirmation bar and surfaces submission errors inline.
 */
export function SendBackDialog({
  isOpen,
  onOpenChange,
  issue,
  agentName,
  onSendBack,
}: SendBackDialogProps) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [prevKey, setPrevKey] = useState(`${issue.id}:${String(isOpen)}`);

  const currentKey = `${issue.id}:${String(isOpen)}`;
  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    if (!isOpen || !prevKey.startsWith(`${issue.id}:`)) {
      setBody("");
      setError(undefined);
    }
  }

  const formId = `send-back-issue-form-${issue.id}`;
  const trimmed = body.trim();
  const isDirty = trimmed.length > 0;

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setBody("");
      setError(undefined);
    }
    onOpenChange(nextOpen);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (trimmed === "") {
      setError("Write a comment explaining what should change.");
      return;
    }

    setSubmitting(true);
    setError(undefined);
    try {
      await onSendBack(trimmed);
      setBody("");
      setError(undefined);
      onOpenChange(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send the issue back.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <OverlayDialog
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      purpose="form"
      title={`Send ${issue.identifier} back for changes`}
      subtitle={sendBackDialogSubtitle(agentName)}
      width="30rem"
      isDirty={isDirty}
      discardTitle="Discard send-back feedback?"
      discardDescription="Your feedback comment has not been submitted yet."
      contentLabel="Send back issue form"
      footer={
        <OverlayDialogActions
          confirmLabel="Send back"
          confirmType="submit"
          confirmForm={formId}
          isConfirmLoading={submitting}
          isConfirmDisabled={submitting || trimmed === ""}
        />
      }
    >
      <form id={formId} onSubmit={(event) => void onSubmit(event)} data-send-back-form="">
        <FormLayout>
          <TextArea
            label="Feedback"
            id={`send-back-body-${issue.id}`}
            htmlName="body"
            value={body}
            onChange={(value) => {
              setBody(value);
              if (error !== undefined) setError(undefined);
            }}
            isRequired
            maxLength={20_000}
            rows={5}
            placeholder="e.g. Dark mode screenshot is clipped at bottom…"
            description="Posted as a comment as this issue moves from Review back to Todo."
            width="100%"
            isDisabled={submitting}
            {...(error !== undefined ? { status: { type: "error" as const } } : {})}
          />
          {error !== undefined && (
            <FeedbackBanner
              status="error"
              role="alert"
              title="Could not send back issue"
              description={error}
            />
          )}
        </FormLayout>
      </form>
    </OverlayDialog>
  );
}
