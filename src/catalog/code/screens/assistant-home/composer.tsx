"use client";

import { useCallback, useLayoutEffect, useState } from "react";

/*
 * Stopgap for two Chat Composer props the local port doesn't have yet (upstream's composer has them):
 *   foot={node}  – the foot shows the given node instead of its folder/apps rows (`.ui-ccc__foot[data-custom]`)
 *   tray={false} – no foot at all, the root gets data-tray="off"
 * Call the returned ref on the element that directly holds <ChatComposer />; render the custom foot with
 * createPortal(node, foot). Once components/chat-composer takes `foot` and `tray`, pass them and delete this file.
 */
export function useComposerFoot(mode: "custom" | "off") {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [foot, setFoot] = useState<HTMLElement | null>(null);

  /* The composer's root and foot live as long as the composer does */
  const hostRef = useCallback((host: HTMLElement | null) => {
    const ccc = host?.querySelector<HTMLElement>(":scope > .ui-ccc") ?? null;
    setRoot(ccc);
    setFoot(ccc?.querySelector<HTMLElement>(".ui-ccc__foot") ?? null);
  }, []);

  useLayoutEffect(() => {
    if (!root || !foot) return;
    const rows = Array.from(foot.children).filter((el): el is HTMLElement => el.classList.contains("ui-ccc__row"));
    rows.forEach((row) => row.setAttribute("hidden", ""));
    if (mode === "off") {
      root.setAttribute("data-tray", "off");
      foot.setAttribute("hidden", "");
    } else {
      foot.setAttribute("data-custom", "");
    }
    return () => {
      rows.forEach((row) => row.removeAttribute("hidden"));
      root.removeAttribute("data-tray");
      foot.removeAttribute("data-custom");
      foot.removeAttribute("hidden");
    };
  }, [root, foot, mode]);

  return { hostRef, foot: mode === "custom" ? foot : null };
}
