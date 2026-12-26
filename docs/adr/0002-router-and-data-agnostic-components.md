---
status: accepted
---

# Keep Armillary components router-agnostic and data-agnostic

Armillary Components must be usable by any React Consumer without pulling in Orrery's backend contract, HTTP client, TanStack Router, or TanStack Query. We chose to import `Link` directly from `@astryxdesign/core/Link` (so Consumers supply routing via Astryx's `<LinkProvider>`), exclude Orrery's `api.ts` and router `Link.tsx` adapter from Armillary, replace TanStack Query in Markdown Mermaid rendering with local React state/effect caching, and define standalone structural TypeScript types for statuses, priorities, actors, and mentions.

## Consequences

- Standalone structural types remain TypeScript-assignable with Orrery's contract types without creating a package dependency on `@orrery/contract`.
- Markdown accepts optional Consumer callbacks for attachment URL checks, issue links, and mention links.
- Consumers retain full ownership of routing, permissions, data fetching, and mutations.
