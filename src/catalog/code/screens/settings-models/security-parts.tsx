/* Adapted from Affect UI (screens/settings-security), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import "./security.css";

import { useEffect, useRef } from "react";
import { Loading, Skeleton } from "../app-shell";
import { SettingsSkeletonLine } from "../settings-profile/settings-rows";

/*
 * The helpers upstream's Settings Models imports from the Settings Security chunk, with its CSS (security.css).
 * A faithful copy until screens/settings-security is ported – then import them from there and delete this file.
 */

/**
 * Focus for buttons that open an inline form: returns `register(key)` for each opener's ref. When `open` goes from a
 * key back to null (the form closed), the opener of that key gets focus again.
 */
export function useReturnFocus<K extends string>(open: K | null) {
  const openers = useRef<Partial<Record<K, HTMLElement | null>>>({});
  const previous = useRef(open);
  useEffect(() => {
    if (!open && previous.current) openers.current[previous.current]?.focus();
    previous.current = open;
  }, [open]);
  return (key: K) => (el: HTMLElement | null) => {
    openers.current[key] = el;
  };
}

/**
 * Call before removing a row: once it's gone, focus moves to the remove button now at the same place (or the last
 * one), else to the list itself – or, when the whole list went, to the first button of what replaced it.
 */
export function focusAfterRemove(button: HTMLElement | null, selector = ".ui-ss-remove") {
  const list = button?.closest<HTMLElement>("[role=table], [role=list], section");
  if (!button || !list) return;
  const current =
    button.closest(selector) ?? button.closest("[role=row], [role=listitem], .ui-sg-row")?.querySelector(selector);
  const index = [...list.querySelectorAll(selector)].indexOf(current as Element);
  const parent = list.parentElement;
  const position = parent ? [...parent.children].indexOf(list) : -1;
  setTimeout(() => {
    if (!list.isConnected) return parent?.children[position]?.querySelector("button")?.focus();
    const buttons = [...list.querySelectorAll<HTMLElement>(selector)];
    const next = buttons[Math.max(0, Math.min(index, buttons.length - 1))];
    if (next) return next.focus();
    list.tabIndex = -1;
    list.focus();
  });
}

export type SkeletonEmptyProps = {
  /** Announced while loading */
  label: string;
  /** Widths of the title, text and button shapes */
  title?: number;
  text?: number;
  action?: number;
};

/** An empty state while loading: icon, title, text and button as gray shapes */
export function SkeletonEmpty({ label, title = 96, text = 280, action = 88 }: SkeletonEmptyProps) {
  return (
    <Loading label={label} className="ui-as-empty">
      <Skeleton width={42} height={42} radius={11} />
      <b className="ui-as-empty__title">
        <SettingsSkeletonLine width={title} />
      </b>
      <p className="ui-as-empty__text">
        <SettingsSkeletonLine width={text} />
      </p>
      <Skeleton className="ui-ss-skel-btn" width={action} height={24} radius={6} />
    </Loading>
  );
}
