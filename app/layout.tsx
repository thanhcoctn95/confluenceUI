import type { Metadata } from "next";
import { CatalogShell } from "./catalog-shell";
import { CatalogTheme } from "./catalog-theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Confluence UI — Free React components for AI products",
  description: "Browse the Confluence UI catalog of React and Tailwind CSS components, screens, blocks, illustrations, and motion.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="bg-shell antialiased" suppressHydrationWarning>
      <body className="dark scheme-dark min-h-dvh bg-shell font-sans text-ink" suppressHydrationWarning>
        <CatalogTheme><CatalogShell>{children}</CatalogShell></CatalogTheme>
      </body>
    </html>
  );
}
