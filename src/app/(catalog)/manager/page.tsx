import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalogDev } from "../../catalog-mode";
import { sortedCatalog } from "../../catalog";
import { ManagerUI } from "./manager-ui";

export const metadata: Metadata = {
  title: "Component manager — Confluence UI",
  description: "Manage component status while developing Confluence UI.",
};

export default function ManagerPage() {
  if (!catalogDev) notFound();
  return <ManagerUI items={sortedCatalog} />;
}
