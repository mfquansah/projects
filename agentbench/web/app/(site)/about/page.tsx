import { loadEvidence } from "@/lib/data";
export const metadata = { title: "About Me · AgentBench" };
export default function About() {
  const ev = loadEvidence(); const ran = ev.status === "ok" && ev.data.counts.runs_executed > 0;
  return (
    <article className="mx-auto max-w-[680px] px-4 py-14 text-[16px] leading-relaxed sm:px-8 [&_p]:mt-4">
      <div className="label">About Me</div>
      <h1 className="mt-2 text-[34px] font-medium leading-tight text-ink">Michael Quansah</h1>
      <p>I work at the intersection of product management, data and AI. At Google and GitLab, my work focused on understanding users, building internal products, measuring their performance and using emerging capabilities to improve everyday workflows.</p>
      <p>I’m particularly interested in how AI can make products and the people using them more effective. Outside of work, I enjoy exploring ideas, building practical solutions and testing them with data. AgentBench brings together my interests in product strategy, experimentation, AI evaluation and responsible adoption.</p>
      <p><b>Explore more of my work:</b> <a className="text-blue underline" href="https://michaelquansah.com/">michaelquansah.com</a></p>
      <h2 className="mt-12 text-xl font-medium text-ink">How this was built</h2>
      <p>I built AgentBench with the help of generative AI, which I used for planning, development, writing and testing. I directed the product decisions, reviewed the work and decided what to ship. {ran ? "The evaluation results, where published, come from actual controlled runs and independent checks." : "The evaluation design requires actual controlled runs and independent checks before results are published."}</p>
    </article>
  );
}
