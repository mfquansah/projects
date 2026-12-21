import type { Metadata } from "next";
import { Eyebrow, SiteFooter, SiteNav } from "@/components/Marketing";

export const metadata: Metadata = { title: "About me | GameCompass", description: "A short introduction to Michael Quansah, the author of GameCompass." };

export default function About() {
  return (
    <>
      <SiteNav active="about" />
      <main className="mx-auto max-w-[760px] px-6 pb-8 pt-10 md:pt-14">
        <Eyebrow>About me</Eyebrow>
        <h1 className="mt-3.5 font-display text-[38px] font-extrabold leading-[1.06] tracking-tight sm:text-[52px]">Hi, I’m Michael Quansah.</h1>
        <p className="mt-6 text-lg leading-[1.7] text-[#C9CEE2]">My background spans product development, analytics, experimentation and AI, with experience at Google and GitLab.</p>
        <p className="mt-4 text-lg leading-[1.7] text-[#C9CEE2]">Throughout my career, I’ve been drawn to understanding users and translating what I learn into useful products. Outside of work, I enjoy exploring ideas, experimenting with technology and building solutions to problems I’m curious about.</p>
        <p className="mt-4 text-lg leading-[1.7] text-[#C9CEE2]">GameCompass is one of those explorations.</p>
        <h2 className="mt-12 font-display text-2xl font-bold">How this was built</h2>
        <p className="mt-3 text-lg leading-[1.7] text-[#C9CEE2]">I used generative AI throughout this project, from exploring ideas to implementation and testing. I directed the product vision, made the key decisions and reviewed what was produced. GameCompass is an independent portfolio project, not affiliated with Amazon Luna or any game publisher. It is a discovery prototype, not a live cloud-gaming service.</p>
        <p className="mt-8"><a href="https://michaelquansah.com/" className="inline-block rounded bg-violet px-7 py-4 text-[17px] font-extrabold text-ground hover:brightness-110">Explore my work at michaelquansah.com →</a></p>
      </main>
      <SiteFooter />
    </>
  );
}
