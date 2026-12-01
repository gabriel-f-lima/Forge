import { modules } from "@/data/modules";
import type { ModuleDefinition } from "@/types/forge";

/**
 * Camada de acesso a conteúdo. Hoje lê dados locais; amanhã pode ler de um
 * CMS ou API sem que páginas e componentes precisem mudar.
 */
export async function getModules(): Promise<ModuleDefinition[]> {
  return modules;
}
