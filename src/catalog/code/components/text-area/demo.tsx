/* Adapted from Affect UI (components/text-area-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState } from "react";
import { TextArea } from "./index";
import "./demo.css";

/* The upstream preview: a form with two fields – company context that grows between 3 and 7 lines, counts toward
   2,000 characters and can be given more room, and an optional reviewer note that ⌘/Ctrl+Enter sends. It doesn't
   play by itself. */
const context = `We're Acme, a 40-person B2B company selling scheduling software to clinics in Germany and Austria.
Common terms: MRR, churn, onboarding call, practice (= customer).
Answer in English unless someone writes in German.`;

export default function TextAreaDemo() {
  const [about, setAbout] = useState(context);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <div className="ta-demo">
      <form className="ta-democ" onSubmit={(e) => e.preventDefault()}>
        <TextArea
          label="Company context"
          value={about}
          onChange={(e) => setAbout(e.target.value)}
          hint="Added to every chat in this workspace."
          maxLength={2000}
          counter
          minRows={3}
          maxRows={7}
          expandable
          expandedRows={12}
        />
        <TextArea
          label="Note for the reviewer"
          optional
          value={note}
          minRows={2}
          placeholder="What should they look at first?"
          onChange={(e) => {
            setNote(e.target.value);
            setSent(false);
          }}
          onSubmitShortcut={(v) => {
            if (v.trim()) {
              setNote("");
              setSent(true);
            }
          }}
          hint={sent ? "Sent – thanks!" : "⌘ Enter to send"}
        />
      </form>
    </div>
  );
}
