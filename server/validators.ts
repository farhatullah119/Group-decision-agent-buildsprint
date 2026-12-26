import { AREAS, CATEGORIES } from '../src/data/mockData';
import { Area, FoodCategory, GroupMember, Language } from '../src/types';

export interface ValidatedAgentRequest {
  members: GroupMember[];
  expiredOfferIds: string[];
  language: Language;
  goal: string;
  targetDay: string;
  referenceDate: string;
}

const VALID_DAYS = new Set([
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]);

const AREA_SET = new Set<string>(AREAS);
const CATEGORY_SET = new Set<string>(CATEGORIES);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function validateMembersInput(raw: unknown): { ok: true; value: GroupMember[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 20) {
    return { ok: false, error: 'members must be an array with 1 to 20 entries.' };
  }

  const members: GroupMember[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') {
      return { ok: false, error: `members[${i}] must be an object.` };
    }
    const obj = item as Record<string, unknown>;
    const id = sanitizeText(obj.id, 64) || `mem-${i + 1}`;
    const name = sanitizeText(obj.name, 60);
    const nameUr = sanitizeText(obj.nameUr, 60) || name;
    const budget = Number(obj.budget);
    const preferredCategory = sanitizeText(obj.preferredCategory, 40);
    const preferredArea = sanitizeText(obj.preferredArea, 40);
    const vegetarianOnly = Boolean(obj.vegetarianOnly);
    const isNew = Boolean(obj.isNew);

    if (!name) {
      return { ok: false, error: `members[${i}].name is required.` };
    }
    if (!Number.isFinite(budget) || budget < 100 || budget > 100000) {
      return { ok: false, error: `members[${i}].budget must be between 100 and 100000 PKR.` };
    }
    if (!CATEGORY_SET.has(preferredCategory)) {
      return { ok: false, error: `members[${i}].preferredCategory is invalid.` };
    }
    if (!AREA_SET.has(preferredArea)) {
      return { ok: false, error: `members[${i}].preferredArea is invalid.` };
    }

    members.push({
      id,
      name,
      nameUr,
      budget: Math.round(budget),
      preferredCategory: preferredCategory as FoodCategory,
      preferredArea: preferredArea as Area,
      vegetarianOnly,
      isNew,
    });
  }

  return { ok: true, value: members };
}

export function validateAgentRequest(body: unknown): { ok: true; value: ValidatedAgentRequest } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const obj = body as Record<string, unknown>;

  const membersCheck = validateMembersInput(obj.members);
  if (!membersCheck.ok) {
    return membersCheck;
  }

  const language: Language = obj.language === 'ur' ? 'ur' : 'en';
  const expiredOfferIds = Array.isArray(obj.expiredOfferIds)
    ? obj.expiredOfferIds
        .filter((x): x is string => typeof x === 'string')
        .map((x) => x.trim().slice(0, 32))
        .filter((x) => x.length > 0)
        .slice(0, 50)
    : [];

  const goal = sanitizeText(obj.goal, 400);
  const rawDay = sanitizeText(obj.targetDay, 20);
  const targetDay = VALID_DAYS.has(rawDay) ? rawDay : 'Saturday';

  const rawDate = sanitizeText(obj.referenceDate, 10);
  const referenceDate = DATE_RE.test(rawDate) ? rawDate : '2026-12-26';

  return {
    ok: true,
    value: {
      members: membersCheck.value,
      expiredOfferIds: Array.from(new Set(expiredOfferIds)),
      language,
      goal,
      targetDay,
      referenceDate,
    },
  };
}
