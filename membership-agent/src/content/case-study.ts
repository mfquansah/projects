/**
 * All Product Case Study copy lives here. Edit the words freely: the page renders whatever sections, in whatever
 * order, with whichever blocks are listed. Set `draft: true` on a section to show a "Draft placeholder" label.
 */
import type { FlowData, TableData } from "./types";

export type Block =
  | { kind: "prose"; paragraphs: string[] }
  | { kind: "table"; table: TableData }
  | { kind: "flow"; flow: FlowData }
  | { kind: "bullets"; intro?: string; items: string[] }
  | { kind: "action"; label: string; href: string };

export interface Section {
  id: string;
  title: string;
  draft: boolean;
  blocks: Block[];
}

export const caseStudy = {
  eyebrow: "Product Case Study",
  title: "Meridian: What if your credit card could think ahead?",
  subtitle: "An exploration of proactive, agentic AI in financial services.",
  byline: "By Michael Quansah | December 2026",
  sections: [
    {
      id: "motivation",
      title: "Motivation",
      draft: false,
      blocks: [
        {
          kind: "prose",
          paragraphs: [
            "Most of my interactions with credit cards are reactive. I check my transactions, review my balances, occasionally look through my membership benefits and sometimes discover opportunities I could have taken advantage of.",
            "Yet much of the information needed to make these experiences more useful already exists within the financial ecosystem. Our transaction histories, spending patterns and membership benefits provide meaningful context about our needs and preferences.",
            "I wanted to explore how agentic AI could bring these capabilities together to create a more proactive and personalized membership experience.",
            "Rather than asking how we could introduce AI into an existing financial application, I wanted to explore how we might design the experience if intelligence were a foundational part of the product.",
          ],
        },
      ],
    },
    {
      id: "hypothesis",
      title: "The product hypothesis",
      draft: false,
      blocks: [
        {
          kind: "prose",
          paragraphs: [
            "A financial assistant that identifies relevant opportunities, explains its recommendations and helps customers act on them could increase the value customers derive from their membership while reducing the effort required to manage it.",
            "The challenge is delivering that value without overwhelming customers or compromising their trust and control.",
          ],
        },
      ],
    },
    {
      id: "experience",
      title: "Exploring the customer experience",
      draft: false,
      blocks: [
        { kind: "prose", paragraphs: ["Meridian explores three everyday customer journeys."] },
        {
          kind: "table",
          table: {
            caption: "Customer journeys, the customer need each serves, and the agent capability involved",
            columns: [
              { key: "journey", label: "Customer journey", strong: true },
              { key: "need", label: "Customer need" },
              { key: "capability", label: "Agent capability" },
            ],
            rows: [
              { journey: "Subscription monitoring", need: "Understand changes in recurring expenses", capability: "Detect spending changes, investigate transactions and propose next steps" },
              { journey: "Benefit optimization", need: "Get more value from existing membership", capability: "Identify unused benefits, explain eligibility and surface relevant opportunities" },
              { journey: "Travel intelligence", need: "Prepare for upcoming travel", capability: "Recognize travel-related activity and surface relevant benefits" },
            ],
          },
        },
        { kind: "prose", paragraphs: ["I selected these use cases because they explore different customer needs, levels of complexity and degrees of agent autonomy."] },
      ],
    },
    {
      id: "conversation-to-action",
      title: "From conversation to action",
      draft: false,
      blocks: [
        {
          kind: "prose",
          paragraphs: [
            "One of my priorities was to move beyond the traditional chatbot experience. Customers shouldn't always need to know what question to ask in order to get value from an intelligent product.",
            "Meridian combines proactive recommendations with a conversational assistant that can investigate information, retrieve additional context and propose actions.",
          ],
        },
        {
          kind: "flow",
          flow: {
            label: "Customer journey: from understanding context to a recorded outcome",
            steps: [
              { title: "Understand", body: "Analyze spending, benefits and customer context." },
              { title: "Identify", body: "Surface a relevant opportunity or customer need." },
              { title: "Investigate", body: "Retrieve supporting information and explore options." },
              { title: "Recommend", body: "Explain the findings and propose a next step." },
              { title: "Act with permission", body: "Respect approval requirements and record the outcome." },
            ],
            gate: {
              question: "Does the action require approval?",
              yes: ["Request customer approval.", "If approved, execute the simulated action and record the outcome.", "If declined, respect the customer's decision."],
              no: "Provide information.",
            },
          },
        },
      ],
    },
    {
      id: "trust",
      title: "Designing for trust",
      draft: false,
      blocks: [
        {
          kind: "prose",
          paragraphs: [
            "One of the more interesting questions I encountered while developing Meridian was determining how much autonomy an AI agent should have.",
            "The consequences of an incorrect recommendation are very different from those of an unauthorized financial transaction.",
            "I approached this by defining different levels of autonomy based on the risk, impact and reversibility of an action.",
          ],
        },
        {
          kind: "table",
          table: {
            caption: "Autonomy levels, an example action at each level, and the permission required",
            columns: [
              { key: "level", label: "Level", strong: true },
              { key: "example", label: "Example" },
              { key: "permission", label: "Permission" },
            ],
            rows: [
              { level: "Observe", example: "Analyze spending and identify patterns", permission: "Automatic" },
              { level: "Recommend", example: "Surface unused benefits and relevant offers", permission: "Automatic" },
              { level: "Assist", example: "Activate a benefit or offer", permission: "Ask first" },
              { level: "Execute", example: "Initiate a simulated travel action", permission: "Explicit approval each time" },
              { level: "Restricted", example: "Move money or apply for credit", permission: "Not permitted" },
            ],
          },
        },
        {
          kind: "prose",
          paragraphs: [
            "The policy layer checks permissions outside the model. The customer retains control over actions requiring approval. All actions in this prototype are simulated.",
            "I also wanted customers to understand why recommendations were being made. Meridian provides supporting context for its proactive insights, allowing members to understand the information behind a recommendation rather than simply accepting an AI-generated conclusion.",
          ],
        },
      ],
    },
    {
      id: "next",
      title: "What's next",
      draft: false,
      blocks: [
        {
          kind: "prose",
          paragraphs: [
            "Meridian is an early exploration of a broader opportunity. I'd like to further investigate recommendation relevance, customer preferences, agent memory and the balance between proactive assistance and unwanted interruptions.",
            "Equally important is understanding whether these experiences deliver measurable customer value. This is where my background in product analytics and experimentation informs how I think about the next stage of the product.",
          ],
        },
        {
          kind: "bullets",
          intro: "Potential future directions include:",
          items: [
            "More sophisticated recommendation ranking and customer preference modeling.",
            "Longitudinal agent memory with explicit customer consent and deletion controls.",
            "Broader multistep, adversarial and failure-recovery evaluations.",
            "Human escalation for ambiguous or high-risk situations.",
            "Controlled customer experiments to measure incremental value.",
          ],
        },
        { kind: "action", label: "Explore the Evaluation Lab", href: "/lab" },
      ],
    },
  ] satisfies Section[],
};
