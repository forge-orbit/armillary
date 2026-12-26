import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Section } from "@astryxdesign/core/Section";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import {
  type HistoryEventItem,
  HistoryList,
  type InvitationItem,
  InvitationList,
  OverlayDialogActions,
  OverlayDrawer,
  ProjectNav,
  QuestionCard,
  type QuestionItem,
  SearchPalette,
  type SearchPaletteProject,
  type SessionActivityItem,
  SessionInspector,
  SessionInspectorDetails,
  type SessionInspectorSession,
  SessionStatus,
  type WorkSessionRunInfo,
  type WorkspaceSearchResult,
  type WorkspaceSummary,
  WorkspaceSwitcher,
} from "@forge-orbit/armillary";
import { useMemo, useState } from "react";

const WORKSPACES: readonly WorkspaceSummary[] = [
  {
    id: "ws-personal",
    kind: "personal",
    name: "Personal",
    projectCount: 1,
    memberCount: 1,
    activeAgentCount: 0,
  },
  {
    id: "ws-shared",
    kind: "shared",
    name: "Forge Orbit",
    projectCount: 3,
    memberCount: 6,
    activeAgentCount: 2,
  },
];

const NAV_PROJECTS: readonly SearchPaletteProject[] = [
  {
    id: "proj-arm",
    name: "Armillary Design System",
    key: "ARM",
    description: "Theme tokens and reusable components",
    openCount: 7,
    inReviewCount: 2,
    activeAgentCount: 1,
  },
  {
    id: "proj-docs",
    name: "Architecture Docs",
    key: "DOC",
    description: "Glossary and ADR decisions",
    openCount: 2,
    inReviewCount: 0,
    activeAgentCount: 0,
  },
];

const SEARCH_DATASET: WorkspaceSearchResult = {
  projects: NAV_PROJECTS.map((p) => ({
    id: p.id,
    name: p.name,
    key: p.key,
    description: p.description ?? null,
  })),
  issues: [
    {
      id: "dom-1",
      identifier: "ARM-8",
      title: "Extract Orrery theme and reusable Armillary components",
      projectName: "Armillary Design System",
      status: "in_progress",
      priority: "urgent",
    },
    {
      id: "dom-2",
      identifier: "ARM-14",
      title: "Verify SearchPalette IME guard and retryable error banner",
      projectName: "Armillary Design System",
      status: "review",
      priority: "high",
    },
  ],
  knowledge: [
    {
      id: "kn-1",
      title: "ADR-0002 Router and data agnostic components",
      projectName: "Architecture Docs",
      tags: ["adr", "boundaries"],
    },
  ],
  agents: [
    { id: "ag-1", name: "Claude Code", harness: "claude-code" },
    { id: "ag-2", name: "Codex Worker", harness: "codex" },
  ],
};

const SAMPLE_RUN: WorkSessionRunInfo = {
  id: "run-0192abcd-1234",
  agentName: "Codex Worker",
  harness: "codex",
  model: "gpt-5.4",
};

const SAMPLE_SESSIONS: readonly SessionInspectorSession[] = [
  {
    id: "sess-0192efgh-5678",
    runId: SAMPLE_RUN.id,
    status: "active",
    stopRequested: false,
    stopRequestedAt: null,
    stopReason: null,
    createdAt: "2026-12-26T11:00:00.000Z",
    progress: "Running Chromium verification matrix across 320px, 390px, 820px, and 1440px.",
    planSteps: [
      { title: "Extract shell navigation primitives", status: "done" },
      { title: "Verify SearchPalette keyboard & IME guards", status: "now" },
      { title: "Review light/dark screenshots", status: "next" },
    ],
    inputTokens: 14_820,
    outputTokens: 3_190,
    costUsdMicros: 52_400,
  },
  {
    id: "sess-0192prev-9999",
    runId: SAMPLE_RUN.id,
    status: "completed",
    stopRequested: false,
    stopRequestedAt: null,
    stopReason: null,
    createdAt: "2026-12-26T09:00:00.000Z",
    progress: "Completed Ticket 06 agent logo packaging.",
    planSteps: [{ title: "Bundle 13 SVG agent logos", status: "done" }],
    inputTokens: 9_100,
    outputTokens: 1_840,
    costUsdMicros: 31_200,
  },
];

const SAMPLE_ACTIVITIES: readonly SessionActivityItem[] = [
  {
    id: "act-1",
    kind: "tool",
    summary: "Validated theme tokens",
    createdAt: "2026-12-26T11:05:00.000Z",
    detail: {
      block: {
        version: 1,
        type: "key_value",
        items: [
          { key: "theme", value: "armillary" },
          { key: "purity", value: "0 findings" },
        ],
      },
    },
  },
  {
    id: "act-2",
    kind: "matrix",
    summary: "Responsive check summary",
    createdAt: "2026-12-26T11:06:00.000Z",
    detail: {
      block: {
        version: 1,
        type: "table",
        columns: ["Viewport", "Theme", "Overflow"],
        rows: [
          ["320×740", "light", "0"],
          ["1440×900", "dark", "0"],
        ],
      },
    },
  },
  {
    id: "act-3",
    kind: "checklist",
    summary: "Ticket 07 checklist",
    createdAt: "2026-12-26T11:07:00.000Z",
    detail: {
      block: {
        version: 1,
        type: "checklist",
        items: [
          { label: "Zero Orrery/TanStack coupling", checked: true },
          { label: "Visual sign-off on 320px/390px", checked: false },
        ],
      },
    },
  },
  {
    id: "act-4",
    kind: "tests",
    summary: "Vitest unit run",
    createdAt: "2026-12-26T11:08:00.000Z",
    detail: {
      block: {
        version: 1,
        type: "test_results",
        passed: 124,
        failed: 0,
        skipped: 0,
        cases: [{ name: "SearchPalette keyboard navigation", status: "passed" }],
      },
    },
  },
  {
    id: "act-5",
    kind: "diagnostic",
    summary: "Structured payload fallback",
    createdAt: "2026-12-26T11:09:00.000Z",
    detail: { note: "Raw JSON fallback preserved inside Collapsible" },
  },
];

const INITIAL_HISTORY: readonly HistoryEventItem[] = [
  {
    id: "ev-1",
    kind: "project_activity",
    type: "issue_review_handoff",
    actor: { displayName: "Ada Lovelace", avatarUrl: null },
    subject: null,
    scope: { name: "Armillary" },
    level: null,
    previousLevel: null,
    summary:
      "Handed off Ticket 07 with responsive verification across 320px, 390px, 820px, and 1440px viewports.",
    createdAt: "2026-12-26T11:10:00.000Z",
  },
  {
    id: "ev-2",
    kind: "workspace_access",
    type: "member_joined",
    actor: { displayName: "Grace Hopper", avatarUrl: null },
    subject: null,
    scope: { name: "Forge Orbit" },
    level: "contributor",
    previousLevel: null,
    summary: null,
    createdAt: "2026-12-26T09:30:00.000Z",
  },
];

const SAMPLE_INVITATIONS: readonly InvitationItem[] = [
  {
    id: "inv-1",
    email: "designer@forge-orbit.dev",
    status: "pending",
    invitedBy: { email: "ada@forge-orbit.dev" },
    target: { kind: "workspace", name: "Forge Orbit" },
    grants: [{ kind: "workspace_membership" }],
    delivery: { status: "sent", attemptedAt: "2026-12-26T10:15:00.000Z" },
    createdAt: "2026-12-26T10:14:00.000Z",
    expiresAt: "2027-01-02T10:14:00.000Z",
    acceptedAt: null,
    declinedAt: null,
    revokedAt: null,
    expiredAt: null,
  },
  {
    id: "inv-2",
    email: "reviewer@forge-orbit.dev",
    status: "accepted",
    invitedBy: { email: "ada@forge-orbit.dev" },
    target: { kind: "installation" },
    grants: [{ kind: "installation_account" }],
    delivery: { status: "failed", attemptedAt: "2026-12-20T08:00:00.000Z" },
    createdAt: "2026-12-20T07:55:00.000Z",
    expiresAt: "2026-12-27T07:55:00.000Z",
    acceptedAt: "2026-12-21T09:00:00.000Z",
    declinedAt: null,
    revokedAt: null,
    expiredAt: null,
  },
];

export function SessionsInboxShellShowcase() {
  const [nowMs] = useState(() => Date.now());
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceSummary>(WORKSPACES[1]!);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [simulateSearchError, setSimulateSearchError] = useState(false);
  const [simulateSearchLoading, setSimulateSearchLoading] = useState(false);
  const [lastSelectedSearch, setLastSelectedSearch] = useState<string | null>(null);
  const [sessionState, setSessionState] = useState<SessionInspectorSession>(SAMPLE_SESSIONS[0]!);
  const [inspectorDrawerOpen, setInspectorDrawerOpen] = useState(false);
  const [inviteError, setInviteError] = useState(false);

  const [questions, setQuestions] = useState<readonly QuestionItem[]>([
    {
      id: "q-open",
      issueId: "dom-1",
      projectKey: "ARM",
      issueNumber: 8,
      issueTitle: "Keep SearchPalette decoupled from router hooks",
      status: "open",
      question: "Should pressing Enter inside SearchPalette delegate navigation to onSelectItem?",
      proposedFallback: "Close the palette and call onSelectItem + onNavigate callbacks.",
      authorizedFallback: null,
      answer: null,
      followUp: null,
      responseDeadlineAt: new Date(nowMs + 45 * 60 * 1000).toISOString(),
      canAnswer: true,
    },
    {
      id: "q-readonly",
      issueId: "dom-2",
      projectKey: "ARM",
      issueNumber: 14,
      issueTitle: "Confirm dark-mode contrast for Plan B attention box",
      status: "paused",
      question: "Approve amber hairline border opacity?",
      proposedFallback: "Keep 22% --armillary-attention-line border mix.",
      authorizedFallback: null,
      answer: null,
      followUp: null,
      responseDeadlineAt: new Date(nowMs - 10 * 60 * 1000).toISOString(),
      canAnswer: false,
    },
    {
      id: "q-resolved",
      issueId: "dom-3",
      projectKey: "ARM",
      issueNumber: 10,
      issueTitle: "Confirm logo plate polarity in dark mode",
      status: "answered",
      question: "Keep light plate behind dark SVG logos in dark mode?",
      proposedFallback: "Use --color-on-dark plate in both modes.",
      authorizedFallback: null,
      answer: "Yes, keep the light plate so black marks stay legible.",
      followUp: "Verified across all 13 bundled logos.",
      responseDeadlineAt: new Date(nowMs - 2 * 60 * 60 * 1000).toISOString(),
      answeredAt: new Date(nowMs - 90 * 60 * 1000).toISOString(),
    },
  ]);

  const filteredSearchResults = useMemo<WorkspaceSearchResult | null>(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (q === "") return null;
    return {
      projects: SEARCH_DATASET.projects.filter(
        (p) => p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q),
      ),
      issues: SEARCH_DATASET.issues.filter(
        (i) => i.title.toLowerCase().includes(q) || i.identifier.toLowerCase().includes(q),
      ),
      knowledge: SEARCH_DATASET.knowledge.filter((k) => k.title.toLowerCase().includes(q)),
      agents: SEARCH_DATASET.agents.filter((a) => a.name.toLowerCase().includes(q)),
    };
  }, [paletteQuery]);

  function handleAnswerQuestion(questionId: string, answer: string, mode: "custom" | "fallback") {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? {
              ...q,
              status: mode === "fallback" ? "fallback_used" : "answered",
              answer: mode === "custom" ? answer : q.answer,
              authorizedFallback: mode === "fallback" ? answer : q.authorizedFallback,
              resolvedAt: new Date(nowMs).toISOString(),
            }
          : q,
      ),
    );
  }

  return (
    <Section>
      <Stack gap={4} data-sessions-inbox-shell-showcase="">
        <Heading level={2}>Domain: Sessions, Inbox &amp; Shell Navigation</Heading>

        <Card padding={4}>
          <Stack gap={3}>
            <Heading level={3}>
              Shell Navigation (WorkspaceSwitcher, ProjectNav, SearchPalette)
            </Heading>
            <Stack direction="horizontal" gap={4} wrap="wrap" vAlign="start">
              <Stack gap={2} width="min(100%, 17rem)">
                <WorkspaceSwitcher
                  workspaces={WORKSPACES}
                  activeWorkspace={activeWorkspace}
                  resolveWorkspaceHref={(workspace) => `#workspace-${workspace.id}`}
                  allWorkspacesHref="#all-workspaces"
                  onSelectWorkspace={setActiveWorkspace}
                />
                <SearchPalette
                  workspaces={WORKSPACES}
                  activeWorkspace={activeWorkspace}
                  projects={NAV_PROJECTS}
                  counts={{ inboxCount: 2, reviewCount: 1, unreadNotifications: 4 }}
                  onQueryChange={setPaletteQuery}
                  searchResults={filteredSearchResults}
                  isLoading={simulateSearchLoading}
                  error={simulateSearchError ? "Simulated search API timeout." : null}
                  onRetry={() => setSimulateSearchError(false)}
                  onSelectItem={(item) =>
                    setLastSelectedSearch(typeof item.label === "string" ? item.label : item.id)
                  }
                />
                <Divider />
                <ProjectNav
                  project={NAV_PROJECTS[0]!}
                  activeSection="board"
                  canSeeSettings
                  onSelectSection={() => {}}
                />
                <ProjectNav
                  project={NAV_PROJECTS[1]!}
                  activeSection={null}
                  canSeeSettings={false}
                  onSelectSection={() => {}}
                />
              </Stack>
              <Stack gap={2} width="min(100%, 24rem)">
                <Text type="supporting" weight="semibold" color="secondary">
                  SearchPalette simulation toggles
                </Text>
                <CheckboxInput
                  label="Simulate search error (Retry banner)"
                  value={simulateSearchError}
                  onChange={setSimulateSearchError}
                />
                <CheckboxInput
                  label="Simulate search loading"
                  value={simulateSearchLoading}
                  onChange={setSimulateSearchLoading}
                />
                {lastSelectedSearch !== null && (
                  <Text as="p" type="supporting" color="secondary" data-search-last-selected="">
                    Last selected: {lastSelectedSearch}
                  </Text>
                )}
              </Stack>
            </Stack>
          </Stack>
        </Card>

        <Card padding={4}>
          <Stack gap={3}>
            <Heading level={3}>Needs-Input Inbox (QuestionCard &amp; Plan B Fallback)</Heading>
            <Stack as="ul" gap={3}>
              {questions.map((question, index) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  agent={{
                    name: index === 0 ? "Claude Code" : "Codex Worker",
                    harness: index === 0 ? "claude-code" : "codex",
                  }}
                  defaultExpanded={index === 0}
                  nowMs={nowMs}
                  onAnswer={(answer, mode) => handleAnswerQuestion(question.id, answer, mode)}
                />
              ))}
            </Stack>
          </Stack>
        </Card>

        <Card padding={4}>
          <Stack gap={4}>
            <Stack direction="horizontal" justify="between" vAlign="center" gap={2} wrap="wrap">
              <Heading level={3}>Work Sessions &amp; Inspector</Heading>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                label="Open inspector drawer"
                data-preview-action=""
                onClick={() => setInspectorDrawerOpen(true)}
              />
            </Stack>
            <SessionStatus
              session={sessionState}
              run={SAMPLE_RUN}
              canStop
              inputId="preview-stop-reason"
              onRequestStop={(reason) => {
                setSessionState((prev) => ({
                  ...prev,
                  stopRequested: true,
                  stopRequestedAt: new Date(nowMs).toISOString(),
                  stopReason: reason.trim() === "" ? null : reason.trim(),
                }));
              }}
            />
            <SessionStatus
              session={{
                ...SAMPLE_SESSIONS[0]!,
                id: "sess-stopping-preview",
                stopRequested: true,
                stopRequestedAt: new Date(nowMs - 4 * 60 * 1000).toISOString(),
                stopReason: "Switching branch",
              }}
              run={SAMPLE_RUN}
            />
            <Divider />
            <SessionInspector
              initialOpen
              idPrefix="preview-session-inspector"
              sessions={[sessionState, SAMPLE_SESSIONS[1]!]}
              runsById={{ [SAMPLE_RUN.id]: SAMPLE_RUN }}
              activities={SAMPLE_ACTIVITIES}
              pendingQuestion={questions[0] ?? null}
              canContribute
              inboxHref="#inbox"
            />
          </Stack>
        </Card>

        <Card padding={4}>
          <Stack gap={4}>
            <Stack direction="horizontal" justify="between" vAlign="center" gap={2} wrap="wrap">
              <Heading level={3}>History &amp; Invitations</Heading>
              <CheckboxInput
                label="Simulate invitation error"
                value={inviteError}
                onChange={setInviteError}
              />
            </Stack>
            <HistoryList events={INITIAL_HISTORY} />
            <HistoryList events={[]} emptyMessage="No history events in this preview yet." />
            <InvitationList
              invitations={SAMPLE_INVITATIONS}
              emptyMessage="No invitations"
              embedded
              {...(inviteError ? { error: "Could not reach mail relay." } : {})}
              onResend={() => {}}
              onRevoke={() => {}}
            />
          </Stack>
        </Card>

        <OverlayDrawer
          isOpen={inspectorDrawerOpen}
          onOpenChange={setInspectorDrawerOpen}
          title="Session Inspector Drawer"
          subtitle="Compact summary inside OverlayDrawer."
          width={420}
          footer={
            <OverlayDialogActions
              cancelLabel="Close"
              confirmLabel="Done"
              onConfirm={() => setInspectorDrawerOpen(false)}
            />
          }
        >
          <SessionInspectorDetails
            compact
            idPrefix="drawer-session-inspector"
            sessions={[sessionState, SAMPLE_SESSIONS[1]!]}
            runsById={{ [SAMPLE_RUN.id]: SAMPLE_RUN }}
            pendingQuestion={questions[0] ?? null}
            canContribute
            inboxHref="#inbox"
          />
        </OverlayDrawer>
      </Stack>
    </Section>
  );
}
