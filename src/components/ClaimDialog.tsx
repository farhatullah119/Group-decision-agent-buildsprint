import React from 'react';
import { AlertCircle, CheckCircle2, Leaf, X } from 'lucide-react';
import { formatPkr } from '../agent/tools';
import { AREA_LABELS, TEXT } from '../i18n/translations';
import { EvaluatedOffer, Language } from '../types';

interface ClaimDialogProps {
  open: boolean;
  plan: EvaluatedOffer | null;
  groupSize: number;
  vegMembers: string[];
  lang: Language;
  alreadyApproved: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ClaimDialog: React.FC<ClaimDialogProps> = ({
  open,
  plan,
  groupSize,
  vegMembers,
  lang,
  alreadyApproved,
  onConfirm,
  onClose,
}) => {
  const t = TEXT[lang];

  if (!open || !plan) return null;

  const merchant = lang === 'ur' ? plan.offer.merchantNameUr : plan.offer.merchantName;
  const offerName = lang === 'ur' ? plan.offer.nameUr : plan.offer.name;
  const isDone = alreadyApproved;
  const mockCode = `SIM-BS26-${plan.offer.id.toUpperCase()}`;

  const handleConfirm = () => {
    onConfirm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-reveal">
        <div className="flex items-start justify-between gap-3">
          <h2 id="claim-dialog-title" className="text-base font-bold text-slate-900">
            {isDone ? t.claimDialogSuccessTitle : t.claimDialogTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label={t.cancelBtn}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Simulated-only notice */}
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="leading-relaxed">{t.claimDialogNotice}</p>
        </div>

        {isDone ? (
          <div className="mt-5 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
            <p className="text-sm text-slate-700 leading-relaxed">
              {t.claimDialogSuccessBody(merchant, mockCode)}
            </p>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono-num text-sm font-bold text-slate-900">
              {mockCode}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {t.claimDialogClose}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-xs text-slate-600">{t.claimDialogApprovalPrompt}</p>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t.rowMerchant}</span>
                <span className="font-semibold text-slate-900">{merchant}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t.rowOffer}</span>
                <span className="font-medium text-slate-800 text-end">{offerName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t.rowAreaCategory}</span>
                <span className="text-slate-700">{AREA_LABELS[lang][plan.offer.area]}</span>
              </div>
              <div className="flex justify-between gap-2 border-t border-slate-200 pt-2">
                <span className="text-slate-500">{t.rowOriginalTotal}</span>
                <span className="font-mono-num text-slate-600">
                  {formatPkr(plan.originalTotal)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t.rowDiscount}</span>
                <span className="font-mono-num font-semibold text-emerald-700">
                  −{formatPkr(plan.discountAmount)} ({plan.savingsPercent}%)
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{t.rowFinalTotal}</span>
                <span className="font-mono-num font-bold text-slate-900">
                  {formatPkr(plan.finalTotal)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">
                  {t.rowPerPerson} ({groupSize})
                </span>
                <span className="font-mono-num font-bold text-slate-900">
                  {formatPkr(plan.perPersonCost)}
                </span>
              </div>
              {vegMembers.length > 0 && (
                <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2 text-emerald-700">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.rowVegOption}
                  </span>
                  <span className="font-medium">
                    {t.yes} ({vegMembers.join(', ')})
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {t.claimDialogConfirmBtn}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
