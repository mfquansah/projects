import type { Metadata } from "next";
import { DraftBadge, Section } from "@/components/site/case/blocks";
import { Toc } from "@/components/site/case/Toc";
import { caseStudy } from "@/content/case-study";

export const metadata: Metadata = { title: "Product Case Study · Meridian" };

export default function CaseStudy() {
  const { eyebrow, title, intro, introDraft, sections } = caseStudy;
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-14 px-5 pb-6 pt-12 md:px-10 md:pt-14 lg:grid-cols-[200px_minmax(0,1fr)]">
      <div className="hidden lg:block"><Toc items={sections.map((s) => ({ id: s.id, title: s.title }))} /></div>
      <article className="min-w-0">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mb-3 mt-3.5 text-[clamp(34px,4.4vw,54px)] font-bold leading-[1.02] tracking-[-0.03em]">{title}</h1>
        <p className="mb-8 flex flex-wrap items-center gap-3 text-lg text-[#2c3646]">{intro}{introDraft && <DraftBadge />}</p>
        {sections.map((s, i) => <Section key={s.id} s={s} n={i + 1} />)}
      </article>
    </div>
  );
}
