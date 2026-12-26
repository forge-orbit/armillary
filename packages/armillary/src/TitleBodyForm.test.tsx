import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TitleBodyForm } from "./TitleBodyForm.tsx";

describe("TitleBodyForm", () => {
  it("does not render a conflict warning when latest matches the session base", () => {
    const html = renderToStaticMarkup(
      <TitleBodyForm
        idPrefix="edit-issue"
        titleLabel="Title"
        bodyLabel="Body"
        bodyRows={5}
        submitLabel="Save issue"
        fallbackError="Could not save."
        initialTitle="Original title"
        initialBody="Original body"
        latestTitle="Original title"
        latestBody="Original body"
        onReloadLatest={vi.fn<() => void>()}
        onSubmit={async () => {}}
      />,
    );

    expect(html).not.toContain("data-editor-conflict-warning");
    expect(html).not.toContain("Reload latest");
  });

  it("warns and offers reload when remote title, body, or extra fields diverge", () => {
    const html = renderToStaticMarkup(
      <TitleBodyForm
        idPrefix="edit-knowledge"
        titleLabel="Title"
        bodyLabel="Markdown content"
        bodyRows={5}
        submitLabel="Save knowledge"
        fallbackError="Could not save."
        initialTitle="Original title"
        initialBody="Original body"
        latestTitle="Updated elsewhere"
        latestBody="Original body"
        extraDirty
        conflictTitle="This document was updated while you were editing"
        onReloadLatest={vi.fn<() => void>()}
        onSubmit={async () => {}}
      />,
    );

    expect(html).toContain("data-editor-conflict-warning");
    expect(html).toContain("This document was updated while you were editing");
    expect(html).toContain("Your unsaved edits are preserved.");
    expect(html).toContain("Reload latest");
  });

  it("warns when only extraConflict changed remotely", () => {
    const html = renderToStaticMarkup(
      <TitleBodyForm
        idPrefix="edit-knowledge"
        titleLabel="Title"
        bodyLabel="Markdown content"
        bodyRows={5}
        submitLabel="Save knowledge"
        fallbackError="Could not save."
        initialTitle="Original title"
        initialBody="Original body"
        latestTitle="Original title"
        latestBody="Original body"
        extraConflict
        onReloadLatest={vi.fn<() => void>()}
        onSubmit={async () => {}}
      />,
    );

    expect(html).toContain("data-editor-conflict-warning");
    expect(html).toContain("Reload to see the latest version before saving.");
  });

  it("renders extraFields, createMore checkbox, and secondaryAction", () => {
    const html = renderToStaticMarkup(
      <TitleBodyForm
        idPrefix="new-issue"
        titleLabel="Title"
        bodyLabel="Description"
        bodyRows={4}
        submitLabel="Create issue"
        fallbackError="Could not create."
        extraFields={<Text as="p">Extra field slot</Text>}
        createMore={{ value: true, onChange: () => {} }}
        secondaryAction={<Button type="button" variant="secondary" label="Cancel" />}
        onSubmit={() => {}}
      />,
    );

    expect(html).toContain("Extra field slot");
    expect(html).toContain("Create more");
    expect(html).toContain("Cancel");
  });
});
