import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList } from "@astryxdesign/core/MetadataList";
import type { PowerSearchFilter } from "@astryxdesign/core/PowerSearch";
import { Section } from "@astryxdesign/core/Section";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import {
  ActorAvatar,
  AGENT_LOGO_KEYS,
  AgentAvatar,
  AgentBadge,
  AgentLogo,
  AppearancePicker,
  CurrentPasswordField,
  DenseRow,
  DenseRowList,
  EmptyState,
  FeedbackBanner,
  type FilterableIssue,
  HarnessBadge,
  HarnessLogo,
  HumanAvatar,
  IssueFilterBar,
  IssueLabels,
  IssuePriorityControls,
  type IssuePriority,
  type IssueSortKey,
  type IssueStatusScope,
  KeyboardShortcutsDialog,
  KnowledgeTagsInput,
  type LabelItem,
  LabelPill,
  LoadingRows,
  Markdown,
  MentionMarkdown,
  OverlayDialog,
  OverlayDialogActions,
  OverlayDrawer,
  PageFrame,
  PageHeader,
  PlanStepsList,
  PRIORITY_BADGE_LEVELS,
  PriorityBadge,
  ResourceLoadError,
  SendBackDialog,
  STATUS_PILL_KINDS,
  StatusPill,
  type SubtaskItem,
  Subtasks,
  TelemetryFacts,
  TelemetryInline,
  TextAreaField,
  TextField,
  TitleBodyForm,
  ToastActionButton,
  countIssueScopes,
  filterAndSortIssues,
  formatDeadlineStatus,
  relativeTime,
  resolveHarnessKind,
} from "@forge-orbit/armillary";
import { Inbox, Keyboard, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { SessionsInboxShellShowcase } from "./SessionsInboxShellShowcase.tsx";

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

const DOMAIN_LABELS: readonly LabelItem[] = [
  { id: "lbl-bug", name: "bug", color: "#d94848" },
  { id: "lbl-design", name: "design-system", color: "#1f8a8a" },
  { id: "lbl-docs", name: "docs", color: "#3b74d6" },
  { id: "lbl-long", name: "very-long-label-for-mobile-wrap-stress-testing", color: "#7c52d9" },
  { id: "lbl-ok", name: "ready-for-agent", color: "#2f9e66" },
  { id: "lbl-pink", name: "ux", color: "#d6457d" },
  { id: "lbl-orange", name: "perf", color: "#e06c2b" },
  { id: "lbl-yellow", name: "triage", color: "#c88a1e" },
  { id: "lbl-cyan", name: "api", color: "#2884c8" },
  { id: "lbl-gray", name: "chore", color: "#64748b" },
];

const DOMAIN_HUMAN_ACTOR = { humanId: "human-ada", displayName: "Ada Lovelace" };
const DOMAIN_AGENT_ACTOR = { agentId: "agent-codex", displayName: "Codex Worker" };

const DOMAIN_ISSUES: readonly FilterableIssue[] = [
  {
    id: "dom-1",
    number: 8,
    identifier: "ARM-8",
    title: "Extract Orrery theme and reusable Armillary components into dedicated packages",
    body: "Bundle 13 static SVG logos with light-plate contrast protection.",
    status: "in_progress",
    priority: "urgent",
    assignee: DOMAIN_HUMAN_ACTOR,
    createdBy: DOMAIN_HUMAN_ACTOR,
    labels: [DOMAIN_LABELS[1]!, DOMAIN_LABELS[4]!],
    needsInput: false,
    blockedByIds: [],
    createdAt: "2026-12-20T09:00:00.000Z",
    updatedAt: "2026-12-26T10:00:00.000Z",
  },
  {
    id: "dom-2",
    number: 9,
    identifier: "ARM-9",
    title:
      "Stress-test extraordinarily long unbroken issue title token WithoutBreaksInExtremelyNarrow320pxViewportPanels",
    body: "Verify IssueFilterBar and Subtasks wrap cleanly.",
    status: "review",
    priority: "high",
    assignee: DOMAIN_AGENT_ACTOR,
    createdBy: DOMAIN_AGENT_ACTOR,
    labels: [DOMAIN_LABELS[0]!, DOMAIN_LABELS[3]!],
    needsInput: true,
    blockedByIds: ["dom-1"],
    createdAt: "2026-12-21T11:30:00.000Z",
    updatedAt: "2026-12-26T11:15:00.000Z",
  },
  {
    id: "dom-3",
    number: 10,
    identifier: "ARM-10",
    title: "Verify dark-mode logo plate contrast",
    body: "Ensure OpenAI and opencode marks stay sharp.",
    status: "done",
    priority: "medium",
    assignee: DOMAIN_HUMAN_ACTOR,
    createdBy: DOMAIN_HUMAN_ACTOR,
    labels: [DOMAIN_LABELS[2]!],
    needsInput: false,
    blockedByIds: [],
    createdAt: "2026-12-19T08:00:00.000Z",
    updatedAt: "2026-12-25T16:00:00.000Z",
  },
];

const ACTIVE_SESSION_IDS = new Set(["dom-1"]);

const INITIAL_SUBTASKS: readonly SubtaskItem[] = [
  {
    id: "sub-parent",
    identifier: "ARM-8",
    title: "Domain agent and issue components",
    status: "in_progress",
    parentIssueId: null,
  },
  {
    id: "sub-1",
    identifier: "ARM-11",
    title: "Package 13 agent logo SVG assets",
    status: "done",
    parentIssueId: "sub-parent",
  },
  {
    id: "sub-2",
    identifier: "ARM-12",
    title:
      "Decouple SendBackDialog and IssueFilterBar WithoutUnbrokenOverflowTokenIn320pxSubtaskRows",
    status: "todo",
    parentIssueId: "sub-parent",
  },
  {
    id: "sub-empty",
    identifier: "ARM-13",
    title: "Issue without subtasks yet",
    status: "backlog",
    parentIssueId: null,
  },
];

const DOMAIN_MENTION_HUMANS = [
  {
    type: "human" as const,
    id: "human-ada",
    handle: "ada",
    email: "ada@example.com",
    displayName: "Ada Lovelace",
    avatarUrl: null,
  },
];

const DOMAIN_MENTION_AGENTS = [
  {
    type: "agent" as const,
    id: "agent-codex",
    slug: "codex",
    name: "Codex Worker",
    avatarUrl: null,
  },
];

const DOMAIN_MENTION_ISSUES = DOMAIN_ISSUES.map((item) => ({
  id: item.id,
  number: item.number,
  identifier: item.identifier,
  title: item.title,
  status: item.status,
}));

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

  // Ticket 06 domain preview state
  const [filterScope, setFilterScope] = useState<IssueStatusScope>("all");
  const [filterList, setFilterList] = useState<PowerSearchFilter[]>([]);
  const [filterSort, setFilterSort] = useState<IssueSortKey>("priority");
  const [attachedLabels, setAttachedLabels] = useState<readonly LabelItem[]>([
    DOMAIN_LABELS[1]!,
    DOMAIN_LABELS[3]!,
  ]);
  const [issuePriority, setIssuePriority] = useState<IssuePriority>("high");
  const [subtaskItems, setSubtaskItems] = useState<readonly SubtaskItem[]>(INITIAL_SUBTASKS);
  const [knowledgeTags, setKnowledgeTags] = useState<string[]>(["design-system", "tokens"]);
  const [createMore, setCreateMore] = useState(false);
  const [simulateConflict, setSimulateConflict] = useState(false);
  const [sendBackOpen, setSendBackOpen] = useState(false);
  const [lastSendBack, setLastSendBack] = useState<string | null>(null);
  const [savedFormTitle, setSavedFormTitle] = useState<string | null>(null);

  const scopeCounts = countIssueScopes(DOMAIN_ISSUES);
  const visibleIssues = filterAndSortIssues({
    issues: DOMAIN_ISSUES,
    scope: filterScope,
    filters: filterList,
    sort: filterSort,
    activeSessionIssueIds: ACTIVE_SESSION_IDS,
  });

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
        statusToken={<StatusPill status="active_agent" label="Ticket 07" />}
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

      <Section>
        <Stack gap={4} data-domain-showcase="">
          <Heading level={2}>Domain: Agents, Issues &amp; Boards</Heading>

          <Card padding={4}>
            <Stack gap={3}>
              <Heading level={3}>Agent Logos &amp; Badges (13 bundled SVGs + fallbacks)</Heading>
              <Stack direction="horizontal" gap={2} wrap="wrap" vAlign="center">
                {AGENT_LOGO_KEYS.map((key) => (
                  <AgentLogo key={key} harness={key} size="md" />
                ))}
                <AgentLogo harness="custom-bot" size="md" />
                <AgentLogo harness="custom-bot" fallback="icon" size="md" alt="Icon fallback" />
              </Stack>
              <Stack direction="horizontal" gap={3} wrap="wrap" vAlign="center">
                <AgentLogo harness="claude-code" size="sm" />
                <AgentLogo harness="openai" size="md" />
                <AgentLogo harness="opencode" size="lg" />
                <AgentBadge harness="claude-code" name="Ada Runner" />
                <AgentBadge harness="codex" version="0.171.0" />
                <AgentBadge harness="my-runner" />
                <AgentBadge harness={null} empty="Unassigned" />
              </Stack>
            </Stack>
          </Card>

          <Card padding={4}>
            <Stack gap={3}>
              <Heading level={3}>IssueFilterBar</Heading>
              <IssueFilterBar
                issues={DOMAIN_ISSUES}
                labels={DOMAIN_LABELS}
                scope={filterScope}
                onScopeChange={setFilterScope}
                filters={filterList}
                onFiltersChange={setFilterList}
                sort={filterSort}
                onSortChange={setFilterSort}
                counts={scopeCounts}
                filteredCount={visibleIssues.length}
                onReset={() => {
                  setFilterScope("all");
                  setFilterList([]);
                  setFilterSort("priority");
                }}
                idPrefix="preview-issue-filter"
              />
              <DenseRowList label="Sample domain issues">
                {visibleIssues.length === 0 ? (
                  <EmptyState
                    icon={<Icon icon={Inbox} />}
                    heading="No matching issues"
                    description="Reset the filter bar to show all sample issues."
                  />
                ) : (
                  visibleIssues.map((item) => (
                    <DenseRow
                      key={item.id}
                      leading={<StatusPill status={item.status} size="sm" />}
                      meta={<PriorityBadge priority={item.priority} size="sm" />}
                      title={
                        <Stack direction="horizontal" gap={1.5} wrap="wrap" vAlign="center">
                          <Text as="span" type="code" color="secondary">
                            {item.identifier}
                          </Text>
                          <Text as="span" type="body" weight="medium">
                            {item.title}
                          </Text>
                        </Stack>
                      }
                    />
                  ))
                )}
              </DenseRowList>
            </Stack>
          </Card>

          <Card padding={4}>
            <Stack gap={4}>
              <Heading level={3}>Labels, Priority Controls &amp; Send-back</Heading>
              <Stack direction="horizontal" gap={1.5} wrap="wrap">
                {DOMAIN_LABELS.map((label) => (
                  <LabelPill key={label.id} label={label} />
                ))}
              </Stack>
              <Divider />
              <Stack direction="horizontal" gap={4} wrap="wrap" vAlign="start">
                <Stack gap={2} width="min(100%, 20rem)">
                  <IssueLabels
                    attachedLabels={attachedLabels}
                    availableLabels={DOMAIN_LABELS}
                    canEdit
                    selectId="preview-issue-labels"
                    onAttach={(labelId) => {
                      const found = DOMAIN_LABELS.find((item) => item.id === labelId);
                      if (found !== undefined) {
                        setAttachedLabels((prev) => [...prev, found]);
                      }
                    }}
                    onDetach={(labelId) => {
                      setAttachedLabels((prev) => prev.filter((item) => item.id !== labelId));
                    }}
                  />
                </Stack>
                <Stack gap={2} width="min(100%, 16rem)">
                  <IssueLabels attachedLabels={[]} />
                </Stack>
                <Stack gap={2}>
                  <Text type="supporting" weight="semibold" color="secondary">
                    Priority controls
                  </Text>
                  <IssuePriorityControls
                    issueId="preview-dom-1"
                    priority={issuePriority}
                    onChangePriority={setIssuePriority}
                    canMoveUp
                    canMoveDown={false}
                    onMove={() => {}}
                  />
                  <IssuePriorityControls
                    issueId="preview-dom-2"
                    priority="medium"
                    onChangePriority={() => {}}
                    compact
                    showReorder={false}
                  />
                  <IssuePriorityControls
                    issueId="preview-dom-3"
                    priority="low"
                    onChangePriority={() => {}}
                    compact
                    showReorder={false}
                    isDisabled
                  />
                </Stack>
                <Stack gap={2} width="min(100%, 16rem)">
                  <IssueLabels
                    attachedLabels={[DOMAIN_LABELS[0]!]}
                    availableLabels={DOMAIN_LABELS}
                    canEdit
                    isDisabled
                    selectId="preview-issue-labels-disabled"
                    onAttach={() => {}}
                    onDetach={() => {}}
                  />
                </Stack>
              </Stack>
              <Divider />
              <Stack direction="horizontal" gap={2} wrap="wrap" vAlign="center">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  label="Open send-back dialog"
                  data-preview-action=""
                  onClick={() => setSendBackOpen(true)}
                />
                {lastSendBack !== null && (
                  <Text as="span" type="supporting" color="secondary" data-send-back-result="">
                    Last feedback: {lastSendBack}
                  </Text>
                )}
              </Stack>
            </Stack>
          </Card>

          <Card padding={4}>
            <Stack gap={4}>
              <Subtasks
                issue={subtaskItems[0]!}
                issues={subtaskItems}
                canContribute
                inputId="preview-new-subtask"
                onCreateSubtask={(title) => {
                  const nextNum = subtaskItems.length + 10;
                  setSubtaskItems((prev) => [
                    ...prev,
                    {
                      id: `sub-${nextNum}`,
                      identifier: `ARM-${nextNum}`,
                      title,
                      status: "todo",
                      parentIssueId: "sub-parent",
                    },
                  ]);
                }}
              />
              <Subtasks issue={subtaskItems[1]!} issues={subtaskItems} />
              <Subtasks issue={subtaskItems[3]!} issues={subtaskItems} />
            </Stack>
          </Card>

          <Card padding={4}>
            <Stack gap={4}>
              <Stack direction="horizontal" justify="between" vAlign="center" gap={2} wrap="wrap">
                <Heading level={3}>TitleBodyForm, Tags &amp; MentionMarkdown</Heading>
                <CheckboxInput
                  label="Simulate edit conflict"
                  value={simulateConflict}
                  onChange={setSimulateConflict}
                />
              </Stack>
              <TitleBodyForm
                idPrefix="preview-title-body"
                titleLabel="Issue title"
                bodyLabel="Description"
                bodyRows={4}
                submitLabel="Save draft"
                fallbackError="Could not save draft."
                initialTitle="Extract domain components"
                initialBody="Ping @ada and @codex about #8."
                latestTitle={simulateConflict ? "Updated remotely" : "Extract domain components"}
                latestBody="Ping @ada and @codex about #8."
                onReloadLatest={() => setSimulateConflict(false)}
                mentionIssues={DOMAIN_MENTION_ISSUES}
                mentionHumans={DOMAIN_MENTION_HUMANS}
                mentionAgents={DOMAIN_MENTION_AGENTS}
                createMore={{ value: createMore, onChange: setCreateMore }}
                extraFields={
                  <KnowledgeTagsInput
                    id="preview-knowledge-tags"
                    tags={knowledgeTags}
                    onChange={setKnowledgeTags}
                  />
                }
                onSubmit={({ title }) => {
                  setSavedFormTitle(title);
                }}
              />
              {savedFormTitle !== null && (
                <Text as="p" type="supporting" color="secondary">
                  Saved draft: {savedFormTitle}
                </Text>
              )}
              <KnowledgeTagsInput
                id="preview-knowledge-tags-disabled"
                tags={["read-only"]}
                onChange={() => {}}
                isDisabled
              />
              <Divider />
              <MentionMarkdown
                humans={DOMAIN_MENTION_HUMANS}
                agents={DOMAIN_MENTION_AGENTS}
                issueRefs={DOMAIN_MENTION_ISSUES}
              >
                {"Mention preview: @ada handed ARM-8 to @codex for verification."}
              </MentionMarkdown>
            </Stack>
          </Card>

          <Card padding={4}>
            <Stack gap={3}>
              <Heading level={3}>ResourceLoadError states</Heading>
              <Stack direction="horizontal" gap={4} wrap="wrap">
                <ResourceLoadError resource="issue" status={401} signInHref="#signin" />
                <ResourceLoadError resource="board" status={403} homeHref="#home" />
                <ResourceLoadError resource="project" status={404} homeHref="#home" />
                <ResourceLoadError resource="knowledge" status={500} />
              </Stack>
            </Stack>
          </Card>
        </Stack>
      </Section>

      <SessionsInboxShellShowcase />

      <SendBackDialog
        isOpen={sendBackOpen}
        onOpenChange={setSendBackOpen}
        issue={{ id: "dom-2", identifier: "ARM-9" }}
        agentName="Claude Code"
        onSendBack={(feedback) => {
          setLastSendBack(feedback);
        }}
      />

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
