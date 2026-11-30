import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { checkAreaAccess, getSession } from "@/auth";
import { getArea } from "@/config/areas";
import { canReadDoc, OPEN_DOCS } from "@/features/library/access";
import { DocView } from "@/features/library/doc/DocView";
import { LockedDoc } from "@/features/library/doc/LockedDoc";
import { getLibraryDoc, getLibraryEntries, getRelatedDocs } from "@/services/library.service";

type Params = { params: Promise<{ slug: string }> };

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
  // conferido no servidor a cada acesso: sem plano, só a prévia é enviada
  const session = await getSession();
  if (!canReadDoc(doc.slug, session)) {
    return <LockedDoc doc={doc} signedIn={!!session} open={await getLibraryEntries([...OPEN_DOCS])} />;
  }
  const [linked, related] = await Promise.all([
    getLibraryEntries(doc.next.map((n) => n.slug).filter((s): s is string => !!s)),
    getRelatedDocs(doc),
  ]);
  return <DocView doc={doc} linked={linked} related={related} askAgent={checkAreaAccess(getArea("agente"), session).allowed} />;
}
