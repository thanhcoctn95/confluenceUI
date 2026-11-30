/* Adapted from Affect UI (components/integration-settings-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import "./index.css";

/*
 * Integration Settings – one connected service: on/off switch, API key, a validated site address, a time
 * zone picker and a save bar that only appears once something changed.
 */

export type IntegrationValues = { enabled?: boolean; siteUrl?: string; timeZone?: string; apiKey?: string };
export type IntegrationSettingsProps = {
  name?: string;
  logo?: ReactNode;
  count?: number;
  meta?: string;
  defaultValues?: Partial<IntegrationValues>;
  siteHint?: string;
  timeZones?: string[];
  onGenerateKey?: () => string | Promise<string>;
  onSave?: (values: IntegrationValues) => void | Promise<void>;
  onToggle?: (enabled: boolean) => void;
  className?: string;
};

const DEFAULT_ZONES = [
  "(GMT +01:00) Berlin",
  "(GMT +00:00) London",
  "(GMT -05:00) New York",
  "(GMT +05:30) Bengaluru",
  "(GMT +09:00) Tokyo",
];

export function IntegrationSettings({
  name = "Shopify store",
  logo = "S",
  count = 128,
  meta = "Connected on March 4, 2026 at 09:12",
  defaultValues,
  siteHint = "Your store's primary domain from Settings › Domains",
  timeZones = DEFAULT_ZONES,
  onGenerateKey,
  onSave,
  onToggle,
  className,
}: IntegrationSettingsProps) {
  const initial: IntegrationValues = {
    enabled: defaultValues?.enabled ?? true,
    siteUrl: defaultValues?.siteUrl ?? "lumen-studio.com",
    timeZone: defaultValues?.timeZone ?? timeZones[0],
    apiKey: defaultValues?.apiKey ?? "",
  };
  const [values, setValues] = useState<IntegrationValues>(initial);
  const [saved, setSaved] = useState<IntegrationValues>(initial);
  const [zonesOpen, setZonesOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  const valid = !values.siteUrl || /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(values.siteUrl);

  const patch = (part: Partial<IntegrationValues>) => setValues((v) => ({ ...v, ...part }));
  const toggle = () => {
    const next = !values.enabled;
    patch({ enabled: next });
    onToggle?.(next);
    setNotice(next ? `${name} enabled` : `${name} paused`);
  };
  const generate = async () => {
    const key = (await onGenerateKey?.()) ?? `sk_live_${Math.random().toString(36).slice(2, 12)}`;
    patch({ apiKey: key });
    setNotice("New API key generated – copy it now");
  };
  const save = async () => {
    if (!valid) return;
    await onSave?.(values);
    setSaved(values);
    setNotice("Settings saved");
  };
  const discard = () => { setValues(saved); setNotice("Changes discarded"); };

  const onKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { setZonesOpen(false); setNotice(""); }
  };

  return (
    <section className={["ui-isc", className].filter(Boolean).join(" ")} aria-label={`${name} settings`} data-enabled={values.enabled || undefined} onKeyDown={onKeys}>
      <div className="ui-isc__card">
        <header className="ui-isc__head">
          <span className="ui-isc__logo" aria-hidden="true">{logo}</span>
          <span className="ui-isc__who"><b>{name}</b>{count != null && <i>{count}</i>}<span>{values.enabled ? meta : "Paused – no requests are sent"}</span></span>
          <button type="button" className="ui-isc__switch" role="switch" aria-checked={!!values.enabled} aria-label={`Enable ${name}`} data-on={values.enabled || undefined} onClick={toggle}><i /></button>
        </header>

        {values.enabled ? (
          <div className="ui-isc__fields">
            <label className="ui-isc__field">
              <span>API key</span>
              <span className="ui-isc__input-wrap">
                <input value={values.apiKey ?? ""} placeholder="Generate a new API key" aria-label="API key" onChange={(e) => patch({ apiKey: e.target.value })} />
                <button type="button" aria-label="Generate API key" onClick={generate}><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="6" cy="6" r="3.2" /><path d="m8.5 8.5 5 5M11 11l1.5-1.5M12.5 12.5 14 11" /></svg></button>
              </span>
              {values.apiKey && <em className="ui-isc__copied">Copy this key now – it will not be shown again</em>}
            </label>

            <label className="ui-isc__field">
              <span>Site address</span>
              <span className="ui-isc__input-wrap" data-invalid={!valid || undefined}>
                <i className="ui-isc__prefix">https://</i>
                <input value={(values.siteUrl ?? "").replace(/^https?:\/\//, "")} aria-label="Site address" aria-invalid={!valid || undefined} aria-describedby="ui-isc-hint" onChange={(e) => patch({ siteUrl: e.target.value })} />
                {valid && <b className="ui-isc__valid" aria-hidden="true">✓</b>}
              </span>
              <em className="ui-isc__hint" id="ui-isc-hint">{valid ? siteHint : "Enter a valid domain, e.g. lumen-studio.com"}</em>
            </label>

            <div className="ui-isc__field">
              <span>Time zone</span>
              <div className="ui-isc__zone-wrap">
                <button type="button" className="ui-isc__zone" aria-haspopup="listbox" aria-expanded={zonesOpen} onClick={() => setZonesOpen(!zonesOpen)}>{values.timeZone}<span aria-hidden="true">⌄</span></button>
                {zonesOpen && (
                  <div className="ui-isc__zones" role="listbox" aria-label="Time zones">
                    {timeZones.map((zone) => <button key={zone} type="button" role="option" aria-selected={zone === values.timeZone} data-on={zone === values.timeZone || undefined} onClick={() => { patch({ timeZone: zone }); setZonesOpen(false); }}>{zone}</button>)}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <p className="ui-isc__paused">Turn {name} back on to edit its settings.</p>
        )}

        <footer className="ui-isc__foot" data-open={dirty || undefined}>
          {dirty && <><span>Unsaved changes</span><button type="button" className="ui-isc__discard" onClick={discard}>Discard</button><button type="button" className="ui-isc__save" disabled={!valid} onClick={save}>Save</button></>}
        </footer>
      </div>
      <p className="ui-isc__sr" role="status" aria-live="polite">{notice}</p>
    </section>
  );
}

/** Alias kept for the catalog, which imports this preview by its demo name. */
export const IntegrationSettingsDemo = IntegrationSettings;
export default IntegrationSettings;
