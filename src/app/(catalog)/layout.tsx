import type { ReactNode } from "react";
import { CatalogShell } from "../catalog-shell";

export default function CatalogLayout({ children }: { children: ReactNode }) {
  return <CatalogShell>{children}</CatalogShell>;
}
