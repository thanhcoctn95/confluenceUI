"use client";

import { useSyncExternalStore } from "react";
import { itemKey, type CatalogItem } from "./catalog";

const storageKey = "confluence-ui:bookmarks";
const empty = () => "[]";
let memory: string | null = null;

function snapshot() {
  if (memory !== null) return memory;
  try { return localStorage.getItem(storageKey) ?? empty(); }
  catch { return empty(); }
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(storageKey, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(storageKey, notify);
  };
}

function decode(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === "string") : [];
  } catch { return []; }
}

export function useBookmarks() {
  return decode(useSyncExternalStore(subscribe, snapshot, empty));
}

export function toggleSaved(item: CatalogItem) {
  const saved = decode(snapshot());
  const key = itemKey(item);
  const next = JSON.stringify(saved.includes(key) ? saved.filter((entry) => entry !== key) : [...saved, key]);
  try { localStorage.setItem(storageKey, next); memory = null; }
  catch { memory = next; }
  window.dispatchEvent(new Event(storageKey));
}
