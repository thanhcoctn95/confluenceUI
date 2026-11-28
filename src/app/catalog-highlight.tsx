import type { ReactNode } from "react";
import { refractor } from "refractor/core";
import css from "refractor/css";
import tsx from "refractor/tsx";

type Token = ReturnType<typeof refractor.highlight>["children"][number];

refractor.register(css);
refractor.register(tsx);

function renderToken(token: Token, index: number): ReactNode {
  if (token.type === "text") return token.value;
  if (token.type === "element") {
    const classes = token.properties.className;
    return <span key={index} className={Array.isArray(classes) ? classes.join(" ") : undefined}>{token.children.map(renderToken)}</span>;
  }
  return null;
}

export default function HighlightedCode({ source, path }: { source: string; path: string }) {
  const extension = path.split(".").at(-1);
  const language = extension === "ts" ? "typescript" : extension;
  return language && refractor.registered(language) ? refractor.highlight(source, language).children.map(renderToken) : source;
}
