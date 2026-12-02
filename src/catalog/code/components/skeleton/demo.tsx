"use client";

import { Skeleton } from "./index";

// Placeholder preview – rebuilt from the upstream preview during the port.
export default function SkeletonDemo() {
  return <div className="flex w-56 items-center gap-3"><Skeleton width={35} height={35} radius="50%" /><div className="flex-1 space-y-2"><Skeleton line /><Skeleton line width="60%" /></div></div>;
}
