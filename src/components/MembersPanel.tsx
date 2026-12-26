import React, { useState } from 'react';
import { Leaf, Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatPkr } from '../agent/tools';
import { AREAS, CATEGORIES } from '../data/mockData';
import { AREA_LABELS, CATEGORY_LABELS, TEXT } from '../i18n/translations';
import { Area, FoodCategory, GroupMember, Language } from '../types';

interface MembersPanelProps {
  members: GroupMember[];
  lang: Language;
  onAddMember: (member: Omit<GroupMember, 'id'>) => void;
  onUpdateMember: (member: GroupMember) => void;
  onRemoveMember: (id: string) => void;
}

export const MembersPanel: React.FC<MembersPanelProps> = ({
  members,
  lang,
  onAddMember,
  onUpdateMember,
  onRemoveMember,
}) => {
  const t = TEXT[lang];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [name, setName] = useState('');
  const [budget, setBudget] = useState('1500');
  const [preferredCategory, setPreferredCategory] = useState<FoodCategory>('Fast food');
  const [preferredArea, setPreferredArea] = useState<Area>('Hayatabad');
  const [vegetarianOnly, setVegetarianOnly] = useState(false);

  const startAdd = () => {
    setEditingId(null);
    setName('');
    setBudget('1500');
    setPreferredCategory('Fast food');
    setPreferredArea('Hayatabad');
    setVegetarianOnly(false);
    setIsAdding(true);
  };

  const startEdit = (m: GroupMember) => {
    setIsAdding(false);
    setEditingId(m.id);
    setName(m.name);
    setBudget(String(m.budget));
    setPreferredCategory(m.preferredCategory);
    setPreferredArea(m.preferredArea);
    setVegetarianOnly(m.vegetarianOnly);
  };

  const cancelForm = () => {
    setIsAdding(false);
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const parsedBudget = Math.max(200, Math.round(Number(budget) || 0));
    if (!cleanName || parsedBudget <= 0) return;

    if (editingId) {
      const existing = members.find((m) => m.id === editingId);
      if (existing) {
        onUpdateMember({
          ...existing,
          name: cleanName,
          nameUr: existing.name === cleanName ? existing.nameUr : cleanName,
          budget: parsedBudget,
          preferredCategory,
          preferredArea,
          vegetarianOnly,
        });
      }
    } else {
      onAddMember({
        name: cleanName,
        nameUr: cleanName,
        budget: parsedBudget,
        preferredCategory,
        preferredArea,
        vegetarianOnly,
        isNew: true,
      });
    }
    cancelForm();
  };

  const totalBudget = members.reduce((s, m) => s + m.budget, 0);
  const minBudget = members.length > 0 ? Math.min(...members.map((m) => m.budget)) : 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t.membersTitle}</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {t.membersSubtitle} ·{' '}
            <span className="font-mono-num font-medium text-slate-700">
              {formatPkr(totalBudget)} ({members.length}) · {lang === 'ur' ? 'کم ترین: ' : 'min: '}
              {formatPkr(minBudget)}
            </span>
          </p>
        </div>
        {!isAdding && !editingId && (
          <button
            type="button"
            onClick={startAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {t.addMemberBtn}
          </button>
        )}
      </div>

      {/* Add / Edit Form */}
      {(isAdding || editingId) && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-300 bg-slate-50 p-4 space-y-4 animate-reveal"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {editingId ? t.editMemberBtn : t.addMemberBtn}
            </h3>
            <button
              type="button"
              onClick={cancelForm}
              className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              aria-label={t.cancelBtn}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-slate-600">{t.memberNameLabel}</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ayesha"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-slate-600">{t.memberBudgetLabel}</span>
              <input
                type="number"
                required
                min={200}
                max={20000}
                step={50}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-num text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-slate-600">{t.memberCategoryLabel}</span>
              <select
                value={preferredCategory}
                onChange={(e) => setPreferredCategory(e.target.value as FoodCategory)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[lang][c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-slate-600">{t.memberAreaLabel}</span>
              <select
                value={preferredArea}
                onChange={(e) => setPreferredArea(e.target.value as Area)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {AREA_LABELS[lang][a]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={vegetarianOnly}
                onChange={(e) => setVegetarianOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <Leaf className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>{t.memberVegLabel}</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cancelForm}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {t.saveMemberBtn}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Member Cards Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <div
            key={m.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      {lang === 'ur' ? m.nameUr : m.name}
                    </h3>
                    {m.isNew && (
                      <span className="text-[11px] font-semibold text-sky-700">
                        · {t.newMemberTag}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {CATEGORY_LABELS[lang][m.preferredCategory]} · {AREA_LABELS[lang][m.preferredArea]}
                  </p>
                </div>
                <span className="font-mono-num text-sm font-bold text-slate-900">
                  {formatPkr(m.budget)}
                </span>
              </div>

              {m.vegetarianOnly && (
                <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.vegRequired}
                </p>
              )}
            </div>

            <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
              <button
                type="button"
                onClick={() => startEdit(m)}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                {t.editMemberBtn}
              </button>
              {members.length > 2 && (
                <button
                  type="button"
                  onClick={() => onRemoveMember(m.id)}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-800"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  {t.removeMemberBtn}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
