import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Theme } from "@astryxdesign/core/theme";
import { armillaryTheme } from "@forge-orbit/armillary-theme";
import {
  createContext,
  createElement,
  type ComponentProps,
  type ReactNode,
  use,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

export type Appearance = "system" | "light" | "dark";
export type ArmillaryThemeConfig = ComponentProps<typeof Theme>["theme"];

const DEFAULT_STORAGE_KEY = "armillary.appearance";

type AppearanceContextValue = {
  mode: Appearance;
  setMode: (mode: Appearance) => void;
  theme: ArmillaryThemeConfig;
  storageKey: string;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export interface AppearanceProviderProps {
  children: ReactNode;
  /** Optional custom Astryx theme object. Defaults to `armillaryTheme`. */
  theme?: ArmillaryThemeConfig;
  /** Optional localStorage key for explicit light/dark preference. Defaults to `"armillary.appearance"`. */
  storageKey?: string;
  /** Optional initial appearance when uncontrolled. */
  defaultMode?: Appearance;
}

export function AppearanceProvider({
  children,
  theme = armillaryTheme,
  storageKey = DEFAULT_STORAGE_KEY,
  defaultMode,
}: AppearanceProviderProps) {
  const [mode, setMode] = useState<Appearance>(() => {
    if (defaultMode) return defaultMode;
    if (typeof document !== "undefined") {
      const initial = document.documentElement.dataset.theme;
      if (initial === "light" || initial === "dark") return initial;
    }
    if (typeof window !== "undefined") {
      try {
        const stored = window.localStorage.getItem(storageKey);
        if (stored === "light" || stored === "dark") return stored;
      } catch {
        // Ignore storage errors in restricted contexts.
      }
    }
    return "system";
  });

  const contextValue = useMemo<AppearanceContextValue>(
    () => ({ mode, setMode, theme, storageKey }),
    [mode, theme, storageKey],
  );

  return (
    <AppearanceContext value={contextValue}>
      <Theme theme={theme} mode={mode}>
        {children}
      </Theme>
    </AppearanceContext>
  );
}

function SystemIcon() {
  return createElement(
    "svg",
    { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
    createElement("rect", {
      x: "2",
      y: "3",
      width: "12",
      height: "8.5",
      rx: "1.5",
      stroke: "currentColor",
      strokeWidth: "1.4",
    }),
    createElement("path", {
      d: "M5.5 13.5h5M8 11.5v2",
      stroke: "currentColor",
      strokeWidth: "1.4",
      strokeLinecap: "round",
    }),
  );
}

function SunIcon() {
  return createElement(
    "svg",
    { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
    createElement("circle", {
      cx: "8",
      cy: "8",
      r: "3",
      stroke: "currentColor",
      strokeWidth: "1.4",
    }),
    createElement("path", {
      d: "M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.58 3.58l1.06 1.06M11.36 11.36l1.06 1.06M12.42 3.58l-1.06 1.06M4.64 11.36l-1.06 1.06",
      stroke: "currentColor",
      strokeWidth: "1.4",
      strokeLinecap: "round",
    }),
  );
}

function MoonIcon() {
  return createElement(
    "svg",
    { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
    createElement("path", {
      d: "M13.2 9.9A5.5 5.5 0 0 1 6.1 2.8a5.5 5.5 0 1 0 7.1 7.1Z",
      stroke: "currentColor",
      strokeWidth: "1.4",
      strokeLinejoin: "round",
    }),
  );
}

const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";

export function subscribePrefersDark(onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const media = window.matchMedia(DARK_MODE_QUERY);
  media.addEventListener("change", onStoreChange);
  return () => {
    media.removeEventListener("change", onStoreChange);
  };
}

export function getPrefersDarkSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(DARK_MODE_QUERY).matches;
}

function getPrefersDarkServerSnapshot(): boolean {
  return false;
}

export function useResolvedAppearance(): "light" | "dark" {
  const appearance = use(AppearanceContext);
  const mode = appearance?.mode ?? "system";
  const prefersDark = useSyncExternalStore(
    subscribePrefersDark,
    getPrefersDarkSnapshot,
    getPrefersDarkServerSnapshot,
  );
  if (mode === "light" || mode === "dark") return mode;
  return prefersDark ? "dark" : "light";
}

export function DarkThemeScope({
  children,
  theme,
}: {
  children: ReactNode;
  theme?: ArmillaryThemeConfig;
}) {
  const appearance = use(AppearanceContext);
  return (
    <Theme theme={theme ?? appearance?.theme ?? armillaryTheme} mode="dark">
      {children}
    </Theme>
  );
}

export function AppearancePicker({ forceDark = false }: { forceDark?: boolean }) {
  const appearance = use(AppearanceContext);
  if (appearance === null) throw new Error("AppearancePicker requires AppearanceProvider.");
  const { mode, setMode, theme, storageKey } = appearance;

  function select(value: string) {
    if (value !== "light" && value !== "dark" && value !== "system") return;
    setMode(value);
    if (typeof document !== "undefined") {
      if (value === "system") delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = value;
    }
    try {
      if (value === "system") window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, value);
    } catch {}
  }

  const control = (
    <SegmentedControl label="Appearance" size="sm" value={mode} onChange={select}>
      <SegmentedControlItem value="system" label="System" isLabelHidden icon={<SystemIcon />} />
      <SegmentedControlItem value="light" label="Light" isLabelHidden icon={<SunIcon />} />
      <SegmentedControlItem value="dark" label="Dark" isLabelHidden icon={<MoonIcon />} />
    </SegmentedControl>
  );

  return forceDark ? (
    <Theme theme={theme} mode="dark">
      {control}
    </Theme>
  ) : (
    control
  );
}
