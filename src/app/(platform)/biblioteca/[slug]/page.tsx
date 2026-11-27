import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocView } from "@/features/library/doc/DocView";
import { getLibraryDoc, getLibraryEntries, getLibrarySlugs, getRelatedDocs } from "@/services/library.service";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  const slugs = await getLibrarySlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getLibraryDoc(slug);
  if (!doc) return {};
  return {
    title: doc.title,
    description: doc.description,
    alternates: { canonical: `/biblioteca/${doc.slug}` },
    openGraph: { type: "article", title: doc.title, description: doc.description, modifiedTime: doc.updatedAt },
  };
}

export default async function LibraryDocPage({ params }: Params) {
  const { slug } = await params;
  const doc = await getLibraryDoc(slug);
  if (!doc) notFound();
  const [linked, related] = await Promise.all([
    getLibraryEntries(doc.next.map((n) => n.slug).filter((s): s is string => !!s)),
    getRelatedDocs(doc),
  ]);
  return <DocView doc={doc} linked={linked} related={related} />;
}
