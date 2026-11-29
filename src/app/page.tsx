import { SectionNavigation } from "@/components/section-navigation";
import { HeroBuque } from "@/components/sections/hero-buque";
import { DevocionalSection } from "@/components/sections/devocional-section";
import { GirassolGallery } from "@/components/sections/girassol-gallery";
import { ProposalFinale } from "@/components/sections/proposal-finale";

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#buque">Pular para o conteúdo</a>
      <SectionNavigation />
      <main className="experience-main">
        <HeroBuque />
        <DevocionalSection />
        <GirassolGallery />
        <ProposalFinale />
      </main>
    </>
  );
}
