import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Section } from "@astryxdesign/core/Section";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Theme } from "@astryxdesign/core/theme";
import { useToast } from "@astryxdesign/core/Toast";
import {
  DenseRow,
  DenseRowList,
  EmptyState,
  FeedbackBanner,
  KeyboardShortcutsDialog,
  LoadingRows,
  OverlayDialog,
  OverlayDialogActions,
  OverlayDrawer,
  PageFrame,
  PageHeader,
  PRIORITY_BADGE_LEVELS,
  PriorityBadge,
  STATUS_PILL_KINDS,
  StatusPill,
  ToastActionButton,
} from "@forge-orbit/armillary";
import { armillaryTheme } from "@forge-orbit/armillary-theme";
import { Inbox, Keyboard, Monitor, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { useState } from "react";

type AppearanceMode = "system" | "light" | "dark";

const STORAGE_KEY = "armillary.appearance";

export function PreviewApp() {
  const showToast = useToast();
  const [mode, setMode] = useState<AppearanceMode>(() => {
    if (typeof document !== "undefined") {
      const initial = document.documentElement.dataset.theme;
      if (initial === "light" || initial === "dark") return initial;
    }
    return "system";
  });
  const [sampleInput, setSampleInput] = useState("armillary-theme");
  const [secondInput, setSecondInput] = useState("--armillary-agent");
  const [cleanDialogOpen, setCleanDialogOpen] = useState(false);
  const [dirtyDialogOpen, setDirtyDialogOpen] = useState(false);
  const [isDialogDirty, setIsDialogDirty] = useState(true);
  const [dialogTitle, setDialogTitle] = useState("Extract overlays");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  function handleModeChange(next: string) {
    if (next !== "system" && next !== "light" && next !== "dark") return;
    setMode(next);
    if (typeof document !== "undefined") {
      if (next === "system") delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = next;
    }
    try {
      if (next === "system") window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  }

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
    <Theme theme={armillaryTheme} mode={mode}>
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
              Layout &amp; Status Preview
            </Text>,
          ]}
          title="Armillary Preview"
          badge="v0.1.0"
          statusToken={<StatusPill status="active_agent" label="Ticket 03" />}
          subtitle="Showcasing layout, status, priority, and feedback Armillary Components across light, dark, and responsive viewports."
          hasDivider
          actions={
            <>
              <SegmentedControl
                label="Appearance"
                size="sm"
                value={mode}
                onChange={handleModeChange}
              >
                <SegmentedControlItem
                  value="system"
                  label="System"
                  isLabelHidden
                  icon={<Icon icon={Monitor} size="sm" color="inherit" />}
                />
                <SegmentedControlItem
                  value="light"
                  label="Light"
                  isLabelHidden
                  icon={<Icon icon={Sun} size="sm" color="inherit" />}
                />
                <SegmentedControlItem
                  value="dark"
                  label="Dark"
                  isLabelHidden
                  icon={<Icon icon={Moon} size="sm" color="inherit" />}
                />
              </SegmentedControl>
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
                title="ARM-8 · Extract layout, status, priority, and feedback components"
                description="Compact unboxed row with hairline divider"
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
            <Heading level={2}>Peer controls &amp; sizing</Heading>
            <Card padding={4}>
              <Stack gap={3}>
                <TextInput
                  label="Theme slug"
                  value={sampleInput}
                  onChange={setSampleInput}
                  data-preview-control=""
                />
                <TextInput
                  label="Token reference"
                  value={secondInput}
                  onChange={setSecondInput}
                  isReadOnly
                  data-preview-control=""
                />
              </Stack>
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
            <TextInput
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
          </Stack>
        </OverlayDrawer>

        <KeyboardShortcutsDialog isOpen={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      </PageFrame>
    </Theme>
  );
}
