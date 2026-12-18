import type { Benefit } from "../types";

/** Fictional benefits for a fictional "Meridian Platinum" card. Not any real issuer's terms. */
export const BENEFITS: Benefit[] = [
  {
    id: "dining_credit",
    name: "Monthly Dining Credit",
    kind: "monthly_credit",
    value: 50,
    category: "dining",
    description: "$50 in statement credits each month at participating restaurants.",
    eligibleMerchants: ["Osteria Lune", "Harbor Table", "Kumo Ramen", "The Copper Fork", "Verde Kitchen"],
  },
  {
    id: "streaming_credit",
    name: "Monthly Streaming Credit",
    kind: "monthly_credit",
    value: 15,
    category: "subscriptions",
    description: "$15 monthly credit toward eligible streaming services.",
    eligibleMerchants: ["StreamFlix", "SoundWave"],
  },
  {
    id: "hotel_credit",
    name: "Annual Hotel Credit",
    kind: "annual_credit",
    value: 200,
    category: "lodging",
    description: "$200 per calendar year on prepaid hotel bookings.",
    eligibleMerchants: ["Parkline Hotels", "Cedar & Stone Inns"],
  },
  {
    id: "lounge_access",
    name: "Airport Lounge Access",
    kind: "perk",
    description: "Complimentary lounge access when you fly with a ticket bought on the card.",
    condition: "Flight ticket purchased with the card",
  },
  {
    id: "trip_delay",
    name: "Trip Delay Protection",
    kind: "protection",
    description: "Reimbursement for delay expenses when the full fare is charged to the card.",
    condition: "Full fare charged to the card",
  },
  {
    id: "baggage_protection",
    name: "Baggage Protection",
    kind: "protection",
    description: "Coverage for lost or delayed baggage on trips paid with the card.",
    condition: "Fare charged to the card",
  },
  {
    id: "no_fx_fees",
    name: "No Foreign Transaction Fees",
    kind: "perk",
    description: "No foreign transaction fees on purchases abroad.",
    condition: "International trip",
  },
];
