"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { demoDescription, isReady, itemKey, type CatalogItem } from "./catalog";
import { Icon } from "./icons";

const Example = dynamic(() => import("./catalog-examples"), { ssr: false });

export function CatalogPreview({ item, thumbnail = false, theme }: { item: CatalogItem; thumbnail?: boolean; theme?: "light" | "dark" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const demo = !!demoDescription(item);
  const available = isReady(item);
  const key = itemKey(item);
  const stageTheme = thumbnail ? undefined : theme ?? "";

  useEffect(() => {
    const node = ref.current;
    if (!node || !thumbnail || !available) return;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "160px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [thumbnail, available]);

  return (
    <div ref={ref} data-catalog-stage="" data-checkpoint-stage={key === "components/agent-checkpoints" ? stageTheme : undefined} data-crew-stage={key === "components/agent-crew" ? stageTheme : undefined} data-fleet-stage={key === "components/agent-fleet" ? stageTheme : undefined} data-graph-stage={key === "components/agent-graph" ? stageTheme : undefined} data-sequence-stage={key === "components/agent-sequence" ? stageTheme : undefined} data-handoff-stage={key === "components/agent-handoff" ? stageTheme : undefined} inert={thumbnail ? true : undefined} aria-hidden={thumbnail ? true : undefined} className={thumbnail
      ? `grid aspect-[16/10] min-h-48 w-full grid-cols-1 place-items-center overflow-hidden rounded-lg border border-line bg-stage px-2 pb-2 xl:min-h-[230px] ${demo ? "items-start pt-11" : "pt-8"}`
      : "grid min-h-72 grid-cols-1 place-items-center overflow-x-auto rounded-[18px] border border-line bg-stage px-4 py-10 sm:min-h-96 sm:px-8"}>
      {available && (!thumbnail || near) && (
        <div className={`grid w-full min-w-0 max-w-full grid-cols-1 place-items-center ${thumbnail ? "[zoom:.78]" : "motion-safe:animate-catalog-in"}`}>
          <Example item={key} thumbnail={thumbnail} />
        </div>
      )}
      {!available && <div className="grid justify-items-center gap-2 text-xs text-muted"><span className="grid size-9 place-items-center rounded-lg border border-line bg-surface"><Icon name="eye" /></span>{thumbnail ? "No local preview yet" : "A local preview isn’t available yet."}</div>}
    </div>
  );
}
