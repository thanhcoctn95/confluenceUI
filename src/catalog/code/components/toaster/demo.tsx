/* Adapted from Affect UI (components/toaster-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useId, useRef } from "react";
import { Toaster, toast, type ToastId, type ToastOptions } from "./index";
import "./demo.css";

/*
 * Upstream's preview: a "Q3 Board Report" card with four buttons and an inline, top-center stack under it.
 * It plays itself once after mounting – "Draft saved" at 0.5 s, "File moved to trash" (with Undo) at 1.3 s and
 * the upload promise toast at 2.1 s (resolves after 2.4 s), each kept for 9 s. Sync always fails after 2.2 s.
 */

const wait = (ms: number, fail = false) =>
  new Promise<void>((resolve, reject) => window.setTimeout(() => (fail ? reject(new Error("Timeout")) : resolve()), ms));

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

const PATHS = {
  save: "M6 4h9.5L20 8.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 4v4.5h7V4M8 20v-6h8v6",
  trash: "M4.5 7h15M10 11v5.5M14 11v5.5M6 7l.8 11.2A2 2 0 0 0 8.8 20h6.4a2 2 0 0 0 2-1.8L18 7M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2",
  upload: "M12 15V4M7.5 8.5 12 4l4.5 4.5M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15",
  sync: "M19.5 12a7.5 7.5 0 0 1-13.3 4.8M4.5 12a7.5 7.5 0 0 1 13.3-4.8M18 3.5v4h-4M6 20.5v-4h4",
  doc: "M7 3.5h7l4.5 4.5v11a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5zM14 3.5V8h4.5M8.5 12.5h7M8.5 16h5",
};

export default function ToasterDemo() {
  const stack = useId();
  const sent = useRef(new Set<ToastId>());
  const opts = (extra: ToastOptions = {}): ToastOptions => ({ toaster: stack, ...extra });
  const track = (id: ToastId) => sent.current.add(id);

  const save = (extra?: ToastOptions) =>
    track(toast.success("Draft saved", opts({ description: "Q3 Board Report · all changes kept", ...extra })));
  const remove = (extra?: ToastOptions) =>
    track(
      toast("File moved to trash", {
        ...opts(extra),
        description: "Budget-2027.xlsx",
        icon: <Icon d={PATHS.trash} />,
        action: {
          label: "Undo",
          onClick: () => track(toast.success("File restored", opts({ description: "Budget-2027.xlsx is back in Reports" }))),
        },
      }),
    );
  const upload = (extra?: ToastOptions) => {
    const id = `${stack}-upload-${Date.now()}`;
    track(id);
    toast.promise(
      wait(2400),
      {
        loading: { title: "Uploading report…", description: "Q3-Board-Report.pdf · 4.2 MB" },
        success: { title: "Report uploaded", description: "Shared with 4 people in Finance" },
        error: "Upload failed",
      },
      { ...opts(extra), id },
    );
  };
  const sync = () => {
    const id = `${stack}-sync-${Date.now()}`;
    track(id);
    toast.promise(
      wait(2200, true),
      {
        loading: "Syncing with Google Drive…",
        success: "Synced",
        error: { title: "Couldn't sync", description: "Google Drive didn't respond. Try again in a minute." },
      },
      opts({ id }),
    );
  };

  useEffect(() => {
    const timers = [
      window.setTimeout(() => save({ duration: 9000 }), 500),
      window.setTimeout(() => remove({ duration: 9000 }), 1300),
      window.setTimeout(() => upload({ duration: 9000 }), 2100),
    ];
    const ids = sent.current;
    return () => {
      timers.forEach(clearTimeout);
      ids.forEach((id) => toast.dismiss(id));
      ids.clear();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- plays once on mount, like upstream

  return (
    <div className="toaster-demo toaster-demo--clean">
      <div className="toaster-demo__col">
        <div className="toaster-demo__panel">
          <div className="toaster-demo__card">
            <div className="toaster-demo__head">
              <span className="toaster-demo__doc">
                <Icon d={PATHS.doc} />
              </span>
              <div className="toaster-demo__meta">
                <span className="toaster-demo__name">Q3 Board Report</span>
                <span className="toaster-demo__sub">Finance · edited 2 min ago</span>
              </div>
            </div>
            <div className="toaster-demo__grid">
              <button type="button" className="toaster-demo__btn" onClick={() => save()}>
                <Icon d={PATHS.save} />
                Save draft
              </button>
              <button type="button" className="toaster-demo__btn" onClick={() => remove()}>
                <Icon d={PATHS.trash} />
                Delete file
              </button>
              <button type="button" className="toaster-demo__btn" onClick={() => upload()}>
                <Icon d={PATHS.upload} />
                Upload report
              </button>
              <button type="button" className="toaster-demo__btn" onClick={sync}>
                <Icon d={PATHS.sync} />
                Sync
              </button>
            </div>
          </div>
          <p className="toaster-demo__foot">
            Press <kbd>F8</kbd> to jump to notifications
          </p>
        </div>
        <div className="toaster-demo__slot">
          <Toaster id={stack} inline position="top-center" />
        </div>
      </div>
    </div>
  );
}

export { ToasterDemo };
