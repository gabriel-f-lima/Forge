import { Affiliates } from "@/features/landing/Affiliates";
import { Faq } from "@/features/landing/Faq";
import { Features } from "@/features/landing/Features";
import { FinalCta } from "@/features/landing/FinalCta";
import { Gallery } from "@/features/landing/Gallery";
import { Hero } from "@/features/landing/Hero";
import { HowItWorks } from "@/features/landing/HowItWorks";
import { Platform } from "@/features/landing/Platform";
import { Pricing } from "@/features/landing/Pricing";
import { TechStrip } from "@/features/landing/TechStrip";
import { Turn } from "@/features/landing/Turn";

/** Página inicial: o caminho da venda (achar, criar, publicar, fechar) e o produto de verdade. */
export default function HomePage() {
  return (
    <>
      <Hero />
      <TechStrip />
      <Turn />
      <HowItWorks />
      <Platform />
      <Gallery />
      <Features />
      {/* afiliados antes dos preços: quem chega até aqui vê primeiro que dá para ganhar indicando */}
      <Affiliates />
      <Pricing />
      <Faq />
      <FinalCta />
    </>
  );
}
