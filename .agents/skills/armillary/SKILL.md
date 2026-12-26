---
name: armillary
description: Build, extract or audit Armillary’s Astryx theme, Orrery components and agent content renderers. Use for Forge Orbit UI consistency work across screens, tabs, shells, overlays, responsive layouts and design-system previews.
---

# Armillary

Start with the job a person needs to finish. Identify which controls should look equivalent, what deserves emphasis and what must remain visible in a narrow panel. Keep frequent work compact and predictable. Explain design decisions through observable effects on that job.

## Establish the baseline

Read the target repository’s instructions, README, current theme, component catalog and test commands. Check which packages and decisions actually exist. In Orrery, consult `apps/web/AGENTS.md`, `docs/design/web-ui.md` and the active theme source. In Armillary, treat roadmap names and proposed tokens as provisional until adopted. Surface conflicts between product and brand guidance. Preserve existing consumer behavior during extraction unless the task includes a redesign.

For an audit, capture the current build before editing. For a new component, start with a real consumer example and a stress case. For a broad build, work in slices from semantic tokens through an Astryx composition to a working preview or consumer. Keep unrelated app behavior outside the shared package.

## Choose where the fix belongs

- Inspect installed Astryx primitives and their variants before writing JSX. In Orrery use `pnpm astryx search <query>` and `pnpm astryx component <Name> --dense`. Use the equivalent available tooling in other repos.
- Put visual roles in theme source. Map canvas, sidebar, surface, text, muted text, border, focus, primary action, brand, agent activity, attention and danger in both modes. Check state labels and icons independently of color. In Orrery, orange identifies the brand, ink emphasizes primary actions, teal signals agent activity and amber signals attention. Keep these roles distinct even if a theme shares colors.
- Put reusable structure and interaction in a component. Keep routing, permissions, data fetching and mutations in the consumer. Preserve Astryx keyboard behavior, accessible names, focus and disabled states. Rebuild generated theme files through the project tooling.
- For agent output, store source, define a versioned schema with a valid example, validate before rendering and resolve through the renderer registry. Render unknown versions and malformed input as escaped, readable source. Exercise missing values, long text and narrow tables. Give charts a text equivalent and keep form submission under host control.

## Apply the Orrery lessons

Use these as starting points for compatible designs. Respect explicit product constraints.

- **Hierarchy.** Give primary actions stronger contrast. Compare peer controls by role across headers, lists, forms, dialogs and links styled as buttons. Keep text padding and icon alignment consistent. Let labels determine width. Keep badges, inline clear affordances and embedded tools distinguishable from standalone actions.
- **Sizing.** Orrery uses 2rem for single-line controls and 2.75rem on coarse pointers at the default text scale. Scope size tokens to buttons, icon buttons, inputs, selectors and search. Avoid enlarging badges through inherited global size overrides. Check both visible bounds and actual hit areas. Allow growth for wrapping and zoom.
- **Geometry.** Share gutters across shell, breadcrumb, header, tabs and panel. Align the tab rule with the panel edges. Let header actions wrap before titles collapse. Size tables against available panel width, preserve headers for assistive technology and put actions after record details when stacking. Stress long names, URLs, identifiers and translated labels. Let flexible text shrink while keeping close buttons reachable.
- **Editing.** Preserve useful writing height when toolbars wrap. Keep create and edit surfaces consistent, with one clear cancellation path, predictable focus return and protection for unsaved drafts. Check pending, failure, success and disabled states.
- **Navigation.** Verify the URL, selected tab, displayed panel and highlighted destination agree. Exercise direct links, switching from an issue to Knowledge or Settings, Back and Forward, refresh and workspace changes. Confirm the mobile drawer closes on selection. Check brand details on auth and loading screens and respect reduced motion.

## Verify rendered behavior

Build a coverage list from route definitions, tab declarations, conditional filters and preview stories. For an all-pages request include public and signed-in shells, role-dependent screens, empty and populated views, drawers, dialogs and editor modes. For a focused fix cover the affected family and adjacent consumers. Use local fixtures for rare states and distinguish simulated data from end-to-end coverage.

1. Compare the same data before and after. Exercise narrow phones (320 and 390 CSS pixels), tablet (820), desktop (1440) and relevant breakpoint edges. Vary pointer type independently of width. Test light, dark and system appearance, keyboard focus, zoom and reduced motion where relevant.
2. Wait for the intended heading or panel and loaded fonts. Inspect screenshots alongside computed geometry. Check clipped actions, accidental document scrolling, gaps and mismatched peers. Distinguish intentional horizontal scrolling inside a board or tab strip.
3. For repeated measurements use [scripts/measure.mjs](scripts/measure.mjs). Import its default function in a Playwright harness and call `await page.evaluate(measure, { selector: "[data-example-action]", expectedRem: 2 })` with a selector for the actual visible peer surfaces. Omit expectedRem for mixed controls. An empty sample means missing coverage. The helper measures bounding boxes, not hit area extensions, focus, visual quality or behavior.
4. Fix the shared cause, then recheck the original failure and unaffected variants. Add a regression test for the observable failure using a stable role or public attribute. Run the repository’s checks and build. Report coverage, intentional exceptions, remaining gaps and evidence. Never infer complete coverage from a passing sample.

For release work follow the current request and repository process. Treat publishing packages, merging, syncing branches and deploying as separate actions requiring authorization. Verify the intended revision and report deployment only after confirmation.
