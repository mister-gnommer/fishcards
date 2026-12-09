import "server-only";

import type { ReactElement } from "react";
import Markdown from "react-markdown";

/** Allows web/mail links and relative references that stay on this origin. */
export function cardUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url, "https://fishcards.invalid");
    if (!["http:", "https:", "mailto:"].includes(parsed.protocol)) {
      return undefined;
    }
    if (/^[a-z][a-z\d+.-]*:/i.test(url) || parsed.origin === "https://fishcards.invalid") {
      return url;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

/** Preserves Markdown list markers after Tailwind Preflight resets them. */
export function CardMarkdown({ children, className }: { children: string; className: string }): ReactElement {
  return (
    <div className={`[&_ul]:list-inside [&_ul]:list-disc [&_ol]:list-inside [&_ol]:list-decimal ${className}`}>
      <Markdown disallowedElements={["img"]} urlTransform={cardUrl}>{children}</Markdown>
    </div>
  );
}
