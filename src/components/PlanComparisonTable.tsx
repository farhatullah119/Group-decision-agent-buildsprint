import React from 'react';
import { CheckCircle2, Leaf, XCircle } from 'lucide-react';
import { formatPkr } from '../agent/tools';
import {
  AREA_LABELS,
  CATEGORY_LABELS,
  DISCOUNT_TYPE_LABELS,
  TEXT,
} from '../i18n/translations';
import { EvaluatedOffer, Language } from '../types';

interface PlanComparisonTableProps {
  recommended: EvaluatedOffer | null;
  runnerUp: EvaluatedOffer | null;
  lang: Language;
  onApproveClaim?: () => void;
  claimApproved?: boolean;
}

export const PlanComparisonTable: React.FC<PlanComparisonTableProps> = ({
  recommended,
  runnerUp,
  lang,
  onApproveClaim,
  claimApproved = false,
}) => {
  const t = TEXT[lang];

  if (!recommended) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">{t.topTwoTitle}</h2>
        <p className="mt-2 text-sm text-slate-500">{t.kpiRecNoMatch}</p>
      </section>
    );
  }

  const getName = (item: EvaluatedOffer) => (lang === 'ur' ? item.offer.nameUr : item.offer.name);
  const getMerchant = (item: EvaluatedOffer) =>
    lang === 'ur' ? item.offer.merchantNameUr : item.offer.merchantName;
  const getAreaCat = (item: EvaluatedOffer) =>
    `${AREA_LABELS[lang][item.offer.area]} · ${CATEGORY_LABELS[lang][item.offer.category]}`;

  const renderDiscountDesc = (item: EvaluatedOffer) => {
    const label = DISCOUNT_TYPE_LABELS[lang][item.offer.discountType];
    if (item.offer.discountType === 'percent' || item.offer.discountType === 'group') {
      return `${label} (${item.offer.discountValue}%)`;
    }
    if (item.offer.discountType === 'fixed' || item.offer.discountType === 'free_item') {
      return `${label} (${formatPkr(item.offer.discountValue)})`;
    }
    return label;
  };

  return (
    <div className="space-y-5">
      {/* Comparison Table of Top 2 Eligible Plans */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t.topTwoTitle}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{t.topTwoSubtitle}</p>
          </div>
          {onApproveClaim && (
            <button
              type="button"
              onClick={onApproveClaim}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-600 ${
                claimApproved
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {claimApproved ? t.claimedLabel : t.claimAction}
            </button>
          )}
        </div>

        <div className="subtle-scroll overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3 text-start">{t.colMetric}</th>
                <th className="px-5 py-3 text-start text-emerald-800 bg-emerald-50/60">
                  {t.colRecommended}
                </th>
                <th className="px-5 py-3 text-start text-slate-700">{t.colRunnerUp}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowMerchant}</td>
                <td className="px-5 py-3 font-semibold text-slate-900 bg-emerald-50/25">
                  {getMerchant(recommended)}
                </td>
                <td className="px-5 py-3 font-medium text-slate-800">
                  {runnerUp ? getMerchant(runnerUp) : '—'}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowOffer}</td>
                <td className="px-5 py-3 text-slate-800 bg-emerald-50/25">{getName(recommended)}</td>
                <td className="px-5 py-3 text-slate-700">{runnerUp ? getName(runnerUp) : '—'}</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowAreaCategory}</td>
                <td className="px-5 py-3 text-slate-700 bg-emerald-50/25">{getAreaCat(recommended)}</td>
                <td className="px-5 py-3 text-slate-600">{runnerUp ? getAreaCat(runnerUp) : '—'}</td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowDiscountType}</td>
                <td className="px-5 py-3 text-slate-700 bg-emerald-50/25">
                  {renderDiscountDesc(recommended)}
                </td>
                <td className="px-5 py-3 text-slate-600">
                  {runnerUp ? renderDiscountDesc(runnerUp) : '—'}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowOriginalTotal}</td>
                <td className="px-5 py-3 font-mono-num text-slate-700 bg-emerald-50/25">
                  {formatPkr(recommended.originalTotal)}
                </td>
                <td className="px-5 py-3 font-mono-num text-slate-600">
                  {runnerUp ? formatPkr(runnerUp.originalTotal) : '—'}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowDiscount}</td>
                <td className="px-5 py-3 font-mono-num font-semibold text-emerald-700 bg-emerald-50/25">
                  −{formatPkr(recommended.discountAmount)}
                  {recommended.discountCapped && (
                    <span className="ms-2 font-sans text-[11px] font-normal text-amber-700">
                      ({t.cappedNote})
                    </span>
                  )}
                </td>
                <td className="px-5 py-3 font-mono-num font-medium text-emerald-700">
                  {runnerUp ? `−${formatPkr(runnerUp.discountAmount)}` : '—'}
                  {runnerUp?.discountCapped && (
                    <span className="ms-2 font-sans text-[11px] font-normal text-amber-700">
                      ({t.cappedNote})
                    </span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowFinalTotal}</td>
                <td className="px-5 py-3 font-mono-num font-bold text-slate-900 bg-emerald-50/25">
                  {formatPkr(recommended.finalTotal)}
                </td>
                <td className="px-5 py-3 font-mono-num font-semibold text-slate-800">
                  {runnerUp ? formatPkr(runnerUp.finalTotal) : '—'}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowSavingsPct}</td>
                <td className="px-5 py-3 font-mono-num font-semibold text-emerald-700 bg-emerald-50/25">
                  {recommended.savingsPercent}%
                </td>
                <td className="px-5 py-3 font-mono-num text-emerald-700">
                  {runnerUp ? `${runnerUp.savingsPercent}%` : '—'}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowPerPerson}</td>
                <td className="px-5 py-3 font-mono-num font-bold text-slate-900 bg-emerald-50/25">
                  {formatPkr(recommended.perPersonCost)}
                </td>
                <td className="px-5 py-3 font-mono-num font-semibold text-slate-800">
                  {runnerUp ? formatPkr(runnerUp.perPersonCost) : '—'}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowVegOption}</td>
                <td className="px-5 py-3 bg-emerald-50/25">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                    <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                    {recommended.offer.vegetarianOption ? t.yes : t.no}
                  </span>
                </td>
                <td className="px-5 py-3">
                  {runnerUp ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                      {runnerUp.offer.vegetarianOption ? t.yes : t.no}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowExpiry}</td>
                <td className="px-5 py-3 font-mono-num text-slate-700 bg-emerald-50/25">
                  {recommended.offer.expiry}
                </td>
                <td className="px-5 py-3 font-mono-num text-slate-600">
                  {runnerUp ? runnerUp.offer.expiry : '—'}
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-500">{t.rowBudgetCheck}</td>
                <td className="px-5 py-3 bg-emerald-50/25">
                  {recommended.allMembersWithinBudget ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {t.affordableVerified}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-medium text-rose-700">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      {t.overBudgetWarning}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3">
                  {runnerUp ? (
                    runnerUp.allMembersWithinBudget ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        {t.affordableVerified}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-rose-700 font-medium">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        {t.overBudgetWarning}
                      </span>
                    )
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Per-member Budget & Dietary Verification Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">
            {t.memberMatrixTitle} · {getMerchant(recommended)}
          </h3>
        </div>
        <div className="subtle-scroll overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="px-5 py-2.5 text-start">{t.memberMatrixColMember}</th>
                <th className="px-5 py-2.5 text-end">{t.memberMatrixColBudget}</th>
                <th className="px-5 py-2.5 text-end">{t.memberMatrixColCost}</th>
                <th className="px-5 py-2.5 text-end">{t.memberMatrixColBuffer}</th>
                <th className="px-5 py-2.5 text-start">{t.memberMatrixColDietary}</th>
                <th className="px-5 py-2.5 text-start">{t.memberMatrixColPref}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recommended.memberChecks.map((mc) => (
                <tr key={mc.memberId} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-2.5 font-semibold text-slate-900">
                    {lang === 'ur' ? mc.memberNameUr : mc.memberName}
                  </td>
                  <td className="px-5 py-2.5 text-end font-mono-num text-slate-700">
                    {formatPkr(mc.budget)}
                  </td>
                  <td className="px-5 py-2.5 text-end font-mono-num font-semibold text-slate-900">
                    {formatPkr(mc.cost)}
                  </td>
                  <td
                    className={`px-5 py-2.5 text-end font-mono-num font-medium ${
                      mc.withinBudget ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {mc.withinBudget
                      ? `+${formatPkr(mc.remaining)}`
                      : `−${formatPkr(Math.abs(mc.remaining))}`}
                  </td>
                  <td className="px-5 py-2.5 text-xs">
                    {mc.vegetarianRequired ? (
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          mc.vegetarianSatisfied ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                        {mc.vegetarianSatisfied ? t.vegConfirmed : t.vegMissing}
                      </span>
                    ) : (
                      <span className="text-slate-500">{t.standardLabel}</span>
                    )}
                  </td>
                  <td className="px-5 py-2.5 text-xs text-slate-600">
                    {mc.withinBudget ? t.okLabel : t.overLabel}
                    {(mc.areaMatch || mc.categoryMatch) && (
                      <span className="text-slate-400">
                        {' · '}
                        {[
                          mc.areaMatch ? (lang === 'ur' ? 'علاقہ' : 'Area') : null,
                          mc.categoryMatch ? (lang === 'ur' ? 'کھانا' : 'Food') : null,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
