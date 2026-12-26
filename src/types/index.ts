export type Language = 'en' | 'ur';

export type Area =
  | 'Hayatabad'
  | 'University Town'
  | 'Saddar'
  | 'Board Bazaar'
  | 'Cantt';

export type FoodCategory =
  | 'BBQ'
  | 'Fast food'
  | 'Pizza'
  | 'Vegetarian'
  | 'Affordable'
  | 'Karahi & Desi'
  | 'Cafe & Platters'
  | 'Activity';

export type DiscountType = 'BOGO' | 'percent' | 'fixed' | 'group' | 'free_item';

export type RejectionReasonCode =
  | 'expired'
  | 'wrong_weekday'
  | 'min_spend_not_met'
  | 'excluded_product'
  | 'no_vegetarian'
  | 'redemption_limit_reached'
  | 'over_budget'
  | 'min_group_not_met';

export interface GroupMember {
  id: string;
  name: string;
  nameUr: string;
  budget: number;
  preferredCategory: FoodCategory;
  preferredArea: Area;
  vegetarianOnly: boolean;
  isNew?: boolean;
}

export interface Merchant {
  id: string;
  name: string;
  nameUr: string;
  area: Area;
  primaryCategory: FoodCategory;
  specialty: string;
  specialtyUr: string;
}

export interface Offer {
  id: string;
  merchantId: string;
  merchantName: string;
  merchantNameUr: string;
  name: string;
  nameUr: string;
  area: Area;
  category: FoodCategory;
  basePricePerPerson: number;
  discountType: DiscountType;
  discountValue: number;
  minSpend: number;
  maxDiscount: number;
  minGroupSize?: number;
  validDays: string[];
  expiry: string; // YYYY-MM-DD
  exclusions: string;
  exclusionsUr: string;
  hasExcludedProduct: boolean;
  vegetarianOption: boolean;
  redemptionsUsed: number;
  redemptionLimit: number;
  freeItemLabel?: string;
  freeItemLabelUr?: string;
  description: string;
  descriptionUr: string;
}

export interface RejectionDetail {
  code: RejectionReasonCode;
  detailEn: string;
  detailUr: string;
}

export interface MemberBudgetCheck {
  memberId: string;
  memberName: string;
  memberNameUr: string;
  budget: number;
  cost: number;
  remaining: number;
  withinBudget: boolean;
  vegetarianRequired: boolean;
  vegetarianSatisfied: boolean;
  categoryMatch: boolean;
  areaMatch: boolean;
}

export interface EvaluatedOffer {
  offer: Offer;
  originalTotal: number;
  rawDiscount: number;
  discountAmount: number;
  discountCapped: boolean;
  finalTotal: number;
  savingsPercent: number;
  perPersonCost: number;
  memberChecks: MemberBudgetCheck[];
  allMembersWithinBudget: boolean;
  overBudgetMembers: MemberBudgetCheck[];
  dietaryViolations: string[];
  preferenceMatches: number;
  validationStatus: 'eligible' | 'rejected';
  rejectionReasons: RejectionDetail[];
  isRuleValid: boolean; // valid on expiry/weekday/minSpend/exclusions/veg/redemption/minGroup
}

export type AgentToolName =
  | 'get_group_profile'
  | 'search_eligible_offers'
  | 'validate_offer'
  | 'calculate_group_savings'
  | 'compare_group_options'
  | 'replan_group_decision'
  | 'explain_decision';

export type AgentStepStatus = 'pending' | 'running' | 'completed' | 'warning' | 'failed';

export interface AgentStep {
  id: string;
  stepNumber: number;
  tool: AgentToolName;
  titleEn: string;
  titleUr: string;
  status: AgentStepStatus;
  durationMs: number;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  summaryEn: string;
  summaryUr: string;
  source?: 'gemini_tool_call' | 'local_deterministic';
  callId?: string;
}

export interface GeminiAgentResponse {
  mode: 'gemini' | 'local';
  model: string;
  language: Language;
  narrative: string;
  snapshot: DecisionSnapshot;
  comparison?: ReplanComparison;
  updatedMembers?: GroupMember[];
  updatedExpiredIds?: string[];
  steps: AgentStep[];
  toolCallCount: number;
  executedAt: string;
}

export interface GroupProfileSummary {
  groupName: string;
  groupNameUr: string;
  memberCount: number;
  totalBudget: number;
  minIndividualBudget: number;
  minBudgetMemberName: string;
  maxIndividualBudget: number;
  vegetarianRequired: boolean;
  vegetarianMembers: string[];
  preferredAreas: Area[];
  preferredCategories: FoodCategory[];
  targetDay: string;
  referenceDate: string;
  members: GroupMember[];
}

export interface DecisionExplanation {
  headlineEn: string;
  headlineUr: string;
  whyRecommendedEn: string[];
  whyRecommendedUr: string[];
  whyRunnerUpSecondEn: string;
  whyRunnerUpSecondUr: string;
  keyRejectionsEn: string[];
  keyRejectionsUr: string[];
}

export interface DecisionSnapshot {
  label: string;
  timestamp: string;
  profile: GroupProfileSummary;
  expiredOfferIds: string[];
  evaluatedOffers: EvaluatedOffer[];
  eligibleOffers: EvaluatedOffer[];
  rejectedOffers: EvaluatedOffer[];
  topTwo: EvaluatedOffer[];
  recommended: EvaluatedOffer | null;
  runnerUp: EvaluatedOffer | null;
  explanation: DecisionExplanation;
}

export interface ReplanChangeItem {
  titleEn: string;
  titleUr: string;
  detailEn: string;
  detailUr: string;
  type: 'expired' | 'member' | 'budget' | 'recommendation' | 'savings';
}

export interface ReplanComparison {
  before: DecisionSnapshot;
  after: DecisionSnapshot;
  changes: ReplanChangeItem[];
  newlyRejectedOffers: EvaluatedOffer[];
  savingsDeltaPkr: number;
  perPersonDeltaPkr: number;
}
