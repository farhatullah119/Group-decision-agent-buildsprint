import React, { useMemo, useState } from 'react';
import { CheckCircle2, Leaf, Search, XCircle } from 'lucide-react';
import { formatPkr } from '../agent/tools';
import { AREAS, CATEGORIES } from '../data/mockData';
import {
  AREA_LABELS,
  CATEGORY_LABELS,
  DISCOUNT_TYPE_LABELS,
  REJECTION_LABELS,
  TEXT,
} from '../i18n/translations';
import { Area, DiscountType, EvaluatedOffer, FoodCategory, Language } from '../types';

interface OffersExplorerProps {
  evaluatedOffers: EvaluatedOffer[];
  lang: Language;
  rejectedOnlyMode?: boolean;
}

const DISCOUNT_TYPES: DiscountType[] = ['BOGO', 'percent', 'fixed', 'group', 'free_item'];

export const OffersExplorer: React.FC<OffersExplorerProps> = ({
  evaluatedOffers,
  lang,
  rejectedOnlyMode = false,
}) => {
  const t = TEXT[lang];
  const [query, setQuery] = useState('');
  const [area, setArea] = useState<'all' | Area>('all');
  const [category, setCategory] = useState<'all' | FoodCategory>('all');
  const [discountType, setDiscountType] = useState<'all' | DiscountType>('all');
  const [status, setStatus] = useState<'all' | 'eligible' | 'rejected'>(
    rejectedOnlyMode ? 'rejected' : 'all'
  );
  const [vegOnly, setVegOnly] = useState(false);

  const effectiveStatus = rejectedOnlyMode ? 'rejected' : status;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return evaluatedOffers.filter((item) => {
      if (effectiveStatus !== 'all' && item.validationStatus !== effectiveStatus) return false;
      if (area !== 'all' && item.offer.area !== area) return false;
      if (category !== 'all' && item.offer.category !== category) return false;
      if (discountType !== 'all' && item.offer.discountType !== discountType) return false;
      if (vegOnly && !item.offer.vegetarianOption) return false;
      if (q) {
        const hay = [
          item.offer.name,
          item.offer.nameUr,
          item.offer.merchantName,
          item.offer.merchantNameUr,
          item.offer.area,
          item.offer.category,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [evaluatedOffers, effectiveStatus, area, category, discountType, vegOnly, query]);

  const clearAll = () => {
    setQuery('');
    setArea('all');
    setCategory('all');
    setDiscountType('all');
    if (!rejectedOnlyMode) setStatus('all');
    setVegOnly(false);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {rejectedOnlyMode ? t.rejectedTitle : t.offersTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {rejectedOnlyMode ? t.rejectedSubtitle : t.offersSubtitle}
          </p>
        </div>
        <span className="font-mono-num text-xs text-slate-500">
          {t.offerCountShowing(filtered.length, evaluatedOffers.length)}
        </span>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 ps-9 pe-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={area}
            onChange={(e) => setArea(e.target.value as 'all' | Area)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:bg-white focus:outline-none"
          >
            <option value="all">{t.filterAreaAll}</option>
            {AREAS.map((a) => (
              <option key={a} value={a}>
                {AREA_LABELS[lang][a]}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as 'all' | FoodCategory)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:bg-white focus:outline-none"
          >
            <option value="all">{t.filterCategoryAll}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[lang][c]}
              </option>
            ))}
          </select>

          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as 'all' | DiscountType)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:bg-white focus:outline-none"
          >
            <option value="all">{t.filterTypeAll}</option>
            {DISCOUNT_TYPES.map((dt) => (
              <option key={dt} value={dt}>
                {DISCOUNT_TYPE_LABELS[lang][dt]}
              </option>
            ))}
          </select>

          {!rejectedOnlyMode && (
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'all' | 'eligible' | 'rejected')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:bg-white focus:outline-none"
            >
              <option value="all">{t.filterStatusAll}</option>
              <option value="eligible">{t.filterStatusEligible}</option>
              <option value="rejected">{t.filterStatusRejected}</option>
            </select>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(e) => setVegOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
            />
            <Leaf className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <span>{t.filterVegOnly}</span>
          </label>

          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
          >
            {t.clearFilters}
          </button>
        </div>
      </div>

      {/* Results List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center">
          <p className="text-sm text-slate-500">{t.noFilterResults}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const { offer } = item;
            const isEligible = item.validationStatus === 'eligible';
            const offerTitle = lang === 'ur' ? offer.nameUr : offer.name;
            const merchantTitle = lang === 'ur' ? offer.merchantNameUr : offer.merchantName;
            const desc = lang === 'ur' ? offer.descriptionUr : offer.description;

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {merchantTitle} · {AREA_LABELS[lang][offer.area]} ·{' '}
                        {CATEGORY_LABELS[lang][offer.category]}
                      </p>
                      <h3 className="mt-1 text-sm font-semibold text-slate-900 leading-snug">
                        {offerTitle}
                      </h3>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                        isEligible ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isEligible ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isEligible ? t.filterStatusEligible : t.filterStatusRejected}
                    </span>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{desc}</p>

                  {/* Pricing & Terms */}
                  <div className="mt-3 grid grid-cols-3 gap-2 border-y border-slate-100 py-2.5 text-xs">
                    <div>
                      <div className="text-[11px] text-slate-400">{t.rowOriginalTotal}</div>
                      <div className="font-mono-num font-medium text-slate-700">
                        {formatPkr(item.originalTotal)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">{t.rowDiscount}</div>
                      <div className="font-mono-num font-semibold text-emerald-700">
                        −{formatPkr(item.discountAmount)} ({item.savingsPercent}%)
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">{t.rowPerPerson}</div>
                      <div className="font-mono-num font-bold text-slate-900">
                        {formatPkr(item.perPersonCost)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span>
                      {DISCOUNT_TYPE_LABELS[lang][offer.discountType]}
                      {offer.discountType === 'percent' || offer.discountType === 'group'
                        ? ` ${offer.discountValue}%`
                        : offer.discountType === 'fixed' || offer.discountType === 'free_item'
                        ? ` ${formatPkr(offer.discountValue)}`
                        : ''}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.offerMinSpend}: {formatPkr(offer.minSpend)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.offerMaxDisc}: {formatPkr(offer.maxDiscount)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {t.rowExpiry}: {offer.expiry}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {t.offerRedemptions}: {offer.redemptionsUsed}/{offer.redemptionLimit}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={offer.vegetarianOption ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                      {offer.vegetarianOption
                        ? lang === 'ur'
                          ? 'سبزی خور: ہاں'
                          : 'Veg: Yes'
                        : lang === 'ur'
                        ? 'سبزی خور: نہیں'
                        : 'Veg: No'}
                    </span>
                  </div>
                </div>

                {/* Rejection Reasons or Valid Days */}
                {!isEligible ? (
                  <div className="mt-3 rounded-lg border border-rose-100 bg-rose-50/70 px-3 py-2 text-xs text-rose-800 space-y-1">
                    {item.rejectionReasons.map((r, i) => (
                      <div key={i} className="leading-snug">
                        <span className="font-semibold">{REJECTION_LABELS[lang][r.code]}: </span>
                        <span>{lang === 'ur' ? r.detailUr : r.detailEn}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 text-[11px] text-slate-500">
                    <span className="font-medium text-slate-600">{t.offerValidDays}: </span>
                    {offer.validDays.join(', ')}
                    {' · '}
                    <span className="font-medium text-slate-600">{t.offerExclusions}: </span>
                    {lang === 'ur' ? offer.exclusionsUr : offer.exclusions}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
