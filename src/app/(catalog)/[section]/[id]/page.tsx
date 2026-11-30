import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { catalog } from "../../../catalog";
import { CatalogDetail } from "../../../catalog-detail";

type Params = { section: string; id: string };

export function generateStaticParams(): Params[] {
  return catalog.map(({ section, id }) => ({ section, id }));
}

function findItem({ section, id }: Params) {
  return catalog.find((item) => item.section === section && item.id === id);
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const item = findItem(await params);
  return item ? { title: `${item.name} — Confluence UI`, description: item.description } : {};
}

export default async function ItemPage({ params }: { params: Promise<Params> }) {
  const item = findItem(await params);
  if (!item) notFound();
  return <CatalogDetail item={item} />;
}
