/* Adapted from Affect UI (components/chat-composer demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { ChatComposer } from "./index";
import "./demo.css";

/* Upstream's preview: the composer with its defaults, nothing plays by itself */
export default function ChatComposerDemo() {
  return (
    <div className="chat-composer-demo" onClick={(event) => event.stopPropagation()}>
      <ChatComposer />
    </div>
  );
}
