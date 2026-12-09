import type { NextRequest } from "next/server";
import { referralRedirect } from "@/features/affiliates/referral-link";

/**
 * Link de afiliado: forgebuild.com.br/r/<tópico>. Guarda o tópico num cookie
 * (30 dias, só o servidor lê) e leva para a página inicial. A conta só é ligada
 * ao afiliado no primeiro login (e se for nova).
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  return referralRedirect(request, (await params).code, "/");
}
