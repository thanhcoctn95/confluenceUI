/* Adapted from Affect UI (components/tag-input-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState } from "react";
import { TagInput } from "./index";
import "./demo.css";

/* The upstream preview: a small form with two tag inputs – email invites with avatars, a space/comma/new-line split,
   a lowercase normaliser, an email check and a limit of 10, and free-text labels marked optional.
   Both start with two chips. It doesn't play by itself. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function TagInputDemo() {
  const [people, setPeople] = useState(["maya@acme.com", "jonas@acme.com"]);
  const [labels, setLabels] = useState(["Onboarding", "Q4 launch"]);
  return (
    <div className="tag-demo">
      <form className="tag-democ" onSubmit={(e) => e.preventDefault()}>
        <TagInput
          label="Invite people"
          value={people}
          onChange={setPeople}
          placeholder="name@company.com"
          avatar
          splitOnSpace
          max={10}
          normalize={(t) => t.trim().toLowerCase()}
          validate={(t) => (EMAIL.test(t) ? true : `“${t}” doesn't look like an email address.`)}
          hint="Paste a whole list – commas, spaces or new lines."
        />
        <TagInput
          label="Labels"
          value={labels}
          onChange={setLabels}
          placeholder="Add a label"
          optional
          hint="Press Enter or a comma after each one."
        />
      </form>
    </div>
  );
}
