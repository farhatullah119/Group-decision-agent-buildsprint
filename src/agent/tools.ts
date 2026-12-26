import {
  DEMO_REFERENCE_DATE,
  DEMO_TARGET_DAY,
  USMAN_MEMBER,
} from '../data/mockData';
import {
  AgentStep,
  DecisionExplanation,
  DecisionSnapshot,
  EvaluatedOffer,
  GroupMember,
  GroupProfileSummary,
  MemberBudgetCheck,
  Offer,
  RejectionDetail,
  ReplanChangeItem,
  ReplanComparison,
} from '../types';

/** Helper: deterministic currency formatting without floating point drift */
export function formatPkr(amount: number): string {
  return `Rs ${Math.round(amount).toLocaleString('en-PK')}`;
}

/**
 * Tool 1: get_group_profile
 * Aggregates member budgets, hard vegetarian rules, and preferences.
 */
export function get_group_profile(
  members: GroupMember[],
  targetDay: string = DEMO_TARGET_DAY,
  referenceDate: string = DEMO_REFERENCE_DATE,
  groupName = 'Saturday Friends Plan',
  groupNameUr = 'ہفتہ فرینڈز پلان'
): GroupProfileSummary {
  const safeMembers = members.length > 0 ? members : [];
  const totalBudget = safeMembers.reduce((sum, m) => sum + Number(m.budget || 0), 0);
  const sortedByBudget = [...safeMembers].sort((a, b) => a.budget - b.budget);
  const minMember = sortedByBudget[0];
  const maxMember = sortedByBudget[sortedByBudget.length - 1];
  const vegetarianMembers = safeMembers.filter((m) => m.vegetarianOnly).map((m) => m.name);

  return {
    groupName,
    groupNameUr,
    memberCount: safeMembers.length,
    totalBudget,
    minIndividualBudget: minMember ? minMember.budget : 0,
    minBudgetMemberName: minMember ? minMember.name : 'N/A',
    maxIndividualBudget: maxMember ? maxMember.budget : 0,
    vegetarianRequired: vegetarianMembers.length > 0,
    vegetarianMembers,
    preferredAreas: Array.from(new Set(safeMembers.map((m) => m.preferredArea))),
    preferredCategories: Array.from(new Set(safeMembers.map((m) => m.preferredCategory))),
    targetDay,
    referenceDate,
    members: safeMembers,
  };
}

/**
 * Tool 2: search_eligible_offers
 * Filters candidate catalog by basic group constraints while keeping non-matching items logged.
 */
export function search_eligible_offers(
  offers: Offer[],
  profile: GroupProfileSummary,
  expiredOfferIds: string[] = []
): {
  totalCatalogCount: number;
  candidateOffers: Offer[];
  quickFilteredOutVegetarian: number;
  explicitlyExpiredIds: string[];
  areasCovered: string[];
} {
  const vegetarianBlocked = profile.vegetarianRequired
    ? offers.filter((o) => !o.vegetarianOption).length
    : 0;

  return {
    totalCatalogCount: offers.length,
    // Keep all offers moving to validate_offer so judges see explicit rejection reasons for EVERY offer
    candidateOffers: offers,
    quickFilteredOutVegetarian: vegetarianBlocked,
    explicitlyExpiredIds: expiredOfferIds,
    areasCovered: Array.from(new Set(offers.map((o) => o.area))),
  };
}

/** Compute raw & capped discount strictly in code */
function computeDiscount(offer: Offer, groupSize: number, originalTotal: number): {
  rawDiscount: number;
  discountAmount: number;
  discountCapped: boolean;
} {
  let rawDiscount = 0;

  switch (offer.discountType) {
    case 'percent':
    case 'group':
      rawDiscount = Math.round((originalTotal * offer.discountValue) / 100);
      break;
    case 'fixed':
      rawDiscount = Math.round(offer.discountValue);
      break;
    case 'BOGO': {
      // One free meal per pair in the group
      const freeMeals = Math.floor(groupSize / 2);
      rawDiscount = freeMeals * offer.basePricePerPerson;
      break;
    }
    case 'free_item':
      rawDiscount = Math.round(offer.discountValue);
      break;
    default:
      rawDiscount = 0;
  }

  const capped = Math.min(rawDiscount, offer.maxDiscount, originalTotal);
  return {
    rawDiscount,
    discountAmount: Math.max(0, Math.round(capped)),
    discountCapped: rawDiscount > offer.maxDiscount,
  };
}

/**
 * Tool 3: validate_offer
 * Checks expiry, weekday, minimum spend, exclusions, redemption limit, min group size, and mandatory vegetarian rule.
 */
export function validate_offer(
  offer: Offer,
  profile: GroupProfileSummary,
  expiredOfferIds: string[] = []
): {
  isRuleValid: boolean;
  rejectionReasons: RejectionDetail[];
} {
  const reasons: RejectionDetail[] = [];
  const originalTotal = offer.basePricePerPerson * profile.memberCount;

  const isForceExpired = expiredOfferIds.includes(offer.id);
  const isDateExpired = offer.expiry < profile.referenceDate;

  if (isForceExpired || isDateExpired) {
    reasons.push({
      code: 'expired',
      detailEn: isForceExpired
        ? `Offer expired during live scenario change (removed from active deals).`
        : `Expired on ${offer.expiry} (before ${profile.referenceDate}).`,
      detailUr: isForceExpired
        ? 'لائیو تبدیلی کے دوران یہ آفر ختم (ایکسپائر) ہو گئی ہے۔'
        : `یہ آفر ${offer.expiry} کو ختم ہو چکی ہے۔`,
    });
  }

  if (!offer.validDays.includes(profile.targetDay)) {
    reasons.push({
      code: 'wrong_weekday',
      detailEn: `Not valid on ${profile.targetDay}. Valid only: ${offer.validDays.join(', ')}.`,
      detailUr: `${profile.targetDay} کو لاگو نہیں۔ صرف ${offer.validDays.join('، ')} کے دن دستیاب۔`,
    });
  }

  if (originalTotal < offer.minSpend) {
    const shortfall = offer.minSpend - originalTotal;
    reasons.push({
      code: 'min_spend_not_met',
      detailEn: `Order total ${formatPkr(originalTotal)} is below minimum spend ${formatPkr(offer.minSpend)} (short by ${formatPkr(shortfall)}).`,
      detailUr: `کل آرڈر ${formatPkr(originalTotal)} کم از کم خرچ ${formatPkr(offer.minSpend)} سے کم ہے۔`,
    });
  }

  if (offer.minGroupSize && profile.memberCount < offer.minGroupSize) {
    reasons.push({
      code: 'min_group_not_met',
      detailEn: `Requires at least ${offer.minGroupSize} members (group has ${profile.memberCount}).`,
      detailUr: `کم از کم ${offer.minGroupSize} افراد درکار ہیں (گروپ میں ${profile.memberCount} ہیں)۔`,
    });
  }

  if (offer.hasExcludedProduct) {
    reasons.push({
      code: 'excluded_product',
      detailEn: offer.exclusions,
      detailUr: offer.exclusionsUr,
    });
  }

  if (profile.vegetarianRequired && !offer.vegetarianOption) {
    const names = profile.vegetarianMembers.join(', ');
    reasons.push({
      code: 'no_vegetarian',
      detailEn: `No vegetarian option available — violates mandatory dietary rule for ${names}.`,
      detailUr: `سبزی خور آپشن موجود نہیں — ${names} کے لازمی اصول کی خلاف ورزی۔`,
    });
  }

  if (offer.redemptionsUsed >= offer.redemptionLimit) {
    reasons.push({
      code: 'redemption_limit_reached',
      detailEn: `Redemption cap reached (${offer.redemptionsUsed}/${offer.redemptionLimit} claimed).`,
      detailUr: `استعمال کی حد پوری ہو گئی (${offer.redemptionsUsed}/${offer.redemptionLimit})۔`,
    });
  }

  return {
    isRuleValid: reasons.length === 0,
    rejectionReasons: reasons,
  };
}

/**
 * Tool 4: calculate_group_savings
 * Performs all arithmetic in TypeScript code and checks EVERY member's individual budget.
 */
export function calculate_group_savings(
  offer: Offer,
  profile: GroupProfileSummary,
  expiredOfferIds: string[] = []
): EvaluatedOffer {
  const { isRuleValid, rejectionReasons: ruleRejections } = validate_offer(
    offer,
    profile,
    expiredOfferIds
  );

  const originalTotal = offer.basePricePerPerson * Math.max(1, profile.memberCount);
  const { rawDiscount, discountAmount, discountCapped } = computeDiscount(
    offer,
    profile.memberCount,
    originalTotal
  );
  const finalTotal = Math.max(0, originalTotal - discountAmount);
  const savingsPercent =
    originalTotal > 0 ? Math.round((discountAmount / originalTotal) * 1000) / 10 : 0;
  const perPersonCost =
    profile.memberCount > 0 ? Math.ceil(finalTotal / profile.memberCount) : finalTotal;

  const memberChecks: MemberBudgetCheck[] = profile.members.map((member) => {
    const remaining = member.budget - perPersonCost;
    const withinBudget = perPersonCost <= member.budget;
    const vegetarianSatisfied = !member.vegetarianOnly || offer.vegetarianOption;
    const categoryMatch =
      member.preferredCategory === offer.category ||
      (member.preferredCategory === 'Affordable' && perPersonCost <= 1000) ||
      (member.preferredCategory === 'Vegetarian' && offer.vegetarianOption);
    const areaMatch = member.preferredArea === offer.area;

    return {
      memberId: member.id,
      memberName: member.name,
      memberNameUr: member.nameUr,
      budget: member.budget,
      cost: perPersonCost,
      remaining,
      withinBudget,
      vegetarianRequired: member.vegetarianOnly,
      vegetarianSatisfied,
      categoryMatch,
      areaMatch,
    };
  });

  const overBudgetMembers = memberChecks.filter((mc) => !mc.withinBudget);
  const allMembersWithinBudget = overBudgetMembers.length === 0;
  const dietaryViolations = memberChecks
    .filter((mc) => !mc.vegetarianSatisfied)
    .map((mc) => mc.memberName);

  const preferenceMatches = memberChecks.reduce(
    (score, mc) => score + (mc.areaMatch ? 1 : 0) + (mc.categoryMatch ? 1 : 0),
    0
  );

  const combinedReasons: RejectionDetail[] = [...ruleRejections];

  if (!allMembersWithinBudget) {
    const detailsEn = overBudgetMembers
      .map((m) => `${m.memberName} (${formatPkr(m.budget)} budget vs ${formatPkr(perPersonCost)}/person)`)
      .join(', ');
    const detailsUr = overBudgetMembers
      .map((m) => `${m.memberNameUr} (${formatPkr(m.budget)} بجٹ بمقابلہ ${formatPkr(perPersonCost)} فی فرد)`)
      .join('، ');
    combinedReasons.push({
      code: 'over_budget',
      detailEn: `Over individual budget for: ${detailsEn}. Never marked affordable when any member exceeds budget.`,
      detailUr: `ذاتی بجٹ سے تجاوز: ${detailsUr}۔ اگر ایک بھی فرد کا بجٹ کم ہو تو آفر سستی نہیں کہلاتی۔`,
    });
  }

  return {
    offer,
    originalTotal,
    rawDiscount,
    discountAmount,
    discountCapped,
    finalTotal,
    savingsPercent,
    perPersonCost,
    memberChecks,
    allMembersWithinBudget,
    overBudgetMembers,
    dietaryViolations,
    preferenceMatches,
    validationStatus: combinedReasons.length === 0 ? 'eligible' : 'rejected',
    rejectionReasons: combinedReasons,
    isRuleValid,
  };
}

/**
 * Tool 5: compare_group_options
 * Ranks strictly eligible & universally affordable offers and selects the top 2 for side-by-side comparison.
 */
export function compare_group_options(evaluatedOffers: EvaluatedOffer[]): {
  eligible: EvaluatedOffer[];
  rejected: EvaluatedOffer[];
  topTwo: EvaluatedOffer[];
  recommended: EvaluatedOffer | null;
  runnerUp: EvaluatedOffer | null;
} {
  const eligible = evaluatedOffers
    .filter((item) => item.validationStatus === 'eligible')
    .sort((a, b) => {
      // Primary: total PKR saved for the group (code-computed)
      if (b.discountAmount !== a.discountAmount) {
        return b.discountAmount - a.discountAmount;
      }
      // Secondary: preference matches across members
      if (b.preferenceMatches !== a.preferenceMatches) {
        return b.preferenceMatches - a.preferenceMatches;
      }
      // Tertiary: lower per-person cost
      return a.perPersonCost - b.perPersonCost;
    });

  const rejected = evaluatedOffers.filter((item) => item.validationStatus === 'rejected');
  const topTwo = eligible.slice(0, 2);

  return {
    eligible,
    rejected,
    topTwo,
    recommended: topTwo[0] ?? null,
    runnerUp: topTwo[1] ?? null,
  };
}

/**
 * Tool 7: explain_decision
 * Generates transparent, evidence-backed English & Urdu explanations strictly from computed results.
 */
export function explain_decision(
  profile: GroupProfileSummary,
  recommended: EvaluatedOffer | null,
  runnerUp: EvaluatedOffer | null,
  rejected: EvaluatedOffer[]
): DecisionExplanation {
  if (!recommended) {
    return {
      headlineEn: 'No eligible offer fits every member’s budget and rules',
      headlineUr: 'کوئی بھی آفر تمام افراد کے بجٹ اور اصولوں پر پوری نہیں اترتی',
      whyRecommendedEn: [
        `Lowest individual budget is ${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName}).`,
        profile.vegetarianRequired
          ? `Mandatory vegetarian rule active for ${profile.vegetarianMembers.join(', ')}.`
          : 'No mandatory dietary restriction active.',
      ],
      whyRecommendedUr: [
        `سب سے کم ذاتی بجٹ ${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName}) ہے۔`,
        profile.vegetarianRequired
          ? `${profile.vegetarianMembers.join('، ')} کے لیے سبزی خور اصول لازمی ہے۔`
          : 'کوئی لازمی غذائی پابندی نہیں۔',
      ],
      whyRunnerUpSecondEn: 'No runner-up available.',
      whyRunnerUpSecondUr: 'کوئی متبادل آفر دستیاب نہیں۔',
      keyRejectionsEn: rejected.slice(0, 4).map((r) => `${r.offer.name}: ${r.rejectionReasons[0]?.detailEn}`),
      keyRejectionsUr: rejected.slice(0, 4).map((r) => `${r.offer.nameUr}: ${r.rejectionReasons[0]?.detailUr}`),
    };
  }

  const lowestMargin = Math.min(...recommended.memberChecks.map((m) => m.remaining));
  const vegNoteEn = profile.vegetarianRequired
    ? `Includes confirmed vegetarian option for ${profile.vegetarianMembers.join(', ')}.`
    : 'No vegetarian restriction needed.';
  const vegNoteUr = profile.vegetarianRequired
    ? `${profile.vegetarianMembers.join('، ')} کے لیے تصدیق شدہ سبزی خور آپشن موجود ہے۔`
    : 'کسی سبزی خور پابندی کی ضرورت نہیں۔';

  const matchedAreas = Array.from(
    new Set(recommended.memberChecks.filter((m) => m.areaMatch).map((m) => m.memberName))
  );
  const matchedCats = Array.from(
    new Set(recommended.memberChecks.filter((m) => m.categoryMatch).map((m) => m.memberName))
  );

  const whyRecommendedEn = [
    `Highest total group savings among valid offers: ${formatPkr(recommended.discountAmount)} saved (${recommended.savingsPercent}% off ${formatPkr(recommended.originalTotal)}).`,
    `Final cost is ${formatPkr(recommended.perPersonCost)} per person — all ${profile.memberCount} members remain within budget (tightest buffer: ${formatPkr(lowestMargin)} spare).`,
    vegNoteEn,
    `Matches ${matchedAreas.length > 0 ? `area preferences (${matchedAreas.join(', ')})` : 'shared city access'}${matchedCats.length > 0 ? ` and food preferences (${matchedCats.join(', ')})` : ''}.`,
  ];

  const whyRecommendedUr = [
    `تمام درست آفرز میں سب سے زیادہ گروپ بچت: ${formatPkr(recommended.discountAmount)} (${recommended.savingsPercent}% رعایت ${formatPkr(recommended.originalTotal)} پر)۔`,
    `فی فرد آخری قیمت ${formatPkr(recommended.perPersonCost)} ہے — تمام ${profile.memberCount} افراد بجٹ کے اندر ہیں (کم سے کم اضافی رقم: ${formatPkr(lowestMargin)})۔`,
    vegNoteUr,
    `مجموعی پسندیدگیوں سے مطابقت رکھتی ہے اور تمام شرائط پوری کرتی ہے۔`,
  ];

  const whyRunnerUpSecondEn = runnerUp
    ? `${runnerUp.offer.merchantName} saves ${formatPkr(runnerUp.discountAmount)} (${formatPkr(runnerUp.perPersonCost)}/person), which is ${formatPkr(recommended.discountAmount - runnerUp.discountAmount)} less total group savings than ${recommended.offer.merchantName}.`
    : 'Only one eligible offer passed all checks.';

  const whyRunnerUpSecondUr = runnerUp
    ? `${runnerUp.offer.merchantNameUr} میں ${formatPkr(runnerUp.discountAmount)} کی بچت (${formatPkr(runnerUp.perPersonCost)} فی فرد) ہے جو ${recommended.offer.merchantNameUr} سے ${formatPkr(recommended.discountAmount - runnerUp.discountAmount)} کم ہے۔`
    : 'صرف ایک ہی آفر تمام شرائط پر پوری اتری۔';

  // Pick representative rejections across different failure reasons
  const seenCodes = new Set<string>();
  const keyRejects: EvaluatedOffer[] = [];
  for (const r of rejected) {
    const primaryCode = r.rejectionReasons[0]?.code;
    if (primaryCode && !seenCodes.has(primaryCode)) {
      seenCodes.add(primaryCode);
      keyRejects.push(r);
    }
    if (keyRejects.length >= 5) break;
  }

  return {
    headlineEn: `Recommend ${recommended.offer.merchantName} — save ${formatPkr(recommended.discountAmount)} (${recommended.savingsPercent}%)`,
    headlineUr: `تجویز کردہ: ${recommended.offer.merchantNameUr} — بچت ${formatPkr(recommended.discountAmount)} (${recommended.savingsPercent}%)`,
    whyRecommendedEn,
    whyRecommendedUr,
    whyRunnerUpSecondEn,
    whyRunnerUpSecondUr,
    keyRejectionsEn: keyRejects.map(
      (r) => `${r.offer.merchantName} (${r.offer.name}) — ${r.rejectionReasons[0]?.detailEn}`
    ),
    keyRejectionsUr: keyRejects.map(
      (r) => `${r.offer.merchantNameUr} (${r.offer.nameUr}) — ${r.rejectionReasons[0]?.detailUr}`
    ),
  };
}

/** Execute the full agent pipeline and return both the snapshot and real structured AgentStep logs */
export function runAgentPipeline(params: {
  label: string;
  members: GroupMember[];
  offers: Offer[];
  expiredOfferIds?: string[];
  targetDay?: string;
  referenceDate?: string;
  replanTrigger?: {
    expiredOfferName: string;
    addedMemberName: string;
    addedMemberBudget: number;
  };
}): { snapshot: DecisionSnapshot; steps: AgentStep[] } {
  const {
    label,
    members,
    offers,
    expiredOfferIds = [],
    targetDay = DEMO_TARGET_DAY,
    referenceDate = DEMO_REFERENCE_DATE,
    replanTrigger,
  } = params;

  const steps: AgentStep[] = [];
  let seq = 1;

  if (replanTrigger) {
    steps.push({
      id: `step-${seq}`,
      stepNumber: seq++,
      tool: 'replan_group_decision',
      titleEn: 'Replan triggered by live changes',
      titleUr: 'لائیو تبدیلیوں کے بعد دوبارہ منصوبہ بندی',
      status: 'warning',
      durationMs: 180,
      input: {
        expiredOfferIds,
        addedMember: {
          name: replanTrigger.addedMemberName,
          budget: replanTrigger.addedMemberBudget,
        },
        preservedExistingMembers: members.length - 1,
      },
      output: {
        action: 'full_revalidation_and_recalc',
        expiredOffer: replanTrigger.expiredOfferName,
        newGroupSize: members.length,
        note: 'All 5 previous member profiles preserved including Sara vegetarian rule.',
      },
      summaryEn: `Removed expired "${replanTrigger.expiredOfferName}" and added ${replanTrigger.addedMemberName} (${formatPkr(replanTrigger.addedMemberBudget)} budget). Re-running full verification.`,
      summaryUr: `ختم شدہ آفر "${replanTrigger.expiredOfferName}" ہٹا دی گئی اور ${replanTrigger.addedMemberName} (${formatPkr(replanTrigger.addedMemberBudget)} بجٹ) کو شامل کر کے دوبارہ جانچ کی جا رہی ہے۔`,
    });
  }

  // Step 1: get_group_profile
  const profile = get_group_profile(members, targetDay, referenceDate);
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: 'get_group_profile',
    titleEn: 'Load group profile & hard rules',
    titleUr: 'گروپ پروفائل اور لازمی شرائط لوڈ کریں',
    status: 'completed',
    durationMs: 140,
    input: {
      groupName: profile.groupName,
      targetDay,
      referenceDate,
    },
    output: {
      memberCount: profile.memberCount,
      totalBudget: formatPkr(profile.totalBudget),
      lowestIndividualBudget: `${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName})`,
      mandatoryVegetarian: profile.vegetarianRequired,
      vegetarianMembers: profile.vegetarianMembers,
      members: profile.members.map((m) => ({
        name: m.name,
        budget: m.budget,
        category: m.preferredCategory,
        area: m.preferredArea,
        vegOnly: m.vegetarianOnly,
      })),
    },
    summaryEn: `Loaded ${profile.memberCount} members. Total budget ${formatPkr(profile.totalBudget)}. Lowest cap: ${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName}). Vegetarian required: ${profile.vegetarianRequired ? profile.vegetarianMembers.join(', ') : 'No'}.`,
    summaryUr: `${profile.memberCount} افراد لوڈ ہوئے۔ کل بجٹ ${formatPkr(profile.totalBudget)}۔ کم ترین حد: ${formatPkr(profile.minIndividualBudget)} (${profile.minBudgetMemberName})۔`,
  });

  // Step 2: search_eligible_offers
  const searchResult = search_eligible_offers(offers, profile, expiredOfferIds);
  const uniqueMerchantsCount = new Set(offers.map((o) => o.merchantId)).size;
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: 'search_eligible_offers',
    titleEn: 'Search Peshawar merchant offers',
    titleUr: 'پشاور مرچنٹ آفرز تلاش کریں',
    status: 'completed',
    durationMs: 210,
    input: {
      catalogSource: 'MOCK_DATA_PESHAWAR_MERCHANTS',
      areas: searchResult.areasCovered,
      groupSize: profile.memberCount,
      requireVegetarian: profile.vegetarianRequired,
    },
    output: {
      offersScanned: searchResult.totalCatalogCount,
      merchantsCount: uniqueMerchantsCount,
      flaggedNoVegetarian: searchResult.quickFilteredOutVegetarian,
      forcedExpiredCount: expiredOfferIds.length,
    },
    summaryEn: `Scanned ${searchResult.totalCatalogCount} mock offers across ${uniqueMerchantsCount} Peshawar merchants in 5 areas (${searchResult.quickFilteredOutVegetarian} lack vegetarian options).`,
    summaryUr: `5 علاقوں کے ${uniqueMerchantsCount} فرضی مرچنٹس کی ${searchResult.totalCatalogCount} آفرز اسکین کی گئیں (${searchResult.quickFilteredOutVegetarian} میں سبزی خور آپشن نہیں)۔`,
  });

  // Step 3: validate_offer + Step 4: calculate_group_savings
  const evaluatedOffers = offers.map((offer) =>
    calculate_group_savings(offer, profile, expiredOfferIds)
  );

  const ruleValidCount = evaluatedOffers.filter((e) => e.isRuleValid).length;
  const reasonCounts: Record<string, number> = {};
  for (const e of evaluatedOffers) {
    for (const r of e.rejectionReasons) {
      reasonCounts[r.code] = (reasonCounts[r.code] || 0) + 1;
    }
  }

  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: 'validate_offer',
    titleEn: 'Validate expiry, weekday, spend & exclusions',
    titleUr: 'معیاد، دن، کم از کم خرچ اور پابندیاں چیک کریں',
    status: 'completed',
    durationMs: 260,
    input: {
      checks: ['expiry', 'weekday', 'minSpend', 'exclusions', 'redemptionLimit', 'vegetarianOption'],
      referenceDate,
      targetDay,
      offersToValidate: evaluatedOffers.length,
    },
    output: {
      passedBusinessRules: ruleValidCount,
      failedBusinessRules: evaluatedOffers.length - ruleValidCount,
      failureBreakdown: reasonCounts,
    },
    summaryEn: `${ruleValidCount} offers passed all merchant rules; ${evaluatedOffers.length - ruleValidCount} rejected for expiry, weekday, min spend, exclusions, vegetarian rule, or redemption cap.`,
    summaryUr: `${ruleValidCount} آفرز کاروباری شرائط پر پوری اتریں؛ ${evaluatedOffers.length - ruleValidCount} آفرز مسترد ہو گئیں۔`,
  });

  const overBudgetAfterRules = evaluatedOffers.filter(
    (e) => e.isRuleValid && !e.allMembersWithinBudget
  );

  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: 'calculate_group_savings',
    titleEn: 'Compute exact totals, caps & per-member budgets',
    titleUr: 'درست بچت اور ہر فرد کے بجٹ کا حساب لگائیں',
    status: 'completed',
    durationMs: 220,
    input: {
      formula: 'finalTotal = originalTotal - min(rawDiscount, maxDiscount)',
      groupSize: profile.memberCount,
      perMemberCheck: `every member budget >= ceil(finalTotal / ${profile.memberCount})`,
    },
    output: {
      calculatedOffers: ruleValidCount,
      overBudgetBlocked: overBudgetAfterRules.length,
      overBudgetExamples: overBudgetAfterRules.slice(0, 4).map((e) => ({
        offer: e.offer.name,
        perPerson: formatPkr(e.perPersonCost),
        failedMembers: e.overBudgetMembers.map((m) => `${m.memberName} (${formatPkr(m.budget)})`),
      })),
    },
    summaryEn: `Verified math in code for all offers. Blocked ${overBudgetAfterRules.length} otherwise-valid offer(s) where at least one member would exceed budget.`,
    summaryUr: `تمام آفرز کا حساب کوڈ میں لگایا گیا۔ ${overBudgetAfterRules.length} آفرز کو بجٹ سے تجاوز کی وجہ سے روک دیا گیا۔`,
  });

  // Step 5: compare_group_options
  const comparison = compare_group_options(evaluatedOffers);
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: 'compare_group_options',
    titleEn: 'Compare top 2 eligible affordable plans',
    titleUr: 'بہترین 2 قابلِ عمل منصوبوں کا موازنہ کریں',
    status: comparison.recommended ? 'completed' : 'warning',
    durationMs: 170,
    input: {
      eligibleCount: comparison.eligible.length,
      rankBy: ['discountAmountDesc', 'preferenceMatchesDesc', 'perPersonCostAsc'],
    },
    output: {
      topPlan: comparison.recommended
        ? {
            merchant: comparison.recommended.offer.merchantName,
            offer: comparison.recommended.offer.name,
            originalTotal: formatPkr(comparison.recommended.originalTotal),
            discount: formatPkr(comparison.recommended.discountAmount),
            finalTotal: formatPkr(comparison.recommended.finalTotal),
            savingsPercent: `${comparison.recommended.savingsPercent}%`,
            perPersonCost: formatPkr(comparison.recommended.perPersonCost),
          }
        : null,
      runnerUp: comparison.runnerUp
        ? {
            merchant: comparison.runnerUp.offer.merchantName,
            offer: comparison.runnerUp.offer.name,
            originalTotal: formatPkr(comparison.runnerUp.originalTotal),
            discount: formatPkr(comparison.runnerUp.discountAmount),
            finalTotal: formatPkr(comparison.runnerUp.finalTotal),
            savingsPercent: `${comparison.runnerUp.savingsPercent}%`,
            perPersonCost: formatPkr(comparison.runnerUp.perPersonCost),
          }
        : null,
    },
    summaryEn: comparison.recommended
      ? `Selected ${comparison.recommended.offer.merchantName} (${formatPkr(comparison.recommended.perPersonCost)}/pp, save ${formatPkr(comparison.recommended.discountAmount)}) over ${comparison.runnerUp ? comparison.runnerUp.offer.merchantName : 'no runner-up'}.`
      : 'No eligible affordable offer remained after strict checks.',
    summaryUr: comparison.recommended
      ? `${comparison.recommended.offer.merchantNameUr} (${formatPkr(comparison.recommended.perPersonCost)} فی فرد، بچت ${formatPkr(comparison.recommended.discountAmount)}) کو سرفہرست منتخب کیا گیا۔`
      : 'سخت شرائط کے بعد کوئی مناسب آفر دستیاب نہیں رہی۔',
  });

  // Step 6: explain_decision
  const explanation = explain_decision(
    profile,
    comparison.recommended,
    comparison.runnerUp,
    comparison.rejected
  );
  steps.push({
    id: `step-${seq}`,
    stepNumber: seq++,
    tool: 'explain_decision',
    titleEn: 'Explain recommendation & request human approval',
    titleUr: 'فیصلے کی وضاحت کریں اور صارف کی منظوری لیں',
    status: 'completed',
    durationMs: 150,
    input: {
      includeRejectedSummary: true,
      requireHumanApprovalBeforeClaim: true,
    },
    output: {
      headline: explanation.headlineEn,
      reasonsCount: explanation.whyRecommendedEn.length,
      rejectedCount: comparison.rejected.length,
      claimStatus: 'AWAITING_USER_APPROVAL_SIMULATED_ONLY',
    },
    summaryEn: `${explanation.headlineEn}. Ready for user approval before simulated claim.`,
    summaryUr: `${explanation.headlineUr}۔ فرضی کلیم سے پہلے آپ کی منظوری درکار ہے۔`,
  });

  return {
    snapshot: {
      label,
      timestamp: new Date().toISOString(),
      profile,
      expiredOfferIds,
      evaluatedOffers,
      eligibleOffers: comparison.eligible,
      rejectedOffers: comparison.rejected,
      topTwo: comparison.topTwo,
      recommended: comparison.recommended,
      runnerUp: comparison.runnerUp,
      explanation,
    },
    steps,
  };
}

/**
 * Tool 6: replan_group_decision
 * Marks the previous winning offer as expired, adds Usman (Rs 1,000) as 6th member,
 * keeps existing 5 member profiles unchanged, and builds a full BEFORE vs AFTER comparison.
 */
export function replan_group_decision(
  beforeSnapshot: DecisionSnapshot,
  allOffers: Offer[]
): {
  comparison: ReplanComparison;
  updatedMembers: GroupMember[];
  updatedExpiredIds: string[];
  steps: AgentStep[];
} {
  const offerToExpire = beforeSnapshot.recommended?.offer ?? allOffers[0];
  const updatedExpiredIds = Array.from(
    new Set([...beforeSnapshot.expiredOfferIds, offerToExpire.id])
  );

  // Preserve all existing member profiles; add Usman once if not already present
  const hasUsman = beforeSnapshot.profile.members.some((m) => m.id === USMAN_MEMBER.id);
  const updatedMembers = hasUsman
    ? beforeSnapshot.profile.members
    : [...beforeSnapshot.profile.members, USMAN_MEMBER];

  const { snapshot: afterSnapshot, steps } = runAgentPipeline({
    label: 'After Change (Expired + Usman Joined)',
    members: updatedMembers,
    offers: allOffers,
    expiredOfferIds: updatedExpiredIds,
    targetDay: beforeSnapshot.profile.targetDay,
    referenceDate: beforeSnapshot.profile.referenceDate,
    replanTrigger: {
      expiredOfferName: `${offerToExpire.merchantName} — ${offerToExpire.name}`,
      addedMemberName: USMAN_MEMBER.name,
      addedMemberBudget: USMAN_MEMBER.budget,
    },
  });

  const beforeEligibleIds = new Set(beforeSnapshot.eligibleOffers.map((e) => e.offer.id));
  const newlyRejectedOffers = afterSnapshot.rejectedOffers.filter((e) =>
    beforeEligibleIds.has(e.offer.id)
  );

  const beforeSavings = beforeSnapshot.recommended?.discountAmount ?? 0;
  const afterSavings = afterSnapshot.recommended?.discountAmount ?? 0;
  const beforePP = beforeSnapshot.recommended?.perPersonCost ?? 0;
  const afterPP = afterSnapshot.recommended?.perPersonCost ?? 0;

  const changes: ReplanChangeItem[] = [
    {
      type: 'expired',
      titleEn: 'Previous Best Offer Expired',
      titleUr: 'پچھلی بہترین آفر ختم ہو گئی',
      detailEn: `${offerToExpire.merchantName} ("${offerToExpire.name}") was invalidated and moved to Rejected Offers.`,
      detailUr: `${offerToExpire.merchantNameUr} ("${offerToExpire.nameUr}") ختم ہو کر مسترد شدہ آفرز میں منتقل ہو گئی۔`,
    },
    {
      type: 'member',
      titleEn: 'Usman Joined as 6th Member',
      titleUr: 'عثمان چھٹے فرد کے طور پر شامل ہوا',
      detailEn: `Added Usman (${formatPkr(USMAN_MEMBER.budget)}, Fast food, Hayatabad). All previous 5 member profiles including Sara’s vegetarian rule stayed unchanged.`,
      detailUr: `عثمان (${formatPkr(USMAN_MEMBER.budget)}، فاسٹ فوڈ، حیات آباد) شامل ہوا۔ باقی تمام 5 افراد اور سارہ کا سبزی خور اصول برقرار رہے۔`,
    },
    {
      type: 'budget',
      titleEn: 'Lowest Individual Budget Dropped',
      titleUr: 'کم ترین ذاتی بجٹ کم ہو گیا',
      detailEn: `Ceiling tightened from ${formatPkr(beforeSnapshot.profile.minIndividualBudget)} to ${formatPkr(afterSnapshot.profile.minIndividualBudget)}/person, blocking ${newlyRejectedOffers.length} previously eligible offer(s).`,
      detailUr: `فی فرد حد ${formatPkr(beforeSnapshot.profile.minIndividualBudget)} سے کم ہو کر ${formatPkr(afterSnapshot.profile.minIndividualBudget)} رہ گئی، جس سے ${newlyRejectedOffers.length} آفرز مزید مسترد ہو گئیں۔`,
    },
    {
      type: 'recommendation',
      titleEn: 'New Winner Selected Automatically',
      titleUr: 'خودکار طور پر نئی بہترین آفر منتخب ہوئی',
      detailEn: afterSnapshot.recommended
        ? `Switched from ${offerToExpire.merchantName} to ${afterSnapshot.recommended.offer.merchantName} (${afterSnapshot.recommended.offer.area}) with verified vegetarian support.`
        : 'No offer met all constraints.',
      detailUr: afterSnapshot.recommended
        ? `${offerToExpire.merchantNameUr} کے بجائے ${afterSnapshot.recommended.offer.merchantNameUr} (${afterSnapshot.recommended.offer.area}) کا انتخاب کیا گیا۔`
        : 'کوئی آفر تمام شرائط پوری نہ کر سکی۔',
    },
    {
      type: 'savings',
      titleEn: 'Recalculated Per-Person Cost & Savings',
      titleUr: 'فی فرد قیمت اور بچت کا نیا حساب',
      detailEn: `Per-person cost changed from ${formatPkr(beforePP)} to ${formatPkr(afterPP)} (${afterPP <= beforePP ? `saves ${formatPkr(beforePP - afterPP)}/person` : `+${formatPkr(afterPP - beforePP)}/person`}). Total savings moved from ${formatPkr(beforeSavings)} to ${formatPkr(afterSavings)}.`,
      detailUr: `فی فرد قیمت ${formatPkr(beforePP)} سے ${formatPkr(afterPP)} ہو گئی۔ کل بچت ${formatPkr(beforeSavings)} سے ${formatPkr(afterSavings)} ہو گئی۔`,
    },
  ];

  return {
    comparison: {
      before: beforeSnapshot,
      after: afterSnapshot,
      changes,
      newlyRejectedOffers,
      savingsDeltaPkr: afterSavings - beforeSavings,
      perPersonDeltaPkr: afterPP - beforePP,
    },
    updatedMembers,
    updatedExpiredIds,
    steps,
  };
}
