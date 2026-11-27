import { bootSequence } from "@/data/boot-sequence";
import { buildPaths } from "@/data/build-paths";
import { modules } from "@/data/modules";
import { pipelineStages } from "@/data/pipeline";
import { composeBuildPath, type ComposedBuildPath } from "@/domain/build-path";
import type { BuildPathDefinition, ModuleDefinition, PipelineStage } from "@/types/forge";

/**
 * Camada de acesso a conteúdo. Hoje lê dados locais; amanhã pode ler de um
 * CMS ou API sem que páginas e componentes precisem mudar.
 */

export async function getModules(): Promise<ModuleDefinition[]> {
  return modules;
}

export async function getBuildPathDefinitions(): Promise<BuildPathDefinition[]> {
  return buildPaths;
}

export async function getComposedBuildPaths(): Promise<ComposedBuildPath[]> {
  const [defs, mods] = await Promise.all([getBuildPathDefinitions(), getModules()]);
  return defs.map((d) => composeBuildPath(d, mods));
}

export async function getPipelineStages(): Promise<PipelineStage[]> {
  return pipelineStages;
}

export async function getBootSequence() {
  return bootSequence;
}
