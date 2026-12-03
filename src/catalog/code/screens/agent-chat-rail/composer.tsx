"use client";

import { useCallback } from "react";

/*
 * Stopgap for Chat Composer's `tray={false}`, which upstream's composer has and components/chat-composer doesn't yet:
 * no foot under the card (folder and apps rows) and data-tray="off" on the root. Put the returned ref on the element
 * that directly holds <ChatComposer />. Once the component takes `tray`, pass tray={false} and delete this file.
 */
export function useComposerTrayOff() {
  return useCallback((host: HTMLElement | null) => {
    const root = host?.querySelector<HTMLElement>(":scope > .ui-ccc");
    if (!root) return;
    const foot = root.querySelector<HTMLElement>(".ui-ccc__foot");
    root.dataset.tray = "off";
    /* its stylesheet sets display on the foot, which would override [hidden] */
    if (foot) foot.style.display = "none";
    return () => {
      delete root.dataset.tray;
      if (foot) foot.style.removeProperty("display");
    };
  }, []);
}

/** Stopgap: upstream's composer keeps focus in its field after sending; components/chat-composer drops it */
export function refocusComposer(host: HTMLElement | null) {
  host?.querySelector<HTMLTextAreaElement>('.ui-ccc textarea[aria-label="Message"]')?.focus();
}
