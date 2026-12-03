/* Adapted from Affect UI (components/text-field-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState } from "react";
import { TextField } from "./index";
import "./demo.css";

/* The upstream preview: a settings form with five fields – a clearable name with a count, a URL with a prefix and a
   hint that turns into an error, an optional email that starts invalid, a password with reveal, and a read-only API
   key with copy. It doesn't play by itself. */
const SLUG = /^[a-z0-9-]*$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function TextFieldDemo() {
  const [name, setName] = useState("Maya Labs");
  const [slug, setSlug] = useState("maya-labs");
  const [email, setEmail] = useState("maya@acme");
  const [password, setPassword] = useState("orbit-lantern-42");

  return (
    <div className="tf-demo">
      <form className="tf-democ" onSubmit={(e) => e.preventDefault()} noValidate>
        <TextField label="Workspace name" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} counter clearable />
        <TextField
          label="Workspace URL"
          prefix="acme.app/"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          spellCheck={false}
          autoCapitalize="none"
          hint="Lowercase letters, numbers and dashes."
          error={SLUG.test(slug) ? undefined : "Only lowercase letters, numbers and dashes."}
        />
        <TextField
          label="Billing email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          optional
          error={email && !EMAIL.test(email) ? "Enter a full email, like maya@acme.com" : undefined}
          hint="Invoices go here."
        />
        <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        <TextField label="API key" value="aui_demo_4f9a2c71e8b3" readOnly copyable inputClassName="tf-democ__mono" />
      </form>
    </div>
  );
}
