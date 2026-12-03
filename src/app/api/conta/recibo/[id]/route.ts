import { NextResponse } from "next/server";
import { getSession } from "@/auth";
import { routes } from "@/config/site";
import { getPayment } from "@/integrations/asaas";
import { createClient } from "@/lib/supabase/server";

/** Só leva para páginas do próprio Asaas (comprovante ou fatura). */
const asaasUrl = (v: unknown) => {
  if (typeof v !== "string") return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && (u.hostname === "asaas.com" || u.hostname.endsWith(".asaas.com")) ? u.toString() : null;
  } catch {
    return null;
  }
};

/** Recibo de um pagamento do plano: confere que é da pessoa e abre o comprovante do Asaas. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const back = (why: string) => NextResponse.redirect(new URL(`${routes.accountPlan}?recibo=${why}`, request.url));
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return back("indisponivel");
  const session = await getSession();
  const supabase = session ? await createClient() : null;
  if (!session || !supabase) return NextResponse.redirect(new URL(`/entrar?next=${encodeURIComponent(routes.accountPlan)}`, request.url));
  const { data: mine } = await supabase.rpc("my_receipt", { p_payment: id });
  if (mine !== true) return back("indisponivel");
  try {
    const p = await getPayment(id);
    const url = asaasUrl(p.transactionReceiptUrl) ?? asaasUrl(p.invoiceUrl);
    return url ? NextResponse.redirect(url) : back("indisponivel");
  } catch {
    return back("indisponivel");
  }
}
