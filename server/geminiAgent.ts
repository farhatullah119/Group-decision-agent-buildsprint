import { GoogleGenAI } from '@google/genai';
import {
  calculate_group_savings,
  compare_group_options,
  explain_decision,
  formatPkr,
  get_group_profile,
  replan_group_decision,
  search_eligible_offers,
  validate_offer,
} from '../src/agent/tools';
import { DEMO_REFERENCE_DATE, DEMO_TARGET_DAY, MOCK_OFFERS } from '../src/data/mockData';
import {
  AgentStep,
  AgentToolName,
  DecisionSnapshot,
  GeminiAgentResponse,
  GroupMember,
  Language,
  ReplanComparison,
} from '../src/types';

export const GEMINI_AGENT_MODEL = 'gemini-helium';

function getGeminiClient(): GoogleGenAI {
  const project = process.env.GOOGLE_CLOUD_PROJECT?.trim();
  const location = process.env.GOOGLE_CLOUD_LOCATION?.trim() || 'us-central1';

  if (!project) {
    const err = new Error(
      'GOOGLE_CLOUD_PROJECT is not configured on the server for Vertex AI.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  return new GoogleGenAI({
    vertexai: true,
    project,
    location,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

/** Function tool declarations matching the 6 required Group Decision Agent tools */
const AGENT_TOOLS = [
  {
    type: 'function' as const,
    name: 'get_group_profile',
    description:
      'Loads the current group members, computes total budget, lowest individual budget cap, mandatory vegetarian constraints, and area/food preferences.',
    parameters: {
      type: 'object',
      properties: {
        targetDay: {
          type: 'string',
          description: 'Target outing day of week, e.g. Saturday.',
        },
        referenceDate: {
          type: 'string',
          description: 'Reference date in YYYY-MM-DD format used for expiry checks.',
        },
      },
      required: ['targetDay', 'referenceDate'],
    },
  },
  {
    type: 'function' as const,
    name: 'search_eligible_offers',
    description:
      'Searches the fictional Peshawar merchant mock catalog (14 merchants, 32 dining & activity offers) and reports total catalog size and vegetarian availability flags.',
    parameters: {
      type: 'object',
      properties: {
        areaFilter: {
          type: 'string',
          description: 'Optional Peshawar area filter, or "all" for all 5 neighborhoods.',
        },
        requireVegetarian: {
          type: 'boolean',
          description: 'Whether to count/flag offers that lack a vegetarian option.',
        },
      },
      required: ['requireVegetarian'],
    },
  },
  {
    type: 'function' as const,
    name: 'validate_offer',
    description:
      'Validates all offers (or a specific offerId) against expiry date, valid weekday, minimum spend, excluded products, redemption cap, min group size, and mandatory vegetarian rule.',
    parameters: {
      type: 'object',
      properties: {
        offerId: {
          type: 'string',
          description: 'Optional specific offer ID (e.g. "off-01"). Omit or pass "all" to validate the entire catalog.',
        },
      },
      required: [],
    },
  },
  {
    type: 'function' as const,
    name: 'calculate_group_savings',
    description:
      'Runs deterministic code arithmetic for original total, discount (respecting BOGO/% off/fixed/group/free item and maxDiscount cap), final total, savings %, per-person cost, and individual budget checks for every member.',
    parameters: {
      type: 'object',
      properties: {
        offerId: {
          type: 'string',
          description: 'Optional specific offer ID. Omit or pass "all" to calculate across all offers.',
        },
      },
      required: [],
    },
  },
  {
    type: 'function' as const,
    name: 'compare_group_options',
    description:
      'Ranks strictly eligible and universally affordable offers (never marking an offer affordable if even one member exceeds budget) and returns the top 2 plans plus rejected offers breakdown.',
    parameters: {
      type: 'object',
      properties: {
        topN: {
          type: 'number',
          description: 'Number of top eligible plans to compare (default 2).',
        },
      },
      required: [],
    },
  },
  {
    type: 'function' as const,
    name: 'replan_group_decision',
    description:
      'Handles live unexpected changes by marking the previous winning offer expired, adding Usman (PKR 1,000) as the 6th member while preserving the original 5 member profiles, re-validating all offers, recalculating savings, and returning BEFORE vs AFTER comparison.',
    parameters: {
      type: 'object',
      properties: {
        reason: {
          type: 'string',
          description: 'Short description of the trigger causing the replan.',
        },
      },
      required: ['reason'],
    },
  },
];

function buildSystemInstruction(language: Language, isReplan: boolean): string {
  const langInstruction =
    language === 'ur'
      ? 'Respond strictly in clear, natural Urdu (اردو) using accurate PKR figures returned by the tools. Keep merchant/tool names readable.'
      : 'Respond in crisp, concise English suitable for BuildSprint 2026 judges using accurate PKR figures returned by the tools.';

  return [
    'You are the Group Decision Agent orchestrator for BuildSprint 2026.',
    'You MUST orchestrate the provided function tools to inspect the group, search offers, validate rules, calculate savings, compare options, and (when requested) replan.',
    isReplan
      ? 'CRITICAL: First call replan_group_decision to apply the expired offer + Usman (PKR 1,000) joining, then summarize the BEFORE vs AFTER delta using ONLY exact tool numbers.'
      : 'CRITICAL: Call get_group_profile, search_eligible_offers, validate_offer, calculate_group_savings, and compare_group_options before writing your final recommendation.',
    'NEVER invent, estimate, or alter any PKR number, discount, percentage, or per-person cost — copy every figure strictly from tool results.',
    'NEVER mark an offer affordable if even one member exceeds their individual budget.',
    'Sara’s vegetarian requirement is mandatory when present in the group profile.',
    'Ask the user for explicit approval before simulating any reward claim; remind them this uses fictional mock data (not real BOGO Liv promotions).',
    langInstruction,
    'Format your final answer as 3–5 concise sentences/bullets: recommended winner & savings, runner-up comparison, key rejected reasons (including vegetarian/expiry/budget), and approval prompt.',
  ].join(' ');
}

function summarizeTextFromSteps(steps: unknown): string {
  if (!Array.isArray(steps)) return '';
  const chunks: string[] = [];
  for (const step of steps) {
    if (step && typeof step === 'object' && (step as { type?: string }).type === 'model_output') {
      const content = (step as { content?: unknown }).content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (
            block &&
            typeof block === 'object' &&
            (block as { type?: string }).type === 'text' &&
            typeof (block as { text?: unknown }).text === 'string'
          ) {
            chunks.push((block as { text: string }).text);
          }
        }
      }
    }
  }
  return chunks.join('').trim();
}

function buildSnapshotFromEvaluated(
  label: string,
  members: GroupMember[],
  expiredOfferIds: string[],
  targetDay: string,
  referenceDate: string
): DecisionSnapshot {
  const profile = get_group_profile(members, targetDay, referenceDate);
  const evaluatedOffers = MOCK_OFFERS.map((offer) =>
    calculate_group_savings(offer, profile, expiredOfferIds)
  );
  const comparison = compare_group_options(evaluatedOffers);
  const explanation = explain_decision(
    profile,
    comparison.recommended,
    comparison.runnerUp,
    comparison.rejected
  );

  return {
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
  };
}

/** Retries transient upstream Gemini errors with bounded exponential backoff */
async function createInteractionWithRetry(
  ai: GoogleGenAI,
  payload: Record<string, unknown>,
  maxAttempts = 2
) {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return await (ai.interactions as any).create(payload);
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /429|503|500|timeout|overloaded|fetch failed/i.test(msg);
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastErr;
}

export async function runGeminiAgent(params: {
  members: GroupMember[];
  expiredOfferIds: string[];
  language: Language;
  goal?: string;
  targetDay?: string;
  referenceDate?: string;
  mode: 'evaluate' | 'replan';
}): Promise<GeminiAgentResponse> {
  const ai = getGeminiClient();
  const targetDay = params.targetDay || DEMO_TARGET_DAY;
  const referenceDate = params.referenceDate || DEMO_REFERENCE_DATE;
  const isReplan = params.mode === 'replan';

  const baseSnapshot = buildSnapshotFromEvaluated(
    isReplan ? 'Before Change (5 Members)' : 'Current Plan',
    params.members,
    params.expiredOfferIds,
    targetDay,
    referenceDate
  );

  let currentSnapshot = baseSnapshot;
  let comparisonResult: ReplanComparison | undefined;
  let updatedMembers: GroupMember[] | undefined;
  let updatedExpiredIds: string[] | undefined;

  const toolSteps: AgentStep[] = [];
  let seq = 1;

  const executeTool = (name: string, rawArgs: Record<string, unknown>, callId: string) => {
    const start = Date.now();
    let resultPayload: Record<string, unknown> = {};
    let titleEn = name;
    let titleUr = name;
    let summaryEn = '';
    let summaryUr = '';
    let status: AgentStep['status'] = 'completed';

    switch (name as AgentToolName) {
      case 'get_group_profile': {
        const prof = get_group_profile(currentSnapshot.profile.members, targetDay, referenceDate);
        resultPayload = {
          memberCount: prof.memberCount,
          totalBudgetPkr: prof.totalBudget,
          minIndividualBudgetPkr: prof.minIndividualBudget,
          minBudgetMember: prof.minBudgetMemberName,
          vegetarianRequired: prof.vegetarianRequired,
          vegetarianMembers: prof.vegetarianMembers,
          members: prof.members.map((m) => ({
            name: m.name,
            budget: m.budget,
            category: m.preferredCategory,
            area: m.preferredArea,
            vegetarianOnly: m.vegetarianOnly,
          })),
        };
        titleEn = 'Load group profile & hard rules';
        titleUr = 'گروپ پروفائل اور لازمی شرائط لوڈ کریں';
        summaryEn = `Loaded ${prof.memberCount} members (total ${formatPkr(prof.totalBudget)}, lowest cap ${formatPkr(prof.minIndividualBudget)} for ${prof.minBudgetMemberName}). Veg required: ${prof.vegetarianRequired ? prof.vegetarianMembers.join(', ') : 'No'}.`;
        summaryUr = `${prof.memberCount} افراد لوڈ ہوئے (کل بجٹ ${formatPkr(prof.totalBudget)}، کم ترین حد ${formatPkr(prof.minIndividualBudget)} ${prof.minBudgetMemberName} کے لیے)۔`;
        break;
      }
      case 'search_eligible_offers': {
        const areaArg = typeof rawArgs.areaFilter === 'string' ? rawArgs.areaFilter : 'all';
        const scopedOffers =
          areaArg && areaArg !== 'all'
            ? MOCK_OFFERS.filter((o) => o.area.toLowerCase() === areaArg.toLowerCase())
            : MOCK_OFFERS;
        const sr = search_eligible_offers(
          scopedOffers,
          currentSnapshot.profile,
          currentSnapshot.expiredOfferIds
        );
        const merchantCount = new Set(scopedOffers.map((o) => o.merchantId)).size;
        resultPayload = {
          offersScanned: sr.totalCatalogCount,
          merchantsCount: merchantCount,
          areasCovered: sr.areasCovered,
          flaggedNoVegetarian: sr.quickFilteredOutVegetarian,
          explicitlyExpiredIds: sr.explicitlyExpiredIds,
          sampleActivityOffers: scopedOffers
            .filter((o) => o.category === 'Activity')
            .map((o) => ({ id: o.id, merchant: o.merchantName, name: o.name, area: o.area })),
        };
        titleEn = 'Search Peshawar dining & activity offers';
        titleUr = 'پشاور کے کھانوں اور تفریحی آفرز تلاش کریں';
        summaryEn = `Scanned ${sr.totalCatalogCount} mock offers across ${merchantCount} merchants (${sr.quickFilteredOutVegetarian} lack vegetarian options).`;
        summaryUr = `${merchantCount} فرضی مرچنٹس کی ${sr.totalCatalogCount} آفرز اسکین کی گئیں (${sr.quickFilteredOutVegetarian} میں سبزی خور آپشن نہیں)۔`;
        break;
      }
      case 'validate_offer': {
        const offerId = typeof rawArgs.offerId === 'string' ? rawArgs.offerId : 'all';
        if (offerId && offerId !== 'all') {
          const found = MOCK_OFFERS.find((o) => o.id === offerId);
          if (!found) {
            resultPayload = { error: `Offer ${offerId} not found.` };
            status = 'failed';
            summaryEn = `Offer ${offerId} was not found.`;
            summaryUr = `آفر ${offerId} نہیں ملی۔`;
          } else {
            const v = validate_offer(
              found,
              currentSnapshot.profile,
              currentSnapshot.expiredOfferIds
            );
            resultPayload = {
              offerId: found.id,
              merchant: found.merchantName,
              isRuleValid: v.isRuleValid,
              rejectionReasons: v.rejectionReasons.map((r) => ({ code: r.code, detail: r.detailEn })),
            };
            summaryEn = v.isRuleValid
              ? `${found.merchantName} passed all merchant rules.`
              : `${found.merchantName} failed: ${v.rejectionReasons.map((r) => r.code).join(', ')}.`;
            summaryUr = v.isRuleValid
              ? `${found.merchantNameUr} تمام شرائط پر پوری اتری۔`
              : `${found.merchantNameUr} مسترد ہوئی: ${v.rejectionReasons.map((r) => r.code).join('، ')}۔`;
          }
        } else {
          const breakdown: Record<string, number> = {};
          let passed = 0;
          for (const o of MOCK_OFFERS) {
            const v = validate_offer(o, currentSnapshot.profile, currentSnapshot.expiredOfferIds);
            if (v.isRuleValid) passed++;
            else v.rejectionReasons.forEach((r) => (breakdown[r.code] = (breakdown[r.code] || 0) + 1));
          }
          resultPayload = {
            totalValidated: MOCK_OFFERS.length,
            passedBusinessRules: passed,
            failedBusinessRules: MOCK_OFFERS.length - passed,
            failureBreakdown: breakdown,
          };
          summaryEn = `Validated ${MOCK_OFFERS.length} offers: ${passed} passed rules, ${MOCK_OFFERS.length - passed} rejected.`;
          summaryUr = `${MOCK_OFFERS.length} آفرز کی جانچ: ${passed} پاس، ${MOCK_OFFERS.length - passed} مسترد۔`;
        }
        titleEn = 'Validate expiry, weekday, spend & exclusions';
        titleUr = 'معیاد، دن، کم از کم خرچ اور پابندیاں چیک کریں';
        break;
      }
      case 'calculate_group_savings': {
        const offerId = typeof rawArgs.offerId === 'string' ? rawArgs.offerId : 'all';
        const targetEvaluated =
          offerId && offerId !== 'all'
            ? currentSnapshot.evaluatedOffers.filter((e) => e.offer.id === offerId)
            : currentSnapshot.evaluatedOffers;
        const ruleValid = targetEvaluated.filter((e) => e.isRuleValid);
        const overBudgetCount = ruleValid.filter((e) => !e.allMembersWithinBudget).length;
        resultPayload = {
          groupSize: currentSnapshot.profile.memberCount,
          calculatedCount: ruleValid.length,
          overBudgetBlocked: overBudgetCount,
          topCalculatedPlans: ruleValid
            .filter((e) => e.allMembersWithinBudget)
            .sort((a, b) => b.discountAmount - a.discountAmount)
            .slice(0, 5)
            .map((e) => ({
              id: e.offer.id,
              merchant: e.offer.merchantName,
              offer: e.offer.name,
              category: e.offer.category,
              area: e.offer.area,
              originalTotal: e.originalTotal,
              discountAmount: e.discountAmount,
              discountCapped: e.discountCapped,
              finalTotal: e.finalTotal,
              savingsPercent: e.savingsPercent,
              perPersonCost: e.perPersonCost,
              allMembersWithinBudget: e.allMembersWithinBudget,
            })),
          overBudgetExamples: ruleValid
            .filter((e) => !e.allMembersWithinBudget)
            .slice(0, 4)
            .map((e) => ({
              merchant: e.offer.merchantName,
              perPersonCost: e.perPersonCost,
              failedMembers: e.overBudgetMembers.map((m) => `${m.memberName} (${formatPkr(m.budget)})`),
            })),
        };
        titleEn = 'Calculate exact totals & per-member budgets';
        titleUr = 'درست بچت اور ہر فرد کے بجٹ کا حساب لگائیں';
        summaryEn = `Calculated exact math for ${ruleValid.length} rule-valid offers. Blocked ${overBudgetCount} offer(s) where at least one member exceeds budget.`;
        summaryUr = `${ruleValid.length} درست آفرز کا حساب مکمل۔ ${overBudgetCount} آفرز بجٹ سے تجاوز کی وجہ سے روکی گئیں۔`;
        break;
      }
      case 'compare_group_options': {
        const topN = Math.min(Math.max(Number(rawArgs.topN) || 2, 1), 5);
        const topPlans = currentSnapshot.eligibleOffers.slice(0, topN);
        resultPayload = {
          eligibleCount: currentSnapshot.eligibleOffers.length,
          rejectedCount: currentSnapshot.rejectedOffers.length,
          recommended: currentSnapshot.recommended
            ? {
                merchant: currentSnapshot.recommended.offer.merchantName,
                offer: currentSnapshot.recommended.offer.name,
                area: currentSnapshot.recommended.offer.area,
                category: currentSnapshot.recommended.offer.category,
                originalTotal: formatPkr(currentSnapshot.recommended.originalTotal),
                discount: formatPkr(currentSnapshot.recommended.discountAmount),
                finalTotal: formatPkr(currentSnapshot.recommended.finalTotal),
                savingsPercent: `${currentSnapshot.recommended.savingsPercent}%`,
                perPersonCost: formatPkr(currentSnapshot.recommended.perPersonCost),
                vegetarianOption: currentSnapshot.recommended.offer.vegetarianOption,
              }
            : null,
          comparedPlans: topPlans.map((e) => ({
            merchant: e.offer.merchantName,
            offer: e.offer.name,
            discount: formatPkr(e.discountAmount),
            finalTotal: formatPkr(e.finalTotal),
            perPersonCost: formatPkr(e.perPersonCost),
            savingsPercent: `${e.savingsPercent}%`,
          })),
          sampleRejected: currentSnapshot.rejectedOffers.slice(0, 6).map((r) => ({
            merchant: r.offer.merchantName,
            offer: r.offer.name,
            reasons: r.rejectionReasons.map((x) => `${x.code}: ${x.detailEn}`),
          })),
        };
        titleEn = 'Compare top eligible affordable plans';
        titleUr = 'بہترین اہل منصوبوں کا موازنہ کریں';
        summaryEn = currentSnapshot.recommended
          ? `Recommended ${currentSnapshot.recommended.offer.merchantName} (${formatPkr(currentSnapshot.recommended.perPersonCost)}/pp, save ${formatPkr(currentSnapshot.recommended.discountAmount)}).`
          : 'No eligible affordable plan found.';
        summaryUr = currentSnapshot.recommended
          ? `${currentSnapshot.recommended.offer.merchantNameUr} (${formatPkr(currentSnapshot.recommended.perPersonCost)} فی فرد، بچت ${formatPkr(currentSnapshot.recommended.discountAmount)}) منتخب ہوئی۔`
          : 'کوئی اہل آفر دستیاب نہیں۔';
        break;
      }
      case 'replan_group_decision': {
        const replanned = replan_group_decision(baseSnapshot, MOCK_OFFERS);
        comparisonResult = replanned.comparison;
        currentSnapshot = replanned.comparison.after;
        updatedMembers = replanned.updatedMembers;
        updatedExpiredIds = replanned.updatedExpiredIds;
        status = 'warning';
        resultPayload = {
          expiredOffer: baseSnapshot.recommended
            ? `${baseSnapshot.recommended.offer.merchantName} — ${baseSnapshot.recommended.offer.name}`
            : 'none',
          beforeMemberCount: baseSnapshot.profile.memberCount,
          afterMemberCount: currentSnapshot.profile.memberCount,
          beforeMinBudget: formatPkr(baseSnapshot.profile.minIndividualBudget),
          afterMinBudget: formatPkr(currentSnapshot.profile.minIndividualBudget),
          beforeWinner: baseSnapshot.recommended?.offer.merchantName ?? null,
          beforePerPerson: baseSnapshot.recommended
            ? formatPkr(baseSnapshot.recommended.perPersonCost)
            : null,
          beforeDiscount: baseSnapshot.recommended
            ? formatPkr(baseSnapshot.recommended.discountAmount)
            : null,
          afterWinner: currentSnapshot.recommended?.offer.merchantName ?? null,
          afterPerPerson: currentSnapshot.recommended
            ? formatPkr(currentSnapshot.recommended.perPersonCost)
            : null,
          afterDiscount: currentSnapshot.recommended
            ? formatPkr(currentSnapshot.recommended.discountAmount)
            : null,
          newlyRejectedOffers: replanned.comparison.newlyRejectedOffers.map((e) => ({
            merchant: e.offer.merchantName,
            reasons: e.rejectionReasons.map((r) => r.code),
          })),
        };
        titleEn = 'Replan after expiry & Usman joining';
        titleUr = 'آفر ختم ہونے اور عثمان کے شامل ہونے کے بعد ری پلان';
        summaryEn = `Expired previous winner, added Usman (Rs 1,000), preserved 5 original profiles. New winner: ${currentSnapshot.recommended?.offer.merchantName ?? 'None'}.`;
        summaryUr = `پرانی آفر ختم، عثمان (1,000 روپے) شامل۔ نئی تجویز: ${currentSnapshot.recommended?.offer.merchantNameUr ?? 'کوئی نہیں'}۔`;
        break;
      }
      default: {
        resultPayload = { error: `Unknown tool: ${name}` };
        status = 'failed';
        summaryEn = `Unknown tool requested: ${name}`;
        summaryUr = `نامعلوم ٹول: ${name}`;
      }
    }

    toolSteps.push({
      id: `gemini-step-${seq}`,
      stepNumber: seq++,
      tool: name as AgentToolName,
      titleEn,
      titleUr,
      status,
      durationMs: Math.max(15, Date.now() - start),
      input: rawArgs,
      output: resultPayload,
      summaryEn,
      summaryUr,
      source: 'gemini_tool_call',
      callId,
    });

    return resultPayload;
  };

  const userGoalText = isReplan
    ? `Trigger replanning now: The previous main recommended offer expired AND a 6th friend Usman joined with PKR 1,000 budget (Fast food, Hayatabad). Keep the other 5 member profiles unchanged including Sara's mandatory vegetarian rule. Call replan_group_decision and then explain the BEFORE vs AFTER changes clearly.`
    : params.goal && params.goal.length > 0
    ? `${params.goal} (Target day: ${targetDay}, Reference date: ${referenceDate}). Execute the tools step by step and recommend the best eligible offer.`
    : `Run the official BuildSprint 2026 Judge Scenario for the ${params.members.length}-member group planning Saturday dinner and an activity in Peshawar (date: ${referenceDate}). Call get_group_profile, search_eligible_offers, validate_offer, calculate_group_savings, and compare_group_options, then explain your recommendation and key rejections clearly.`;

  const systemInstruction = buildSystemInstruction(params.language, isReplan);

  // Stateless multi-turn step replay (store: false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const conversationHistory: any[] = [
    { type: 'user_input', content: [{ type: 'text', text: userGoalText }] },
  ];

  let finalNarrative = '';
  const maxTurns = 8;

  for (let turn = 0; turn < maxTurns; turn++) {
    const interaction = await createInteractionWithRetry(ai, {
      model: GEMINI_AGENT_MODEL,
      system_instruction: systemInstruction,
      input: conversationHistory,
      tools: AGENT_TOOLS,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const returnedSteps = Array.isArray(interaction.steps) ? interaction.steps : [];
    const functionCalls = returnedSteps.filter(
      (step: { type?: string }) => step && step.type === 'function_call'
    );

    if (functionCalls.length === 0) {
      finalNarrative =
        (typeof interaction.output_text === 'string' && interaction.output_text.trim()) ||
        summarizeTextFromSteps(returnedSteps);
      break;
    }

    const resultSteps = functionCalls.map(
      (call: { id?: string; name?: string; arguments?: Record<string, unknown> }) => {
        const callId = call.id || `call-${seq}`;
        const name = call.name || '';
        const args = call.arguments && typeof call.arguments === 'object' ? call.arguments : {};
        const output = executeTool(name, args, callId);
        return {
          type: 'function_result' as const,
          call_id: callId,
          name,
          result: JSON.stringify(output),
        };
      }
    );

    conversationHistory.push(...returnedSteps, ...resultSteps);
  }

  // Ensure replan actually ran deterministically if the model didn't invoke replan_group_decision directly
  if (isReplan && !comparisonResult) {
    executeTool(
      'replan_group_decision',
      { reason: 'Expired main offer + Usman joined with PKR 1,000' },
      `server-enforced-replan-${Date.now()}`
    );
  }

  // Guarantee ALL core tool steps appear in Agent Log (not only replan) with real input & output summaries
  const requiredTools: Array<{ name: AgentToolName; defaultArgs: Record<string, unknown> }> = [
    { name: 'get_group_profile', defaultArgs: { targetDay, referenceDate } },
    {
      name: 'search_eligible_offers',
      defaultArgs: { areaFilter: 'all', requireVegetarian: currentSnapshot.profile.vegetarianRequired },
    },
    { name: 'validate_offer', defaultArgs: { offerId: 'all' } },
    { name: 'calculate_group_savings', defaultArgs: { offerId: 'all' } },
    { name: 'compare_group_options', defaultArgs: { topN: 2 } },
  ];

  const loggedToolNames = new Set(toolSteps.map((s) => s.tool));
  for (const reqTool of requiredTools) {
    if (!loggedToolNames.has(reqTool.name)) {
      executeTool(reqTool.name, reqTool.defaultArgs, `deterministic-${reqTool.name}`);
      const added = toolSteps[toolSteps.length - 1];
      if (added) {
        added.source = 'local_deterministic';
      }
      loggedToolNames.add(reqTool.name);
    }
  }

  return {
    mode: 'gemini',
    model: GEMINI_AGENT_MODEL,
    language: params.language,
    narrative:
      finalNarrative ||
      (params.language === 'ur'
        ? currentSnapshot.explanation.headlineUr
        : currentSnapshot.explanation.headlineEn),
    snapshot: currentSnapshot,
    comparison: comparisonResult,
    updatedMembers,
    updatedExpiredIds,
    steps: toolSteps,
    toolCallCount: toolSteps.length,
    executedAt: new Date().toISOString(),
  };
}
