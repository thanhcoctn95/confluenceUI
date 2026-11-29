import type { Metadata } from "next";
import { sortedCatalog } from "../catalog";
import { ManagerUI } from "./manager-ui";

export const metadata: Metadata = {
  title: "Component manager — Confluence UI",
  description: "Manage component status while developing Confluence UI.",
};

export default function ManagerPage() {
  return <ManagerUI items={sortedCatalog} dev={process.env.NODE_ENV !== "production"} />;
}
