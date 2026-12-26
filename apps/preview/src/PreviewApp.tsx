import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Section } from "@astryxdesign/core/Section";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Theme } from "@astryxdesign/core/theme";
import { Token } from "@astryxdesign/core/Token";
import { armillaryPackageName } from "@forge-orbit/armillary";
import { armillaryTheme, armillaryThemeSlug } from "@forge-orbit/armillary-theme";
import { Monitor, Moon, Sun } from "lucide-react";
import { useState } from "react";

type AppearanceMode = "system" | "light" | "dark";

const STORAGE_KEY = "armillary.appearance";

const SEMANTIC_ROLES = [
  { role: "Brand", token: "--armillary-orange", note: "Identity mark only" },
  { role: "Primary action", token: "--armillary-accent", note: "Ink foreground/action contrast" },
  { role: "Agent activity", token: "--armillary-agent", note: "Teal live state" },
  { role: "Attention", token: "--armillary-attention-text", note: "Amber review/input cues" },
] as const;

export function PreviewApp() {
  const [mode, setMode] = useState<AppearanceMode>(() => {
    if (typeof document !== "undefined") {
      const initial = document.documentElement.dataset.theme;
      if (initial === "light" || initial === "dark") return initial;
    }
    return "system";
  });
  const [sampleInput, setSampleInput] = useState("armillary-theme");
  const [secondInput, setSecondInput] = useState("--armillary-agent");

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

  return (
    <Theme theme={armillaryTheme} mode={mode}>
      <Stack as="main" gap={6} padding={6} maxWidth="52rem">
        <Stack direction="horizontal" align="start" justify="between" gap={3} wrap="wrap">
          <Stack gap={1}>
            <Stack direction="horizontal" gap={2} align="center" wrap="wrap">
              <Heading level={1}>Armillary Theme Preview</Heading>
              <Token label={armillaryThemeSlug} color="gray" size="sm" />
              <Badge label="4" />
            </Stack>
            <Text as="p" display="block" type="supporting" color="secondary">
              Foundation shell verifying the {armillaryThemeSlug} Theme for {armillaryPackageName}{" "}
              across light, dark, and system appearances.
            </Text>
          </Stack>
          <SegmentedControl label="Appearance" size="sm" value={mode} onChange={handleModeChange}>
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
        </Stack>

        <Divider />

        <Section>
          <Stack gap={3}>
            <Heading level={2}>Semantic roles</Heading>
            <Card padding={4}>
              <Stack gap={3}>
                {SEMANTIC_ROLES.map((item) => (
                  <Stack
                    key={item.token}
                    direction="horizontal"
                    align="center"
                    justify="between"
                    gap={2}
                    wrap="wrap"
                  >
                    <Stack gap={0.5}>
                      <Text as="span" type="label" weight="medium">
                        {item.role}
                      </Text>
                      <Text as="span" type="supporting" color="secondary">
                        {item.note}
                      </Text>
                    </Stack>
                    <Token label={item.token} color="gray" size="sm" />
                  </Stack>
                ))}
              </Stack>
            </Card>
          </Stack>
        </Section>

        <Section>
          <Stack gap={3}>
            <Heading level={2}>Peer controls &amp; sizing</Heading>
            <Card padding={4}>
              <Stack gap={4}>
                <Stack direction="horizontal" gap={2} wrap="wrap" align="center">
                  <Button label="Primary action" variant="primary" data-preview-action="" />
                  <Button label="Secondary action" variant="secondary" data-preview-action="" />
                  <Button label="Subtle action" variant="ghost" data-preview-action="" />
                </Stack>
                <Divider />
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
              </Stack>
            </Card>
          </Stack>
        </Section>

        <Section>
          <Stack gap={3}>
            <Heading level={2}>Status surfaces</Heading>
            <Stack gap={2}>
              <Banner
                status="info"
                title="Theme foundation ready"
                description="Built through the Astryx theme CLI with WCAG AA contrast verified in light and dark modes."
              />
              <Banner
                status="warning"
                title="Long stress text wrapping check"
                description="https://github.com/forge-orbit/armillary/issues/8/comments#issuecomment-very-long-identifier-without-spaces"
              />
            </Stack>
          </Stack>
        </Section>
      </Stack>
    </Theme>
  );
}
