import { getSession } from "@/auth";
import { startCheckout } from "@/features/billing/checkout";
import { json, sameOrigin } from "@/lib/http/same-origin";

/** Abre a página de pagamento do Asaas para o plano ou pacote escolhido. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json(403, { error: "Origem não permitida." });
  const session = await getSession();
  if (!session) return json(401, { error: "Entre na sua conta para assinar." });
  const raw = await request.text();
  if (raw.length > 4_000) return json(413, { error: "Pedido grande demais." });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: "Pedido inválido." });
  }
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 200) : "");
  if (body.terms !== true) return json(400, { error: "Aceite os Termos de compra para continuar." });
  const res = await startCheckout({
    userId: session.user.id,
    email: session.user.email,
    product: text(body.product),
    method: text(body.method),
    name: text(body.name),
    document: text(body.document),
    phone: text(body.phone),
    cep: text(body.cep),
    number: text(body.number),
    complement: text(body.complement),
    street: text(body.street),
    district: text(body.district),
  });
  return res.ok ? json(200, { url: res.url }) : json(400, { error: res.error, code: res.code });
}
