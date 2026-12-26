import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { describeHistoryEvent, type HistoryEventItem, HistoryList } from "./HistoryList.tsx";
import { type InvitationItem, InvitationList } from "./InvitationList.tsx";

const sampleEvent: HistoryEventItem = {
  id: "ev-1",
  kind: "project_activity",
  type: "issue_review_handoff",
  actor: { displayName: "Ada Lovelace", avatarUrl: null },
  subject: null,
  scope: { name: "Armillary" },
  level: null,
  previousLevel: null,
  summary: "Ready for screenshot review",
  createdAt: "2026-12-26T10:00:00.000Z",
};

const invitations: InvitationItem[] = [
  {
    id: "inv-1",
    email: "alice@example.com",
    status: "pending",
    invitedBy: { email: "admin@example.com" },
    target: { kind: "workspace", name: "Forge Orbit" },
    grants: [{ kind: "workspace_membership" }],
    delivery: { status: "sent", attemptedAt: "2026-12-26T09:00:00.000Z" },
    createdAt: "2026-12-26T08:00:00.000Z",
    expiresAt: "2026-12-30T08:00:00.000Z",
    acceptedAt: null,
    declinedAt: null,
    revokedAt: null,
    expiredAt: null,
  },
  {
    id: "inv-2",
    email: "bob@example.com",
    status: "accepted",
    invitedBy: { email: "admin@example.com" },
    target: { kind: "installation" },
    grants: [{ kind: "installation_account" }],
    delivery: { status: "failed", attemptedAt: null },
    createdAt: "2026-12-20T08:00:00.000Z",
    expiresAt: "2026-12-24T08:00:00.000Z",
    acceptedAt: "2026-12-21T08:00:00.000Z",
    declinedAt: null,
    revokedAt: null,
    expiredAt: null,
  },
];

describe("HistoryList", () => {
  it("describes events and renders empty and populated lists", () => {
    expect(describeHistoryEvent(sampleEvent)).toBe("Ada Lovelace handed issue off for review");

    const emptyHtml = renderToStaticMarkup(
      <HistoryList events={[]} emptyMessage="Nothing recorded yet." />,
    );
    expect(emptyHtml).toContain("Nothing recorded yet.");

    const listHtml = renderToStaticMarkup(<HistoryList events={[sampleEvent]} />);
    expect(listHtml).toContain('data-history-panel=""');
    expect(listHtml).toContain("Ready for screenshot review");
    expect(listHtml).toContain("Activity · Armillary");
  });
});

describe("InvitationList", () => {
  it("renders empty embedded/standalone, error banner, and populated table states", () => {
    const emptyEmbedded = renderToStaticMarkup(
      <InvitationList invitations={[]} emptyMessage="No invites" embedded />,
    );
    expect(emptyEmbedded).toContain("No invites");
    expect(emptyEmbedded).not.toContain("Invitation history");

    const emptyStandalone = renderToStaticMarkup(
      <InvitationList invitations={[]} emptyMessage="No invites" />,
    );
    expect(emptyStandalone).toContain("Invitation history");

    const listHtml = renderToStaticMarkup(
      <InvitationList
        invitations={invitations}
        emptyMessage="No invites"
        error="Rate limit exceeded"
        onResend={() => {}}
        onRevoke={() => {}}
      />,
    );
    expect(listHtml).toContain('data-feedback-banner="error"');
    expect(listHtml).toContain("Rate limit exceeded");
    expect(listHtml).toContain("alice@example.com");
    expect(listHtml).toContain("bob@example.com");
    expect(listHtml).toContain("Email sent");
    expect(listHtml).toContain("Email failed");
    expect(listHtml).toContain("Resend");
    expect(listHtml).toContain("Revoke");
  });
});
