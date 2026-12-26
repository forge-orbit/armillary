import { Card } from "@astryxdesign/core/Card";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { Tooltip } from "@astryxdesign/core/Tooltip";
import { createElement, type ReactNode, useEffect, useId, useMemo, useState } from "react";
import ReactMarkdown, { type Components, type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useResolvedAppearance } from "./appearance.tsx";
import { actorLabel, type MentionActor, mentionToken } from "./mentions.ts";

export interface IssueReference {
  id: string;
  number: number;
  identifier: string;
  title: string;
}

interface MdastNode {
  type: string;
  value?: string;
  url?: string;
  title?: string;
  children?: MdastNode[];
}

const SKIP_REF_PARENTS = new Set(["link", "linkReference", "code", "inlineCode", "definition"]);

function createIssueRefPlugin(
  issueRefs: readonly IssueReference[],
  resolveIssueUrl: (ref: IssueReference) => string,
) {
  const byNumber = new Map<number, IssueReference>();
  const byIdentifier = new Map<string, IssueReference>();
  for (const ref of issueRefs) {
    byNumber.set(ref.number, ref);
    byIdentifier.set(ref.identifier.toUpperCase(), ref);
  }
  const pattern = /(?<![\w/])(?:#(\d+)|([A-Z][A-Z0-9]{1,9}-\d+))\b/g;

  function transformChildren(parent: MdastNode) {
    if (!Array.isArray(parent.children) || SKIP_REF_PARENTS.has(parent.type)) return;
    const next: MdastNode[] = [];
    for (const child of parent.children) {
      if (child.type !== "text" || typeof child.value !== "string") {
        transformChildren(child);
        next.push(child);
        continue;
      }
      const text = child.value;
      pattern.lastIndex = 0;
      let cursor = 0;
      let matched = false;
      for (const match of text.matchAll(pattern)) {
        const start = match.index;
        const raw = match[0];
        const numGroup = match[1];
        const keyGroup = match[2];
        const ref =
          numGroup !== undefined
            ? byNumber.get(Number(numGroup))
            : keyGroup !== undefined
              ? byIdentifier.get(keyGroup.toUpperCase())
              : undefined;
        if (ref === undefined) continue;
        matched = true;
        if (start > cursor) {
          next.push({ type: "text", value: text.slice(cursor, start) });
        }
        next.push({
          type: "link",
          url: resolveIssueUrl(ref),
          title: `${ref.identifier}: ${ref.title}`,
          children: [{ type: "text", value: raw }],
        });
        cursor = start + raw.length;
      }
      if (!matched) {
        next.push(child);
      } else if (cursor < text.length) {
        next.push({ type: "text", value: text.slice(cursor) });
      }
    }
    parent.children = next;
  }

  return () => (tree: MdastNode) => {
    transformChildren(tree);
  };
}

const SKIP_MENTION_PARENTS = new Set(["link", "linkReference", "code", "inlineCode", "definition"]);
const MENTION_PATTERN = /(?<![\w/.@+-])@([a-z0-9][a-z0-9-]{0,38})/gi;

export const mentionUrl = (actor: MentionActor): string =>
  `/mentions/${actor.type}/${encodeURIComponent(actor.id)}`;

function createMentionPlugin(
  actors: readonly MentionActor[],
  resolveMentionUrl: (actor: MentionActor) => string,
) {
  const byToken = new Map<string, MentionActor>();
  for (const actor of actors) {
    byToken.set(mentionToken(actor).toLowerCase(), actor);
  }

  function transformChildren(parent: MdastNode) {
    if (!Array.isArray(parent.children) || SKIP_MENTION_PARENTS.has(parent.type)) return;
    const next: MdastNode[] = [];
    for (const child of parent.children) {
      if (child.type !== "text" || typeof child.value !== "string") {
        transformChildren(child);
        next.push(child);
        continue;
      }
      const text = child.value;
      MENTION_PATTERN.lastIndex = 0;
      let cursor = 0;
      let matched = false;
      for (const match of text.matchAll(MENTION_PATTERN)) {
        const start = match.index;
        const raw = match[0];
        const actor = byToken.get(raw.toLowerCase());
        if (actor === undefined) continue;
        matched = true;
        if (start > cursor) next.push({ type: "text", value: text.slice(cursor, start) });
        const label = actorLabel(actor);
        next.push({
          type: "link",
          url: resolveMentionUrl(actor),
          title: `${label} — ${actor.type === "agent" ? "Agent" : "Human"}`,
          children: [{ type: "text", value: raw }],
        });
        cursor = start + raw.length;
      }
      if (!matched) next.push(child);
      else if (cursor < text.length) next.push({ type: "text", value: text.slice(cursor) });
    }
    parent.children = next;
  }

  return () => (tree: MdastNode) => {
    transformChildren(tree);
  };
}

/** Reject dangerous schemes and protocol-relative URLs while keeping relative and http(s)/mailto/tel links. */
export function safeMarkdownUrl(url: string): string {
  // eslint-disable-next-line no-control-regex -- intentional: strip control characters from untrusted URLs.
  const value = url.replace(/[\u0000-\u001f\u007f]+/g, "").trim();
  if (value.startsWith("//")) return "";
  const colon = value.indexOf(":");
  const boundaries = [value.indexOf("/"), value.indexOf("?"), value.indexOf("#")].filter(
    (index) => index >= 0,
  );
  const firstBoundary =
    boundaries.length === 0 ? Number.POSITIVE_INFINITY : Math.min(...boundaries);

  if (colon >= 0 && colon < firstBoundary) {
    return /^(https?|mailto|tel):/i.test(value) ? value : "";
  }
  return value;
}

const defaultIssueUrl = (ref: IssueReference): string => `/issues/${ref.id}`;

let initializedTheme: "light" | "dark" | null = null;
const mermaidCache = new Map<string, string>();
let mermaidQueue: Promise<void> = Promise.resolve();

function diagramId(source: string, instanceId: string): string {
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) | 0;
  }
  const safeSuffix = instanceId.replace(/[^a-zA-Z0-9_-]/g, "");
  return `armillary-mermaid-${Math.abs(hash).toString(36)}-${safeSuffix}`;
}

function renderMermaid(
  source: string,
  scheme: "light" | "dark",
  instanceId: string,
): Promise<string> {
  const cacheKey = `${scheme}:${source}`;
  const cached = mermaidCache.get(cacheKey);
  if (cached !== undefined) return Promise.resolve(cached);

  const run = async (): Promise<string> => {
    const again = mermaidCache.get(cacheKey);
    if (again !== undefined) return again;

    const { default: mermaid } = await import("mermaid");
    if (initializedTheme !== scheme) {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: scheme === "dark" ? "dark" : "neutral",
      });
      initializedTheme = scheme;
    }
    const { svg } = await mermaid.render(diagramId(source, instanceId), source);
    mermaidCache.set(cacheKey, svg);
    return svg;
  };

  const result = mermaidQueue.then(run, run);
  mermaidQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

type MermaidResult =
  | { key: string; status: "error" }
  | { key: string; status: "ready"; svg: string };

function MermaidDiagram({ source }: { source: string }) {
  const scheme = useResolvedAppearance();
  const instanceId = useId();
  const cacheKey = `${scheme}:${source}`;
  const cachedSvg = mermaidCache.get(cacheKey);
  const [result, setResult] = useState<MermaidResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (mermaidCache.has(cacheKey)) {
      return () => {
        cancelled = true;
      };
    }

    renderMermaid(source, scheme, instanceId)
      .then((svg) => {
        if (!cancelled) setResult({ key: cacheKey, status: "ready", svg });
      })
      .catch(() => {
        if (!cancelled) setResult({ key: cacheKey, status: "error" });
      });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, instanceId, scheme, source]);

  const svg =
    cachedSvg !== undefined
      ? cachedSvg
      : result?.key === cacheKey && result.status === "ready"
        ? result.svg
        : undefined;

  if (result?.key === cacheKey && result.status === "error" && svg === undefined) {
    return createElement("pre", { "data-mermaid-error": "" }, source);
  }
  if (svg === undefined) {
    return (
      <Text as="p" display="block" type="supporting" color="secondary" data-mermaid-pending="">
        Rendering diagram…
      </Text>
    );
  }
  return createElement("figure", {
    "data-mermaid": "",
    role: "img",
    "aria-label": "Mermaid diagram",
    dangerouslySetInnerHTML: { __html: svg },
  });
}

function buildComponents(
  isAttachmentUrl: ((url: string) => boolean) | undefined,
  mentionUrls: ReadonlyMap<string, MentionActor>,
): Components {
  return {
    h1({ children }) {
      return (
        <Heading level={2} color="inherit">
          {children}
        </Heading>
      );
    },
    h2({ children }) {
      return (
        <Heading level={3} color="inherit">
          {children}
        </Heading>
      );
    },
    h3({ children }) {
      return (
        <Heading level={4} color="inherit">
          {children}
        </Heading>
      );
    },
    h4({ children }) {
      return (
        <Heading level={5} color="inherit">
          {children}
        </Heading>
      );
    },
    p({ children }) {
      return (
        <Text as="p" display="block" type="body" color="inherit">
          {children}
        </Text>
      );
    },
    blockquote({ children }) {
      return (
        <Card variant="muted" padding={3}>
          <Stack gap={1.5}>{children}</Stack>
        </Card>
      );
    },
    hr() {
      return <Divider />;
    },
    pre({ children }: { children?: ReactNode }) {
      return <>{children}</>;
    },
    table({ children, node: _node, ...props }) {
      return <Stack isScrollable>{createElement("table", props, children)}</Stack>;
    },
    code({ className, children, node: _node }) {
      const language = /language-([\w-]+)/.exec(className ?? "")?.[1];
      const text = typeof children === "string" ? children : "";
      if (language === "mermaid") {
        return <MermaidDiagram source={text.replace(/\n$/, "")} />;
      }
      if (language !== undefined || text.endsWith("\n")) {
        return (
          <Stack data-code-block="">
            <CodeBlock
              code={text.replace(/\n$/, "")}
              language={language ?? "plaintext"}
              hasLanguageLabel={language !== undefined}
              width="100%"
            />
          </Stack>
        );
      }
      return <Code size="inherit">{children}</Code>;
    },
    a({ href, title, children, node: _node, ...props }) {
      if (!href) {
        return (
          <Text as="span" type="inherit" color="secondary">
            {children}
          </Text>
        );
      }
      const mentionActor = mentionUrls.get(href);
      if (mentionActor !== undefined) {
        const kind = mentionActor.type;
        const label =
          typeof children === "string"
            ? children
            : Array.isArray(children)
              ? children.filter((part) => typeof part === "string").join("")
              : "";
        return (
          <Tooltip content={title ?? label}>
            <Token
              label={label}
              color={kind === "agent" ? "teal" : "blue"}
              size="sm"
              data-mention=""
              data-mention-kind={kind}
            />
          </Tooltip>
        );
      }
      if (href.startsWith("/") && !href.startsWith("//")) {
        const link = (
          <Link href={href}>
            <Text as="span" type="inherit" color="inherit">
              {children}
            </Text>
          </Link>
        );
        return title ? <Tooltip content={title}>{link}</Tooltip> : link;
      }
      return createElement(
        "a",
        { href, title, target: "_blank", rel: "noopener noreferrer", ...props },
        children,
      );
    },
    img({ alt, src }) {
      // Only Consumer-approved attachment URLs become <img> elements;
      // external hotlinks stay plain text so Markdown cannot place tracking pixels.
      if (typeof src === "string" && isAttachmentUrl?.(src) === true) {
        return createElement("img", {
          src,
          alt: alt ?? "",
          loading: "lazy",
          decoding: "async",
          "data-armillary-attachment": "true",
        });
      }
      return (
        <Text as="span" type="inherit" color="secondary">
          {alt === undefined || alt === "" ? "[image]" : `[image: ${alt}]`}
        </Text>
      );
    },
  };
}

export interface MarkdownProps {
  children: string;
  issueRefs?: readonly IssueReference[];
  mentionActors?: readonly MentionActor[];
  /** Consumer callback authorizing trusted attachment image URLs. External hotlinks remain text. */
  isAttachmentUrl?: (url: string) => boolean;
  /** Consumer callback mapping an issue reference to its URL. Defaults to `/issues/${ref.id}`. */
  resolveIssueUrl?: (ref: IssueReference) => string;
  /** Consumer callback mapping a mention actor to its URL. Defaults to `mentionUrl`. */
  resolveMentionUrl?: (actor: MentionActor) => string;
}

export function Markdown({
  children,
  issueRefs,
  mentionActors,
  isAttachmentUrl,
  resolveIssueUrl = defaultIssueUrl,
  resolveMentionUrl = mentionUrl,
}: MarkdownProps) {
  const mentionUrls = useMemo(() => {
    const map = new Map<string, MentionActor>();
    if (mentionActors !== undefined) {
      for (const actor of mentionActors) {
        map.set(resolveMentionUrl(actor), actor);
      }
    }
    return map;
  }, [mentionActors, resolveMentionUrl]);
  const components = useMemo(
    () => buildComponents(isAttachmentUrl, mentionUrls),
    [isAttachmentUrl, mentionUrls],
  );
  const plugins: NonNullable<Options["remarkPlugins"]> = [remarkGfm];
  if (issueRefs !== undefined && issueRefs.length > 0) {
    plugins.push(createIssueRefPlugin(issueRefs, resolveIssueUrl));
  }
  if (mentionActors !== undefined && mentionActors.length > 0) {
    plugins.push(createMentionPlugin(mentionActors, resolveMentionUrl));
  }
  return (
    <Stack gap={2} data-markdown="">
      <ReactMarkdown remarkPlugins={plugins} components={components} urlTransform={safeMarkdownUrl}>
        {children}
      </ReactMarkdown>
    </Stack>
  );
}
