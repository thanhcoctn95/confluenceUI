/* Adapted from Affect UI (screens/settings-security), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useRef } from "react";

/*
 * The two focus helpers upstream's Settings Privacy imports from the Settings Security chunk. screens/settings-security
 * keeps them private (not exported), so this is a typed copy without any CSS side effects; once settings-security
 * exports them, import them from there and delete this file.
 */

/**
 * Hands focus back when an inline confirmation closes: `refFor(key)` registers the button that opened it; once
 * `open` turns falsy, the button registered under the previous key gets focus.
 */
export function useReturnFocus<K extends string>(open: K | false | null) {
  const buttons = useRef<Partial<Record<K, HTMLElement | null>>>({});
  const previous = useRef(open);
  useEffect(() => {
    if (!open && previous.current) buttons.current[previous.current]?.focus();
    previous.current = open;
  }, [open]);
  return (key: K) => (el: HTMLElement | null) => {
    buttons.current[key] = el;
  };
}

/**
 * Call before removing a row: once it's gone, focus moves to the button matching `selector` now at the same place
 * (or the last one), else to the list itself – or, when the whole list went, to the first button of what replaced it.
 */
export function focusAfterRemove(button: HTMLElement | null | undefined, selector = ".ui-ss-remove") {
  const list = button?.closest<HTMLElement>("[role=table], [role=list], section");
  if (!button || !list) return;
  const own = button.closest(selector) ?? button.closest("[role=row], [role=listitem], .ui-sg-row")?.querySelector(selector);
  const index = [...list.querySelectorAll(selector)].indexOf(own as Element);
  const parent = list.parentElement;
  const position = parent ? [...parent.children].indexOf(list) : -1;
  setTimeout(() => {
    if (!list.isConnected) {
      parent?.children[position]?.querySelector("button")?.focus();
      return;
    }
    const left = [...list.querySelectorAll<HTMLElement>(selector)];
    const next = left[Math.max(0, Math.min(index, left.length - 1))];
    if (next) return next.focus();
    list.tabIndex = -1;
    list.focus();
  });
}
