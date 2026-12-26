import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Stack, StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { Plus } from "lucide-react";
import { useState } from "react";
import { TextField } from "./fields.tsx";

export const MAX_KNOWLEDGE_TAGS = 10;

export const KNOWLEDGE_TAG_PATTERN = /^[a-z0-9][a-z0-9-]{0,47}$/;

export function isValidKnowledgeTag(tag: string): boolean {
  return KNOWLEDGE_TAG_PATTERN.test(tag);
}

export function parseKnowledgeTagTokens(raw: string): string[] {
  return raw
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0);
}

export interface KnowledgeTagsInputProps {
  id: string;
  tags: readonly string[];
  onChange: (next: string[]) => void;
  isDisabled?: boolean;
  maxTags?: number;
}

export function KnowledgeTagsInput({
  id,
  tags,
  onChange,
  isDisabled = false,
  maxTags = MAX_KNOWLEDGE_TAGS,
}: KnowledgeTagsInputProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string>();

  function commitRaw(raw: string) {
    const candidates = parseKnowledgeTagTokens(raw);
    if (candidates.length === 0) {
      setDraft("");
      setError(undefined);
      return;
    }

    const next = [...tags];
    for (const candidate of candidates) {
      if (next.includes(candidate)) continue;
      if (!isValidKnowledgeTag(candidate)) {
        setError(
          "Use a lowercase slug tag: letters, digits or hyphens, starting with a letter or digit, up to 48 characters.",
        );
        return;
      }
      if (next.length >= maxTags) {
        setError(`Attach at most ${maxTags} tags.`);
        return;
      }
      next.push(candidate);
    }

    onChange(next);
    setDraft("");
    setError(undefined);
  }

  function removeTag(tagToRemove: string) {
    onChange(tags.filter((tag) => tag !== tagToRemove));
    setError(undefined);
  }

  const atLimit = tags.length >= maxTags;

  return (
    <Stack gap={2} data-knowledge-tags-input="">
      <Stack direction="horizontal" gap={2} align="end" wrap="wrap">
        <StackItem size="fill">
          <TextField
            id={id}
            label="Tags (optional)"
            description={`Comma-separated lowercase slugs (max ${maxTags}). Press Enter or click Add.`}
            value={draft}
            isDisabled={isDisabled || atLimit}
            placeholder={
              atLimit ? `Maximum of ${maxTags} tags reached` : "architecture, runbooks, api"
            }
            onChange={(value) => {
              if (value.includes(",")) {
                commitRaw(value);
                return;
              }
              setDraft(value);
              if (error !== undefined) setError(undefined);
            }}
            onEnter={() => commitRaw(draft)}
            width="100%"
            {...(error !== undefined ? { status: { type: "error" as const, message: error } } : {})}
          />
        </StackItem>
        <Button
          type="button"
          variant="secondary"
          label="Add tag"
          icon={<Icon icon={Plus} />}
          isDisabled={isDisabled || atLimit || draft.trim().length === 0}
          onClick={() => commitRaw(draft)}
        />
      </Stack>

      {tags.length > 0 && (
        <Stack
          direction="horizontal"
          gap={1.5}
          wrap="wrap"
          align="center"
          aria-label="Selected tags"
        >
          {tags.map((tag) => (
            <Token
              key={tag}
              label={tag}
              color="gray"
              size="sm"
              isDisabled={isDisabled}
              onRemove={() => removeTag(tag)}
              data-knowledge-tag-pill={tag}
            />
          ))}
          <Text as="span" type="supporting" size="xsm" color="secondary">
            {tags.length} / {maxTags}
          </Text>
        </Stack>
      )}
    </Stack>
  );
}
