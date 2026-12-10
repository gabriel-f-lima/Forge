import { findPlan, hostingPackages } from "@/data/plans";
import { validCpf } from "@/features/affiliates/config";

/** O que se compra pelo Asaas. Preços vêm da página de Planos (fonte única). */
export type ProductId = "explorer" | "builder" | "forge" | "prospect_basic" | "prospect_pro" | "essencial" | "crescimento" | "negocios";
export interface Product {
  id: ProductId;
  kind: "plan" | "hosting";
  name: string;
  firstCents: number;
  monthlyCents: number;
  note?: string;
}

const cents = (reais: number) => Math.round(reais * 100);

export function getProduct(id: string): Product | null {
  const plan = findPlan(id);
  if (plan?.price) {
    return {
      id: plan.id,
      kind: "plan",
      name: `FORGE · Plano ${plan.name}`,
      monthlyCents: cents(plan.price.monthly),
      firstCents: cents(plan.price.first ?? plan.price.monthly),
      note: plan.price.note,
    };
  }
  const pkg = hostingPackages.find((h) => h.id === id);
  if (pkg) {
    const sites = `${pkg.sites} ${pkg.sites === 1 ? "site" : "sites"}`;
    return { id: pkg.id, kind: "hosting", name: `FORGE · Hospedagem ${pkg.name} (${sites})`, firstCents: cents(pkg.price), monthlyCents: cents(pkg.price) };
  }
  return null;
}

export const formatCents = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);

/** CNPJ numérico ou alfanumérico (Receita, 2026): 12 caracteres + 2 dígitos verificadores. */
export function validCnpj(value: string): boolean {
  const v = value.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(v) || /^(.)\1{13}$/.test(v)) return false;
  const dv = (len: number) => {
    const weights = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((acc, w, i) => acc + (v.charCodeAt(i) - 48) * w, 0);
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === Number(v[12]) && dv(13) === Number(v[13]);
}

/** Celular/telefone com DDD (10 ou 11 dígitos, sem o 55), ou null. */
export function normalizeBrPhone(value: string): string | null {
  let d = value.replace(/\D/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  if (d.length !== 10 && d.length !== 11) return null;
  if (/^0/.test(d) || /^(\d)\1+$/.test(d)) return null;
  return d;
}

/** CPF ou CNPJ só com números/letras, ou null se inválido. */
export function normalizeDocument(value: string): string | null {
  const v = value.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (v.length === 11 && validCpf(v)) return v;
  if (v.length === 14 && validCnpj(v)) return v;
  return null;
}
