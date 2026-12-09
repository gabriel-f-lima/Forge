import type { NextRequest } from "next/server";
import { referralRedirect } from "@/features/affiliates/referral-link";

/** forgebuild.com.br/r/<tópico>/demo: guarda o afiliado (como o link normal) e abre a demonstração. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  return referralRedirect(request, (await params).code, "/demo");
}
