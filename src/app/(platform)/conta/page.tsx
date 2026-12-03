import { redirect } from "next/navigation";
import { routes } from "@/config/site";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Endereço antigo: a conta virou Configurações. Mantém os avisos da volta do pagamento e da reativação. */
export default async function AccountPage({ searchParams }: Props) {
  const params = await searchParams;
  if (params.reativada === "1") redirect(`${routes.account}/privacidade?reativada=1`);
  redirect(params.pagamento === "ok" ? `${routes.accountPlan}?pagamento=ok` : routes.account);
}
