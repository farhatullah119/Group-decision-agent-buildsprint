import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculate_group_savings,
  compare_group_options,
  get_group_profile,
  replan_group_decision,
  runAgentPipeline,
  validate_offer,
} from '../src/agent/tools';
import {
  DEMO_REFERENCE_DATE,
  DEMO_TARGET_DAY,
  INITIAL_MEMBERS,
  MOCK_MERCHANTS,
  MOCK_OFFERS,
} from '../src/data/mockData';
import { validateAgentRequest } from '../server/validators';

test('mock dataset meets minimum counts and includes dining + activity offers', () => {
  assert.ok(MOCK_MERCHANTS.length >= 12, 'Expected at least 12 fictional merchants');
  assert.ok(MOCK_OFFERS.length >= 30, 'Expected at least 30 fictional offers');
  assert.ok(
    MOCK_OFFERS.some((o) => o.discountType === 'BOGO'),
    'Expected at least one BOGO offer'
  );
  assert.ok(
    MOCK_OFFERS.some((o) => o.category === 'Activity'),
    'Expected at least one activity offer'
  );
});

test('get_group_profile aggregates Saturday Friends Plan correctly', () => {
  const profile = get_group_profile(INITIAL_MEMBERS, DEMO_TARGET_DAY, DEMO_REFERENCE_DATE);
  assert.equal(profile.memberCount, 5);
  assert.equal(profile.totalBudget, 8500);
  assert.equal(profile.minIndividualBudget, 1500);
  assert.equal(profile.vegetarianRequired, true);
  assert.deepEqual(profile.vegetarianMembers, ['Sara']);
});

test('validate_offer catches every required edge case', () => {
  const profile = get_group_profile(INITIAL_MEMBERS, DEMO_TARGET_DAY, DEMO_REFERENCE_DATE);
  const byCode = new Map<string, number>();

  for (const offer of MOCK_OFFERS) {
    const res = validate_offer(offer, profile, []);
    for (const r of res.rejectionReasons) {
      byCode.set(r.code, (byCode.get(r.code) || 0) + 1);
    }
  }

  for (const required of [
    'expired',
    'wrong_weekday',
    'min_spend_not_met',
    'excluded_product',
    'no_vegetarian',
    'redemption_limit_reached',
  ]) {
    assert.ok(
      (byCode.get(required) || 0) >= 1,
      `Expected at least one offer rejected for ${required}`
    );
  }
});

test('calculate_group_savings enforces maxDiscount caps and exact per-person math', () => {
  const profile = get_group_profile(INITIAL_MEMBERS, DEMO_TARGET_DAY, DEMO_REFERENCE_DATE);
  const utGrill = MOCK_OFFERS.find((o) => o.id === 'off-01')!;
  const calc = calculate_group_savings(utGrill, profile, []);

  assert.equal(calc.originalTotal, 8000);
  assert.equal(calc.discountAmount, 2000);
  assert.equal(calc.finalTotal, 6000);
  assert.equal(calc.savingsPercent, 25);
  assert.equal(calc.perPersonCost, 1200);
  assert.equal(calc.allMembersWithinBudget, true);
  assert.equal(calc.validationStatus, 'eligible');

  // Verify cap on BOGO offer (off-07: maxDiscount 1550)
  const bogo = MOCK_OFFERS.find((o) => o.id === 'off-07')!;
  const bogoCalc = calculate_group_savings(bogo, profile, []);
  assert.equal(bogoCalc.discountCapped, true);
  assert.equal(bogoCalc.discountAmount, 1550);
  assert.equal(bogoCalc.finalTotal, bogoCalc.originalTotal - 1550);
});

test('never recommends an offer when even one member exceeds budget', () => {
  const sixWithTight = [
    ...INITIAL_MEMBERS,
    {
      id: 'mem-test',
      name: 'TestGuest',
      nameUr: 'ٹیسٹ',
      budget: 500,
      preferredCategory: 'Affordable' as const,
      preferredArea: 'Board Bazaar' as const,
      vegetarianOnly: false,
    },
  ];
  const profile = get_group_profile(sixWithTight, DEMO_TARGET_DAY, DEMO_REFERENCE_DATE);
  const evaluated = MOCK_OFFERS.map((o) => calculate_group_savings(o, profile, []));
  const compared = compare_group_options(evaluated);
  assert.equal(compared.eligible.length, 0);
  assert.equal(compared.recommended, null);
});

test('replan_group_decision expires main offer, adds Usman Rs 1000, preserves Sara veg rule, and switches recommendation', () => {
  const before = runAgentPipeline({
    label: 'Before',
    members: INITIAL_MEMBERS,
    offers: MOCK_OFFERS,
  }).snapshot;

  assert.equal(before.recommended?.offer.id, 'off-01');
  assert.equal(before.profile.memberCount, 5);

  const { comparison, updatedMembers, updatedExpiredIds } = replan_group_decision(
    before,
    MOCK_OFFERS
  );

  assert.equal(updatedMembers.length, 6);
  assert.ok(updatedExpiredIds.includes('off-01'));
  assert.equal(comparison.after.profile.minIndividualBudget, 1000);
  assert.equal(comparison.after.profile.vegetarianRequired, true);
  assert.ok(comparison.after.recommended, 'Expected a new eligible winner after replan');
  assert.notEqual(comparison.after.recommended?.offer.id, 'off-01');
  assert.ok(
    comparison.after.recommended!.perPersonCost <= 1000,
    'New winner must fit Usman Rs 1000 budget'
  );
  assert.equal(comparison.after.recommended!.offer.vegetarianOption, true);
  // Previous runner-up Crescent Oven (off-02) becomes over budget for Usman
  assert.ok(
    comparison.newlyRejectedOffers.some((e) => e.offer.id === 'off-02'),
    'Expected Crescent Oven to be newly rejected for exceeding Usman budget'
  );
});

test('validateAgentRequest rejects malformed bodies and accepts valid payloads', () => {
  const bad = validateAgentRequest({ members: [] });
  assert.equal(bad.ok, false);

  const badBudget = validateAgentRequest({
    members: [{ ...INITIAL_MEMBERS[0], budget: -50 }],
  });
  assert.equal(badBudget.ok, false);

  const good = validateAgentRequest({
    members: INITIAL_MEMBERS,
    language: 'ur',
    expiredOfferIds: ['off-01'],
    goal: 'Compare top options',
  });
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.value.language, 'ur');
    assert.equal(good.value.members.length, 5);
  }
});
