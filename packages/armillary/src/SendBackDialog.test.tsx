import { Text } from "@astryxdesign/core/Text";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SendBackDialog, sendBackDialogSubtitle } from "./SendBackDialog.tsx";

describe("sendBackDialogSubtitle", () => {
  it("states that sending back moves the issue to Todo, never In Progress", () => {
    const withAgent = sendBackDialogSubtitle("Claude Code");
    expect(withAgent).toContain("Claude Code");
    expect(withAgent).toContain("Todo");
    expect(withAgent.toLowerCase()).not.toContain("in progress");

    const generic = sendBackDialogSubtitle();
    expect(generic).toContain("Todo");
    expect(generic.toLowerCase()).not.toContain("in progress");

    const blank = sendBackDialogSubtitle("   ");
    expect(blank).toBe(generic);
  });

  it("renders cleanly with Astryx Text", () => {
    expect(renderToStaticMarkup(<Text>{sendBackDialogSubtitle("Codex")}</Text>)).toContain(
      "moves back to Todo",
    );
  });
});

describe("SendBackDialog", () => {
  it("renders closed and open states cleanly via SSR", () => {
    const closedHtml = renderToStaticMarkup(
      <SendBackDialog
        isOpen={false}
        onOpenChange={() => {}}
        issue={{ id: "i-1", identifier: "ARM-42" }}
        agentName="Claude Code"
        onSendBack={() => {}}
      />,
    );
    expect(closedHtml).not.toContain('open=""');
    expect(closedHtml).not.toContain("Tell Claude Code what needs to change");

    const openHtml = renderToStaticMarkup(
      <SendBackDialog
        isOpen
        onOpenChange={() => {}}
        issue={{ id: "i-1", identifier: "ARM-42" }}
        agentName="Claude Code"
        onSendBack={() => {}}
      />,
    );
    expect(openHtml).toContain("Send ARM-42 back for changes");
    expect(openHtml).toContain("Tell Claude Code what needs to change");
    expect(openHtml).toContain("Send back");
  });
});
