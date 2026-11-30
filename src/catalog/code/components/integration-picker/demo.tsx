/* Adapted from Affect UI (components/integration-picker-clean.tsx), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { IntegrationPicker } from "./index";
import "./index.css";

/* Local preview: the real picker at its natural width, with a back button like the source demo. */
export function IntegrationPickerDemo() {
  return (
    <div style={{ width: 660, maxWidth: "100%", margin: "0 auto" }}>
      <IntegrationPicker onBack={() => {}} />
    </div>
  );
}

export default IntegrationPickerDemo;
