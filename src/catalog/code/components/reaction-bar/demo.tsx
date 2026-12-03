"use client";

import { ReactionBar } from "./index";

// Upstream preview: the bar centred on the stage, zoomed 1.3× (`.stage .reaction-demo .ui-rbc { zoom: 1.3 }`),
// with these counts and nothing pressed. It doesn't play by itself.
export function ReactionBarDemo() {
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] place-items-center [&_.ui-rbc]:[zoom:1.3]">
      <ReactionBar reactions={{ like: { count: 128 }, comment: { count: 24 }, repost: { count: 9 } }} />
    </div>
  );
}

export default ReactionBarDemo;
