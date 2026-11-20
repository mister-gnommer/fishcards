import Markdown from "react-markdown";

/** Allows web/mail links and relative references that stay on this origin. */
export function cardUrl(url: string) {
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

export function CardMarkdown({ children }: { children: string }) {
  return <Markdown disallowedElements={["img"]} urlTransform={cardUrl}>{children}</Markdown>;
}
