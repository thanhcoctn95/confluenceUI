"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Icon } from "./icons";

const Theme = createContext<{ light: boolean; setLight: (light: boolean) => void }>({ light: false, setLight: () => {} });

export function CatalogTheme({ children }: { children: ReactNode }) {
  const [light, setLight] = useState(false);
  useEffect(() => {
    document.body.classList.toggle("light", light);
    document.body.classList.toggle("dark", !light);
    document.body.classList.toggle("scheme-light", light);
    document.body.classList.toggle("scheme-dark", !light);
  }, [light]);
  return <Theme.Provider value={{ light, setLight }}>{children}</Theme.Provider>;
}

export function ThemeSwitch() {
  const { light, setLight } = useContext(Theme);
  return (
    <div role="group" aria-label="Theme" className="flex rounded-full bg-raised p-0.5">
      <button type="button" aria-label="Light theme" aria-pressed={light} onClick={() => setLight(true)} className="grid size-6 cursor-pointer place-items-center rounded-full text-muted aria-pressed:bg-line aria-pressed:text-ink">
        <Icon name="sun" className="size-3.5" />
      </button>
      <button type="button" aria-label="Dark theme" aria-pressed={!light} onClick={() => setLight(false)} className="grid size-6 cursor-pointer place-items-center rounded-full text-muted aria-pressed:bg-line aria-pressed:text-ink">
        <Icon name="moon" className="size-3.5" />
      </button>
    </div>
  );
}
