import { MatrixDivider } from "@/components/matrix/MatrixDivider";
import { AffiliateBanner } from "@/features/affiliates/AffiliateBanner";
import { BuildSelector } from "@/features/home/BuildSelector";
import { Ecosystem } from "@/features/home/Ecosystem";
import { FinalCta } from "@/features/home/FinalCta";
import { Hero } from "@/features/home/Hero";
import { IdeaToProduct } from "@/features/home/IdeaToProduct";
import { RealProjects } from "@/features/home/RealProjects";
import { getBootSequence, getComposedBuildPaths, getModules, getPipelineStages } from "@/services/content.service";
import { getShowcaseProjects } from "@/services/projects.service";

export default async function HomePage() {
  const [boot, paths, stages, modules, projects] = await Promise.all([
    getBootSequence(),
    getComposedBuildPaths(),
    getPipelineStages(),
    getModules(),
    getShowcaseProjects(),
  ]);

  const moduleRefs = modules.map(({ id, name, code }) => ({ id, name, code }));

  return (
    <>
      <Hero bootLines={boot} modules={moduleRefs} />
      <BuildSelector paths={paths} />
      <MatrixDivider seed={3} index="→" label="Construção" />
      <IdeaToProduct stages={stages} modules={moduleRefs} />
      <MatrixDivider seed={7} index="→" label="Sistema" />
      <Ecosystem modules={modules} />
      <MatrixDivider seed={11} index="→" label="Prova" />
      <RealProjects projects={projects} />
      <AffiliateBanner />
      <FinalCta />
    </>
  );
}
