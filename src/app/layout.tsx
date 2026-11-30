import type { Metadata } from "next";
import { CatalogShell } from "./catalog-shell";
import { CatalogTheme } from "./catalog-theme";
import { CatalogStatusProvider } from "./catalog-status";
import { readCatalogStatuses } from "./status-overrides";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://confluence-ui.vercel.app"),
  title: "Confluence UI — Free React components for AI products",
  description: "Browse the Confluence UI catalog of React and Tailwind CSS components, screens, blocks, illustrations, and motion.",
  openGraph: { type: "website", siteName: "Confluence UI" },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/favicon.svg" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const statuses = await readCatalogStatuses();
  return (
    <html lang="en" className="bg-shell antialiased" suppressHydrationWarning>
      <body className="dark scheme-dark min-h-dvh bg-shell font-sans text-ink" suppressHydrationWarning>
        <CatalogTheme>
          <CatalogStatusProvider initialStatuses={statuses}><CatalogShell>{children}</CatalogShell></CatalogStatusProvider>
        </CatalogTheme>
      </body>
    </html>
  );
}
