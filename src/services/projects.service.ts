import { showcaseProjects } from "@/data/projects";
import type { ShowcaseProject } from "@/types/forge";

export async function getShowcaseProjects(): Promise<ShowcaseProject[]> {
  return showcaseProjects;
}

export async function getFeaturedProject(): Promise<ShowcaseProject | null> {
  return showcaseProjects.find((p) => p.featured) ?? null;
}
