import React from 'react';
import { ArrowRight, CheckCircle2, UserPlus, XCircle } from 'lucide-react';
import { formatPkr } from '../agent/tools';
import { REJECTION_LABELS, TEXT } from '../i18n/translations';
import { Language, ReplanComparison } from '../types';

interface BeforeAfterViewProps {
  comparison: ReplanComparison;
  lang: Language;
}

export const BeforeAfterView: React.FC<BeforeAfterViewProps> = ({ comparison, lang }) => {
  const t = TEXT[lang];
  const { before, after, changes, newlyRejectedOffers, savingsDeltaPkr, perPersonDeltaPkr } =
    comparison;

  const beforeWinner = before.recommended;
  const afterWinner = after.recommended;

  const rows = [
    {
      label: t.baMembers,
      b: String(before.profile.memberCount),
      a: String(after.profile.memberCount),
      highlight: true,
    },
    {
      label: t.baMinBudget,
      b: `${formatPkr(before.profile.minIndividualBudget)} (${before.profile.minBudgetMemberName})`,
      a: `${formatPkr(after.profile.minIndividualBudget)} (${after.profile.minBudgetMemberName})`,
      highlight: true,
    },
    {
      label: t.baTotalBudget,
      b: formatPkr(before.profile.totalBudget),
      a: formatPkr(after.profile.totalBudget),
      highlight: false,
    },
    {
      label: t.baWinner,
      b: beforeWinner
        ? `${lang === 'ur' ? beforeWinner.offer.merchantNameUr : beforeWinner.offer.merchantName}`
        : '—',
      a: afterWinner
        ? `${lang === 'ur' ? afterWinner.offer.merchantNameUr : afterWinner.offer.merchantName}`
        : '—',
      highlight: true,
    },
    {
      label: t.baOriginal,
      b: beforeWinner ? formatPkr(beforeWinner.originalTotal) : '—',
      a: afterWinner ? formatPkr(afterWinner.originalTotal) : '—',
      highlight: false,
    },
    {
      label: t.baDiscount,
      b: beforeWinner
        ? `${formatPkr(beforeWinner.discountAmount)} (${beforeWinner.savingsPercent}%)`
        : '—',
      a: afterWinner
        ? `${formatPkr(afterWinner.discountAmount)} (${afterWinner.savingsPercent}%)`
        : '—',
      highlight: true,
    },
    {
      label: t.baFinal,
      b: beforeWinner ? formatPkr(beforeWinner.finalTotal) : '—',
      a: afterWinner ? formatPkr(afterWinner.finalTotal) : '—',
      highlight: false,
    },
    {
      label: t.baPerPerson,
      b: beforeWinner ? formatPkr(beforeWinner.perPersonCost) : '—',
      a: afterWinner ? formatPkr(afterWinner.perPersonCost) : '—',
      highlight: true,
    },
    {
      label: t.baEligibleCount,
      b: String(before.eligibleOffers.length),
      a: String(after.eligibleOffers.length),
      highlight: false,
    },
  ];

  return (
    <section className="rounded-xl border border-slate-300 bg-white overflow-hidden animate-reveal">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">{t.beforeAfterTitle}</h2>
          <p className="mt-0.5 text-xs text-slate-600">{t.beforeAfterSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num">
          <span className="font-semibold text-emerald-700">
            {perPersonDeltaPkr <= 0
              ? `−${formatPkr(Math.abs(perPersonDeltaPkr))}/${lang === 'ur' ? 'فرد' : 'pp'}`
              : `+${formatPkr(perPersonDeltaPkr)}/${lang === 'ur' ? 'فرد' : 'pp'}`}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="text-slate-700">
            {lang === 'ur' ? 'بچت تبدیلی: ' : 'Savings Δ: '}
            {savingsDeltaPkr >= 0
              ? `+${formatPkr(savingsDeltaPkr)}`
              : `−${formatPkr(Math.abs(savingsDeltaPkr))}`}
          </span>
        </div>
      </div>

      {/* Side-by-side matrix */}
      <div className="subtle-scroll overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-slate-200 bg-white text-xs font-semibold">
              <th className="px-5 py-3 text-start text-slate-500">{t.colMetric}</th>
              <th className="px-5 py-3 text-start text-slate-600">{t.beforeLabel}</th>
              <th className="w-8 px-1 py-3 text-center text-slate-300" aria-hidden="true">
                <ArrowRight className={`inline h-3.5 w-3.5 ${lang === 'ur' ? 'rotate-180' : ''}`} />
              </th>
              <th className="px-5 py-3 text-start text-emerald-800 bg-emerald-50/50">
                {t.afterLabel}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.label}>
                <td className="px-5 py-2.5 font-medium text-slate-500">{r.label}</td>
                <td className="px-5 py-2.5 font-mono-num text-slate-600">{r.b}</td>
                <td className="px-1 py-2.5 text-center text-slate-300" aria-hidden="true">
                  →
                </td>
                <td
                  className={`px-5 py-2.5 font-mono-num bg-emerald-50/25 ${
                    r.highlight ? 'font-semibold text-slate-900' : 'text-slate-700'
                  }`}
                >
                  {r.a}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Itemized Explanations */}
      <div className="grid gap-5 border-t border-slate-200 bg-slate-50/60 p-5 lg:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-800 mb-3">{t.baChangesTitle}</h3>
          <ul className="space-y-2.5">
            {changes.map((c, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs">
                <span className="mt-0.5 shrink-0">
                  {c.type === 'expired' ? (
                    <XCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                  ) : c.type === 'member' ? (
                    <UserPlus className="h-4 w-4 text-sky-700" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <span className="font-semibold text-slate-900">
                    {lang === 'ur' ? c.titleUr : c.titleEn}:{' '}
                  </span>
                  <span className="text-slate-600 leading-relaxed">
                    {lang === 'ur' ? c.detailUr : c.detailEn}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-slate-800 mb-3">
            {t.baNewlyRejected} ({newlyRejectedOffers.length})
          </h3>
          {newlyRejectedOffers.length === 0 ? (
            <p className="text-xs text-slate-500">—</p>
          ) : (
            <ul className="space-y-2">
              {newlyRejectedOffers.map((item) => (
                <li
                  key={item.offer.id}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {lang === 'ur' ? item.offer.merchantNameUr : item.offer.merchantName}
                    </span>
                    <span className="font-medium text-rose-700">
                      {item.rejectionReasons
                        .map((r) => REJECTION_LABELS[lang][r.code])
                        .join(' · ')}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600 leading-relaxed">
                    {lang === 'ur'
                      ? item.rejectionReasons[0]?.detailUr
                      : item.rejectionReasons[0]?.detailEn}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
