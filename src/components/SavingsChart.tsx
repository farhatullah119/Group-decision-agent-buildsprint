import React from 'react';
import { formatPkr } from '../agent/tools';
import { TEXT } from '../i18n/translations';
import { EvaluatedOffer, Language } from '../types';

interface SavingsChartProps {
  eligibleOffers: EvaluatedOffer[];
  lang: Language;
}

export const SavingsChart: React.FC<SavingsChartProps> = ({ eligibleOffers, lang }) => {
  const t = TEXT[lang];
  const topOffers = eligibleOffers.slice(0, 6);

  if (topOffers.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-base font-semibold text-slate-900">{t.savingsChartTitle}</h3>
        <p className="mt-3 text-sm text-slate-500">{t.chartEmpty}</p>
      </section>
    );
  }

  const maxOriginal = Math.max(...topOffers.map((e) => e.originalTotal), 1);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{t.savingsChartTitle}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{t.savingsChartSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-900" aria-hidden="true" />
            {t.chartLegendFinal}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
            {t.chartLegendSaved}
          </span>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {topOffers.map((item, idx) => {
          const finalPct = Math.max(2, (item.finalTotal / maxOriginal) * 100);
          const savedPct = Math.max(1, (item.discountAmount / maxOriginal) * 100);
          const merchant = lang === 'ur' ? item.offer.merchantNameUr : item.offer.merchantName;

          return (
            <div key={item.offer.id} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-semibold text-slate-900">{merchant}</span>
                  {idx === 0 && (
                    <span className="ms-2 font-medium text-emerald-700">
                      {lang === 'ur' ? '· تجویز کردہ' : '· Recommended'}
                    </span>
                  )}
                  <span className="ms-2 text-slate-400">
                    {formatPkr(item.perPersonCost)}/{lang === 'ur' ? 'فرد' : 'pp'}
                  </span>
                </div>
                <div className="font-mono-num text-[11px] text-slate-600 shrink-0">
                  <span className="text-slate-400 line-through me-2">
                    {formatPkr(item.originalTotal)}
                  </span>
                  <span className="font-semibold text-slate-900 me-2">
                    {formatPkr(item.finalTotal)}
                  </span>
                  <span className="font-semibold text-emerald-700">
                    (−{formatPkr(item.discountAmount)} / {item.savingsPercent}%)
                  </span>
                </div>
              </div>

              <div className="h-3.5 w-full overflow-hidden rounded-md bg-slate-100 flex">
                <div
                  className="h-full bg-slate-900 transition-all duration-300"
                  style={{ width: `${finalPct}%` }}
                  title={`${t.chartLegendFinal}: ${formatPkr(item.finalTotal)}`}
                />
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${savedPct}%` }}
                  title={`${t.chartLegendSaved}: ${formatPkr(item.discountAmount)}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
