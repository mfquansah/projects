import SiteHeader from "@/components/SiteHeader";

export const metadata = { title: "About | CourtIQ", description: "About Michael Quansah, the author of CourtIQ." };

export default function About() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 pb-24 pt-16">
        <h1 className="text-5xl font-light tracking-tight sm:text-6xl">Hi, I&apos;m Michael Quansah.</h1>
        <div className="mt-8 space-y-5 text-xl leading-relaxed text-paper-dim">
          <p>My background spans product development, analytics, experimentation and AI, with experience at Google and GitLab.</p>
          <p>Throughout my career, I&apos;ve been drawn to understanding users and translating what I learn into useful products. Outside of work, I enjoy exploring ideas, experimenting with technology and building solutions to problems I&apos;m curious about.</p>
          <p>CourtIQ is one of those explorations.</p>
        </div>
        <p className="mt-10"><a href="https://michaelquansah.com/" className="border border-mint px-7 py-3.5 text-mint hover:bg-mint hover:text-ink-950" rel="noopener">Explore my work</a></p>
      </main>
    </>
  );
}
