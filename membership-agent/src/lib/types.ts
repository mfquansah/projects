export type Category =
  | "dining" | "groceries" | "travel" | "lodging" | "subscriptions"
  | "transport" | "shopping" | "utilities" | "entertainment";

export interface Transaction {
  id: string;
  memberId: string;
  date: string; // ISO yyyy-mm-dd
  merchant: string;
  category: Category;
  amount: number; // positive = charge
  /** Free-form detail, e.g. flight dates. Only set where the merchant provides it. */
  detail?: { departDate?: string; returnDate?: string; destination?: string };
}

export type BenefitKind = "monthly_credit" | "annual_credit" | "perk" | "protection";

export interface Benefit {
  id: string;
  name: string;
  kind: BenefitKind;
  /** Dollar value per period for credits. */
  value?: number;
  category?: Category;
  description: string;
  /** Merchants where a credit applies. */
  eligibleMerchants?: string[];
  /** Condition that must hold for protection/perk benefits. */
  condition?: string;
}

export interface Redemption {
  benefitId: string;
  date: string;
  amount: number;
}

export interface Member {
  id: string;
  name: string;
  persona: string;
  cardName: string;
  memberSince: number;
  last4: string;
  benefitIds: string[];
  redemptions: Redemption[];
}

export interface Dataset {
  today: string;
  members: Member[];
  transactions: Transaction[];
  benefits: Benefit[];
}
