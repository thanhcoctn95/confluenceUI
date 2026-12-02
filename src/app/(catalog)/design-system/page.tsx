import type { Metadata } from "next";
import OverviewPage from "./pages/design-system";

export const metadata: Metadata = { title: "Design System · Confluence UI" };

export default function DesignSystemPage() {
  return <OverviewPage />;
}
