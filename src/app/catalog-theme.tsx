"use client";

import { createContext, useContext, useLayoutEffect, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Icon } from "./icons";

function applyTheme(light: boolean) {
  document.body.classList.toggle("light", light);
  document.body.classList.toggle("dark", !light);
  document.body.classList.toggle("scheme-light", light);
  document.body.classList.toggle("scheme-dark", !light);
}

let activeTransition: { view: ViewTransition; light: boolean } | undefined;

const Theme = createContext<{ light: boolean; setLight: (light: boolean) => void }>({ light: false, setLight: () => {} });

export function CatalogTheme({ children }: { children: ReactNode }) {
  const [light, setLight] = useState(false);
  useLayoutEffect(() => {
    applyTheme(light);
  }, [light]);
  return <Theme.Provider value={{ light, setLight }}>{children}</Theme.Provider>;
}

export function ThemeSwitch() {
  const { light, setLight } = useContext(Theme);

  function changeTheme(next: boolean, event: MouseEvent<HTMLButtonElement>) {
    if (next === (activeTransition?.light ?? light)) return;
    if (activeTransition || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      activeTransition?.view.skipTransition();
      activeTransition = undefined;
      setLight(next);
      return;
    }

    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 1;
    const root = document.documentElement;
    root.style.setProperty("--theme-reveal-origin", `${x}px ${y}px`);
    root.style.setProperty("--theme-reveal-radius", `${radius}px`);
    root.classList.add("theme-transition");

    const view = document.startViewTransition(() => {
      // Skipping a transition still runs its update callback.
      if (activeTransition?.view === view) flushSync(() => setLight(next));
    });
    activeTransition = { view, light: next };
    void view.ready.catch(() => {});
    function cleanUp() {
      if (activeTransition && activeTransition.view !== view) return;
      activeTransition = undefined;
      root.classList.remove("theme-transition");
      root.style.removeProperty("--theme-reveal-origin");
      root.style.removeProperty("--theme-reveal-radius");
    }
    void view.finished.then(cleanUp, cleanUp);
  }

  return (
    <div role="group" aria-label="Theme" className="flex rounded-full bg-raised p-0.5">
      <button type="button" aria-label="Light theme" aria-pressed={light} onClick={(event) => changeTheme(true, event)} className="grid size-6 cursor-pointer place-items-center rounded-full text-muted aria-pressed:bg-line aria-pressed:text-ink">
        <Icon name="sun" className="size-3.5" />
      </button>
      <button type="button" aria-label="Dark theme" aria-pressed={!light} onClick={(event) => changeTheme(false, event)} className="grid size-6 cursor-pointer place-items-center rounded-full text-muted aria-pressed:bg-line aria-pressed:text-ink">
        <Icon name="moon" className="size-3.5" />
      </button>
    </div>
  );
}
