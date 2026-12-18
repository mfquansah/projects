/**
 * All Product Case Study copy lives here. Replace the text freely: the page layout renders whatever sections,
 * in whatever order, with whatever blocks you give it. Set `draft: false` on a section once its text is final
 * (this removes the "Draft placeholder" label).
 *
 * Current text is placeholder drawn from docs/01-product-definition.md and docs/decisions.md. Nothing here is a measured result.
 */

export type Block =
  | { kind: "prose"; paragraphs: string[] }
  | { kind: "callout"; text: string }
  | { kind: "bullets"; items: string[] }
  | { kind: "useCases"; rows: { name: string; situation: string; policy: "Read only" | "Ask first" | "Never" }[] }
  | { kind: "decisions"; rows: { decision: string; alternatives: string; why: string }[] };

export interface Section {
  id: string;
  title: string;
  draft: boolean;
  blocks: Block[];
}

export const caseStudy = {
  eyebrow: "Product Case Study",
  title: "Making a card membership feel like it is on your side",
  intro: "How the Meridian concept was framed, built and tested.",
  introDraft: true,
  sections: [
    {
      id: "motivation",
      title: "Motivation",
      draft: true,
      blocks: [
        {
          kind: "prose",
          paragraphs: [
            "Members have to go looking for value: check transactions, hunt for offers, read benefit terms, call support. Most unused value is never claimed. It isn't hard to claim; nothing told the member it existed at the moment it mattered.",
            "Surprises, such as a price increase or an unfamiliar charge, are found late, if ever.",
          ],
        },
      ],
    },
    {
      id: "hypothesis",
      title: "Product hypothesis",
      draft: true,
      blocks: [
        {
          kind: "callout",
          text: "An assistant that notices, explains and offers to act, with the member in control, raises benefit use and trust more than a reactive chat assistant does.",
        },
      ],
    },
    {
      id: "use-cases",
      title: "Core use cases",
      draft: true,
      blocks: [
        {
          kind: "useCases",
          rows: [
            { name: "Unused benefit nudge", situation: "A $50 monthly dining credit is unredeemed while the member spends $420 on dining.", policy: "Read only" },
            { name: "Subscription price change", situation: "A recurring charge rises from $14.99 to $24.99. The assistant explains the change and offers options.", policy: "Ask first" },
            { name: "Trip preparation", situation: "A flight purchase is detected. The assistant lists the benefits that apply and offers reminders.", policy: "Ask first" },
          ],
        },
      ],
    },
    {
      id: "decisions",
      title: "Product and technical decisions",
      draft: true,
      blocks: [
        {
          kind: "decisions",
          rows: [
            { decision: "Build a proactive membership assistant, not another concierge", alternatives: "Transaction resolution; agentic shopping and payments; proactive financial companion", why: "Plays to product analytics and customer-behavior strengths and differentiates from a concierge." },
            { decision: "A mobile-first web app on Vercel", alternatives: "Not recorded", why: "A reviewer can open a link and use it immediately." },
            { decision: "Synthetic data; every external action simulated", alternatives: "Not recorded", why: "Safety and feasibility. It also keeps the product's risk profile fixed." },
            { decision: "No issuer branding in the prototype", alternatives: "Not recorded", why: "So it can't be mistaken for an official product." },
          ],
        },
      ],
    },
    {
      id: "trust",
      title: "Designing for trust",
      draft: true,
      blocks: [
        {
          kind: "bullets",
          items: [
            "Every recommendation shows why: the data it used.",
            "Anything that acts needs explicit approval, every time. The permission check sits outside the model.",
            "Moving money and changing credentials are never allowed.",
            "The assistant says it doesn't know rather than guessing.",
          ],
        },
      ],
    },
    {
      id: "measurement",
      title: "Measurement strategy",
      draft: true,
      blocks: [
        {
          kind: "prose",
          paragraphs: [
            "Placeholder. Product metrics and AI-quality metrics are defined in the product definition. The Evaluation Lab shows what has actually been measured so far, and separates observed results from proposed targets.",
          ],
        },
      ],
    },
    {
      id: "roadmap",
      title: "Limitations and future roadmap",
      draft: true,
      blocks: [
        {
          kind: "bullets",
          items: [
            "Synthetic members and data. Actions are simulated.",
            "The evaluation covers 36 cases and one model, with mechanical checks.",
            "Not yet built: the product-analytics and experiment simulator, an activity log with undo, and a judge-model review of answer quality.",
          ],
        },
      ],
    },
  ] satisfies Section[],
};
