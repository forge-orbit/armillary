import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList } from "@astryxdesign/core/MetadataList";
import { Section } from "@astryxdesign/core/Section";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import {
  ActorAvatar,
  AgentAvatar,
  AppearancePicker,
  CurrentPasswordField,
  DenseRow,
  DenseRowList,
  EmptyState,
  FeedbackBanner,
  HarnessBadge,
  HarnessLogo,
  HumanAvatar,
  KeyboardShortcutsDialog,
  LoadingRows,
  Markdown,
  OverlayDialog,
  OverlayDialogActions,
  OverlayDrawer,
  PageFrame,
  PageHeader,
  PlanStepsList,
  PRIORITY_BADGE_LEVELS,
  PriorityBadge,
  STATUS_PILL_KINDS,
  StatusPill,
  TelemetryFacts,
  TelemetryInline,
  TextAreaField,
  TextField,
  ToastActionButton,
  formatDeadlineStatus,
  relativeTime,
  resolveHarnessKind,
} from "@forge-orbit/armillary";
import { Inbox, Keyboard, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

const SAMPLE_STEPS = [
  {
    title: "Extract Armillary theme tokens",
    status: "done" as const,
  },
  {
    title:
      "Decouple Markdown and Mermaid rendering from TanStack Query while wrapping long step descriptions cleanly on narrow mobile panels",
    status: "now" as const,
  },
  {
    title: "Verify Mermaid diagrams across light and dark appearances",
    status: "next" as const,
  },
];

const SAMPLE_MARKDOWN = `### Release note summary

See ARM-8 and @codex for the extraction checklist, or review the very long reference link at https://github.com/forge-orbit/armillary/issues/8?tab=overview&view=expanded-verification-checklist.

![blocked external hotlink](https://evil.example/tracker.png)

\`\`\`ts
export const themeSlug = "armillary";
\`\`\`

| Package | Role | Coupling |
| --- | --- | --- |
| @forge-orbit/armillary-theme | Astryx theme and CSS tokens | Zero app deps |
| @forge-orbit/armillary | Reusable UI primitives | Router & data agnostic |

- [x] Theme contrast verified (WCAG AA)
- [ ] Domain components (Tickets 06 & 07)

\`\`\`mermaid
flowchart LR
  A["Astryx"] --> T["armillary-theme"]
  A --> C["armillary"]
  T --> C
  C --> P["Preview"]
\`\`\`
`;

const SAMPLE_ISSUES = [
  {
    id: "00000000-0000-4000-8000-000000000008",
    number: 8,
    identifier: "ARM-8",
    title: "Extract Orrery theme and reusable Armillary components",
  },
];

const SAMPLE_MENTIONS = [
  {
    type: "agent" as const,
    id: "agent-codex",
    slug: "codex",
    name: "Codex Worker",
    avatarUrl: null,
  },
  {
    type: "human" as const,
    id: "human-ada",
    handle: "ada",
    email: "ada@example.com",
    displayName: "Ada Lovelace",
    avatarUrl: null,
  },
];

const SAMPLE_HARNESSES = [
  "claude-code",
  "codex",
  "opencode",
  "gemini",
  "cursor",
  "hermes",
  "custom-harness",
] as const;

export function PreviewApp() {
  const showToast = useToast();
  const [nowMs] = useState(() => Date.now());
  const [sampleInput, setSampleInput] = useState("armillary-theme");
  const [secondInput, setSecondInput] = useState("--armillary-agent");
  const [samplePassword, setSamplePassword] = useState("hunter2");
  const [sampleNotes, setSampleNotes] = useState(
    "Keep reusable structure inside Armillary; keep routing and data fetching in the Consumer.",
  );
  const [cleanDialogOpen, setCleanDialogOpen] = useState(false);
  const [dirtyDialogOpen, setDirtyDialogOpen] = useState(false);
  const [isDialogDirty, setIsDialogDirty] = useState(true);
  const [dialogTitle, setDialogTitle] = useState("Extract overlays");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const twoHoursAgo = new Date(nowMs - 2 * 60 * 60 * 1000).toISOString();
  const inThreeHours = new Date(nowMs + 3 * 60 * 60 * 1000).toISOString();
  const deadline = formatDeadlineStatus(inThreeHours, nowMs);

  function triggerToast() {
    showToast({
      type: "info",
      body: "Preview toast triggered. Actions use ToastActionButton instead of raw Link.",
      endContent: (
        <ToastActionButton
          label="Dismiss note"
          onClick={() => {
            showToast({ type: "info", body: "Toast action invoked." });
          }}
        />
      ),
    });
  }

  return (
    <PageFrame as="main" width="detail" gap={6} paddingBlock={6}>
      <PageHeader
        breadcrumbs={[
          <Link key="org" href="#top">
            Forge Orbit
          </Link>,
          <Link key="repo" href="#top">
            Armillary
          </Link>,
          <Text key="current" as="span" type="inherit" color="secondary">
            Primitives Preview
          </Text>,
        ]}
        title="Armillary Preview"
        badge="v0.1.0"
        statusToken={<StatusPill status="active_agent" label="Ticket 05" />}
        subtitle="Showcasing layout, status, feedback, overlays, form fields, identity, telemetry, and formatting Armillary Components."
        hasDivider
        actions={
          <>
            <AppearancePicker />
            <Button
              label="Trigger toast"
              variant="primary"
              data-preview-action=""
              onClick={triggerToast}
            />
          </>
        }
      />

      <Section>
        <Stack gap={3}>
          <Heading level={2}>Status pills &amp; priority badges</Heading>
          <Card padding={4}>
            <Stack gap={3}>
              <Stack direction="horizontal" gap={2} wrap="wrap" align="center">
                {STATUS_PILL_KINDS.map((status) => (
                  <StatusPill key={status} status={status} />
                ))}
              </Stack>
              <Stack direction="horizontal" gap={2} wrap="wrap" align="center">
                {STATUS_PILL_KINDS.slice(0, 4).map((status) => (
                  <StatusPill key={`md-${status}`} status={status} size="md" />
                ))}
                <StatusPill
                  status="needs_input"
                  label="Needs input · waiting for architecture sign-off"
                />
              </Stack>
              <Divider />
              <Stack direction="horizontal" gap={2} wrap="wrap" align="center">
                {PRIORITY_BADGE_LEVELS.map((priority) => (
                  <PriorityBadge key={priority} priority={priority} />
                ))}
                {PRIORITY_BADGE_LEVELS.map((priority) => (
                  <PriorityBadge key={`md-${priority}`} priority={priority} size="md" />
                ))}
              </Stack>
            </Stack>
          </Card>
        </Stack>
      </Section>

      <Section>
        <Stack gap={3}>
          <Heading level={2}>Feedback banners, empty &amp; loading states</Heading>
          <Stack gap={2}>
            <FeedbackBanner
              status="info"
              title="Monochrome info surface"
              description="Info banners scope Astryx semantic tokens to neutral ink and recessed surfaces."
              endContent={
                <Button
                  label="Show toast"
                  variant="secondary"
                  data-preview-action=""
                  onClick={triggerToast}
                />
              }
            />
            <FeedbackBanner
              status="warning"
              title="Long stress URL wrapping check"
              description="https://github.com/forge-orbit/armillary/issues/8/comments#issuecomment-very-long-identifier-without-spaces"
            />
            <FeedbackBanner
              status="error"
              title="Validation error"
              description="A required field failed validation."
            />
            <FeedbackBanner
              status="success"
              title="Checks passed"
              description="All purity and WCAG AA contrast checks succeeded."
            />
          </Stack>
          <Card padding={4}>
            <Stack gap={4}>
              <EmptyState
                icon={<Icon icon={Inbox} size="md" color="secondary" />}
                heading="No pending review items"
                description="When work is handed back for review, it appears here."
                action={
                  <Button
                    label="Refresh list"
                    variant="secondary"
                    data-preview-action=""
                    onClick={triggerToast}
                  />
                }
              />
              <Divider />
              <LoadingRows rows={3} label="Loading sample rows" />
            </Stack>
          </Card>
        </Stack>
      </Section>

      <Section>
        <Stack gap={3}>
          <Heading level={2}>Dense rows</Heading>
          <DenseRowList label="Sample dense rows" hasOuterBorder>
            <DenseRow
              isInteractive
              leading={<StatusPill status="review" />}
              title="ARM-8 · Extract form fields, identity, telemetry, time, and mentions"
              description={`Updated ${relativeTime(twoHoursAgo, nowMs)} · ${deadline?.label ?? ""}`}
              meta={<PriorityBadge priority="high" />}
              trailing={
                <Button
                  label="Inspect"
                  variant="secondary"
                  data-preview-action=""
                  onClick={triggerToast}
                />
              }
            />
            <DenseRow
              isAttention
              leading={<StatusPill status="needs_input" />}
              title="StressIdentifierWithoutSpaces_2026_12_26_ArmillaryThemeTokenExtractionVerificationRecord"
              description="https://example.com/very/long/nested/path/that/must/wrap/cleanly/on-320px-screens"
              meta={<PriorityBadge priority="urgent" />}
              trailing={
                <Button
                  label="Review"
                  variant="secondary"
                  data-preview-action=""
                  onClick={triggerToast}
                />
              }
            />
          </DenseRowList>
          <PlanStepsList steps={SAMPLE_STEPS} heading="Extraction plan" variant="card" />
          <PlanStepsList steps={[]} emptyText="No active plan steps yet." variant="card" />
        </Stack>
      </Section>

      <Section>
        <Stack gap={3}>
          <Heading level={2}>Overlays &amp; dirty-form protection</Heading>
          <Card padding={4}>
            <Stack direction="horizontal" gap={2} wrap="wrap" align="center">
              <Button
                label="Open clean dialog"
                variant="secondary"
                data-preview-action=""
                onClick={() => setCleanDialogOpen(true)}
              />
              <Button
                label="Open dirty dialog"
                variant="secondary"
                data-preview-action=""
                onClick={() => {
                  setIsDialogDirty(true);
                  setDirtyDialogOpen(true);
                }}
              />
              <Button
                label="Open drawer"
                variant="secondary"
                icon={<Icon icon={SlidersHorizontal} size="sm" color="inherit" />}
                data-preview-action=""
                onClick={() => setDrawerOpen(true)}
              />
              <Button
                label="Keyboard shortcuts (?)"
                variant="secondary"
                icon={<Icon icon={Keyboard} size="sm" color="inherit" />}
                data-preview-action=""
                onClick={() => setShortcutsOpen(true)}
              />
            </Stack>
          </Card>
        </Stack>
      </Section>

      <Section>
        <Stack gap={3}>
          <Heading level={2}>Form fields</Heading>
          <Card padding={4}>
            <Stack gap={3}>
              <TextField
                label="Theme slug"
                value={sampleInput}
                onChange={setSampleInput}
                description="Single-line inputs match the 2rem control height on desktop."
                data-preview-control=""
              />
              <TextField
                label="Token reference"
                value={secondInput}
                onChange={setSecondInput}
                isReadOnly
                data-preview-control=""
              />
              <TextField
                label="Invalid identifier"
                value="bad value"
                onChange={() => {}}
                status={{ type: "error", message: "Use lowercase kebab-case without spaces." }}
                data-preview-control=""
              />
              <CurrentPasswordField
                value={samplePassword}
                onChange={setSamplePassword}
                label="Current password"
                data-preview-control=""
              />
              <TextAreaField
                label="Notes"
                value={sampleNotes}
                onChange={setSampleNotes}
                description="Supports multi-line wrapping with consistent Armillary focus rings."
              />
            </Stack>
          </Card>
        </Stack>
      </Section>

      <Section>
        <Stack gap={3}>
          <Heading level={2}>Identity, telemetry &amp; time</Heading>
          <Card padding={4}>
            <Stack gap={4}>
              <Stack direction="horizontal" gap={3} wrap="wrap" align="center">
                <HumanAvatar name="Ada Lovelace" avatarUrl={null} size="sm" />
                <ActorAvatar
                  actor={{ humanId: "h1", displayName: "Grace Hopper", avatarUrl: null }}
                />
                <ActorAvatar actor={{ agentId: "a1", displayName: "Codex Worker" }} />
                <AgentAvatar name="Claude Reviewer" harness="claude-code" size={24} />
              </Stack>
              <Stack direction="horizontal" gap={3} wrap="wrap" align="center">
                {SAMPLE_HARNESSES.map((harness) => {
                  const kind = resolveHarnessKind(harness);
                  return kind ? <HarnessLogo key={harness} kind={kind} size={20} /> : null;
                })}
              </Stack>
              <Stack direction="horizontal" gap={2} wrap="wrap" align="center">
                {SAMPLE_HARNESSES.map((harness) => (
                  <HarnessBadge key={harness} harness={harness} />
                ))}
              </Stack>
              <Divider />
              <MetadataList>
                <TelemetryFacts inputTokens={10240} outputTokens={2240} costUsdMicros={42500} />
              </MetadataList>
              <TelemetryInline inputTokens={10240} outputTokens={2240} costUsdMicros={42500} />
            </Stack>
          </Card>
        </Stack>
      </Section>

      <Section>
        <Stack gap={3}>
          <Heading level={2}>Markdown &amp; Mermaid</Heading>
          <Card padding={4}>
            <Markdown issueRefs={SAMPLE_ISSUES} mentionActors={SAMPLE_MENTIONS}>
              {SAMPLE_MARKDOWN}
            </Markdown>
          </Card>
        </Stack>
      </Section>

      <OverlayDialog
        isOpen={cleanDialogOpen}
        onOpenChange={setCleanDialogOpen}
        title="Read-only preview dialog"
        subtitle="Clean overlays dismiss immediately on Escape."
        purpose="info"
        footer={
          <OverlayDialogActions
            cancelLabel="Close"
            confirmLabel="Okay"
            onConfirm={() => setCleanDialogOpen(false)}
          />
        }
      >
        <Text as="p" display="block" type="body" color="secondary">
          No unsaved edits are present in this dialog.
        </Text>
      </OverlayDialog>

      <OverlayDialog
        isOpen={dirtyDialogOpen}
        onOpenChange={setDirtyDialogOpen}
        title="Edit component metadata"
        subtitle="Press Escape while dirty to verify the inline discard confirmation bar."
        purpose="form"
        isDirty={isDialogDirty}
        footer={
          <OverlayDialogActions
            confirmLabel="Save changes"
            onConfirm={() => {
              setIsDialogDirty(false);
              setDirtyDialogOpen(false);
            }}
          />
        }
      >
        <Stack gap={3}>
          <TextField
            label="Title"
            value={dialogTitle}
            onChange={(next) => {
              setDialogTitle(next);
              setIsDialogDirty(true);
            }}
          />
          <CheckboxInput
            label="Simulate unsaved changes (dirty guard)"
            value={isDialogDirty}
            onChange={setIsDialogDirty}
          />
        </Stack>
      </OverlayDialog>

      <OverlayDrawer
        isOpen={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Component Inspector"
        subtitle="Edge-anchored OverlayDrawer with pinned header and footer."
        width={420}
        footer={
          <OverlayDialogActions
            cancelLabel="Close"
            confirmLabel="Done"
            onConfirm={() => setDrawerOpen(false)}
          />
        }
      >
        <Stack gap={3}>
          <StatusPill status="active_agent" label="Inspector ready" size="md" />
          <Text as="p" display="block" type="body" color="secondary">
            Headers and footers remain pinned while the body content scrolls independently.
          </Text>
          <PlanStepsList steps={SAMPLE_STEPS} heading="Inspector steps" />
        </Stack>
      </OverlayDrawer>

      <KeyboardShortcutsDialog isOpen={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </PageFrame>
  );
}
