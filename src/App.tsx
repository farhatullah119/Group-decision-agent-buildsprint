/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Globe,
  Leaf,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { formatPkr, replan_group_decision, runAgentPipeline } from './agent/tools';
import { AgentActivityPanel } from './components/AgentActivityPanel';
import { BeforeAfterView } from './components/BeforeAfterView';
import { ClaimDialog } from './components/ClaimDialog';
import { MembersPanel } from './components/MembersPanel';
import { OffersExplorer } from './components/OffersExplorer';
import { PlanComparisonTable } from './components/PlanComparisonTable';
import { RichText } from './components/RichText';
import { SavingsChart } from './components/SavingsChart';
import {
  DEMO_REFERENCE_DATE,
  DEMO_TARGET_DAY,
  INITIAL_MEMBERS,
  MOCK_OFFERS,
} from './data/mockData';
import { AREA_LABELS, TEXT } from './i18n/translations';
import {
  AgentStep,
  DecisionSnapshot,
  GeminiAgentResponse,
  GroupMember,
  Language,
  ReplanComparison,
} from './types';

type NavTab = 'dashboard' | 'offers' | 'rejected' | 'members' | 'agent';

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [members, setMembers] = useState<GroupMember[]>(INITIAL_MEMBERS);
  const [expiredOfferIds, setExpiredOfferIds] = useState<string[]>([]);
  const [agentSteps, setAgentSteps] = useState<AgentStep[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [replanComparison, setReplanComparison] = useState<ReplanComparison | null>(null);
  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [claimApprovedForId, setClaimApprovedForId] = useState<string | null>(null);
  const [scenarioRanOnce, setScenarioRanOnce] = useState(false);
  const [geminiNarrative, setGeminiNarrative] = useState<string | null>(null);
  const [geminiModel, setGeminiModel] = useState<string | null>(null);
  const [usedLocalFallback, setUsedLocalFallback] = useState(false);
  const [customGoal, setCustomGoal] = useState('');

  const timersRef = useRef<number[]>([]);
  const t = TEXT[lang];

  // Clear pending step animations on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Keep document direction & lang synced for accessibility and RTL rendering
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  // Always compute live snapshot strictly in TypeScript code from current members & expired IDs
  const livePipeline = useMemo(() => {
    return runAgentPipeline({
      label: 'Current Plan',
      members,
      offers: MOCK_OFFERS,
      expiredOfferIds,
      targetDay: DEMO_TARGET_DAY,
      referenceDate: DEMO_REFERENCE_DATE,
    });
  }, [members, expiredOfferIds]);

  const snapshot: DecisionSnapshot = livePipeline.snapshot;
  const recommended = snapshot.recommended;
  const isCurrentClaimApproved = !!recommended && claimApprovedForId === recommended.offer.id;

  // Populate initial agent trace cleanly on first load (no popup, zero-latency content)
  useEffect(() => {
    setAgentSteps(livePipeline.steps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  /** Animate real tool steps sequentially into Agent Activity Panel */
  const streamSteps = (stepsToShow: AgentStep[], onDone?: () => void) => {
    clearScheduledTimers();
    setIsRunning(true);
    setAgentSteps([]);

    stepsToShow.forEach((step, idx) => {
      const delay = idx * 240;
      const timerId = window.setTimeout(() => {
        setAgentSteps((prev) => [...prev, step]);
        if (idx === stepsToShow.length - 1) {
          setIsRunning(false);
          onDone?.();
        }
      }, delay);
      timersRef.current.push(timerId);
    });
  };

  /** Call server-side Gemini endpoint, returning null silently on failure so caller can run local deterministic fallback */
  const invokeGeminiEndpoint = async (
    endpoint: '/api/agent/run' | '/api/agent/replan',
    payload: {
      members: GroupMember[];
      expiredOfferIds: string[];
      language: Language;
      goal?: string;
    }
  ): Promise<GeminiAgentResponse | null> => {
    clearScheduledTimers();
    setIsRunning(true);
    setUsedLocalFallback(false);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          targetDay: DEMO_TARGET_DAY,
          referenceDate: DEMO_REFERENCE_DATE,
        }),
      });
      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      const typed = data as GeminiAgentResponse;
      setGeminiNarrative(typed.narrative);
      setGeminiModel(typed.model);
      streamSteps(typed.steps);
      return typed;
    } catch {
      return null;
    }
  };

  /** Button 1: RUN BUILDSPRINT JUDGE SCENARIO (Gemini first, seamless local deterministic fallback) */
  const handleRunJudgeScenario = async (goalOverride?: string) => {
    setActiveTab('dashboard');
    setClaimApprovedForId(null);
    setReplanComparison(null);
    setMembers(INITIAL_MEMBERS);
    setExpiredOfferIds([]);
    setScenarioRanOnce(true);
    setGeminiNarrative(null);

    const response = await invokeGeminiEndpoint('/api/agent/run', {
      members: INITIAL_MEMBERS,
      expiredOfferIds: [],
      language: lang,
      goal: goalOverride?.trim() || undefined,
    });

    if (!response) {
      const localRun = runAgentPipeline({
        label: 'BuildSprint Judge Scenario (5 Members)',
        members: INITIAL_MEMBERS,
        offers: MOCK_OFFERS,
        expiredOfferIds: [],
        targetDay: DEMO_TARGET_DAY,
        referenceDate: DEMO_REFERENCE_DATE,
      });
      setUsedLocalFallback(true);
      setGeminiModel(null);
      streamSteps(localRun.steps);
    }
  };

  /** Run custom group instruction against current live members (Gemini first, seamless local deterministic fallback) */
  const handleRunCustomGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customGoal.trim();
    if (!trimmed || isRunning) return;
    setActiveTab('dashboard');
    setScenarioRanOnce(true);
    setGeminiNarrative(null);

    const response = await invokeGeminiEndpoint('/api/agent/run', {
      members,
      expiredOfferIds,
      language: lang,
      goal: trimmed,
    });

    if (!response) {
      const localRun = runAgentPipeline({
        label: trimmed,
        members,
        offers: MOCK_OFFERS,
        expiredOfferIds,
        targetDay: DEMO_TARGET_DAY,
        referenceDate: DEMO_REFERENCE_DATE,
      });
      setUsedLocalFallback(true);
      setGeminiModel(null);
      streamSteps(localRun.steps);
    }
  };

  /** Button 2: CHANGE: Main offer expired + Usman joined with Rs1000 */
  const handleRunChangeScenario = async () => {
    setActiveTab('dashboard');
    setClaimApprovedForId(null);
    setScenarioRanOnce(true);
    setGeminiNarrative(null);

    const response = await invokeGeminiEndpoint('/api/agent/replan', {
      members: INITIAL_MEMBERS,
      expiredOfferIds: [],
      language: lang,
    });

    if (response) {
      if (response.updatedMembers) setMembers(response.updatedMembers);
      if (response.updatedExpiredIds) setExpiredOfferIds(response.updatedExpiredIds);
      if (response.comparison) setReplanComparison(response.comparison);
    } else {
      const baseSnapshot = runAgentPipeline({
        label: 'Before Change (5 Members)',
        members: INITIAL_MEMBERS,
        offers: MOCK_OFFERS,
        expiredOfferIds: [],
        targetDay: DEMO_TARGET_DAY,
        referenceDate: DEMO_REFERENCE_DATE,
      }).snapshot;
      const { comparison, updatedMembers, updatedExpiredIds, steps } = replan_group_decision(
        baseSnapshot,
        MOCK_OFFERS
      );
      setMembers(updatedMembers);
      setExpiredOfferIds(updatedExpiredIds);
      setReplanComparison(comparison);
      setUsedLocalFallback(true);
      setGeminiModel(null);
      streamSteps(steps);
    }
  };

  const handleResetDemo = () => {
    clearScheduledTimers();
    setIsRunning(false);
    setMembers(INITIAL_MEMBERS);
    setExpiredOfferIds([]);
    setReplanComparison(null);
    setClaimApprovedForId(null);
    setScenarioRanOnce(false);
    setGeminiNarrative(null);
    setGeminiModel(null);
    setUsedLocalFallback(false);
    setCustomGoal('');
    const resetRun = runAgentPipeline({
      label: 'Initial Plan',
      members: INITIAL_MEMBERS,
      offers: MOCK_OFFERS,
      expiredOfferIds: [],
      targetDay: DEMO_TARGET_DAY,
      referenceDate: DEMO_REFERENCE_DATE,
    });
    setAgentSteps(resetRun.steps);
  };

  const handleAddMember = (newMember: Omit<GroupMember, 'id'>) => {
    const id = `mem-${Date.now()}`;
    const updated = [...members, { ...newMember, id }];
    setMembers(updated);
    setClaimApprovedForId(null);
    setReplanComparison(null);
    const run = runAgentPipeline({
      label: 'Updated Group',
      members: updated,
      offers: MOCK_OFFERS,
      expiredOfferIds,
      targetDay: DEMO_TARGET_DAY,
      referenceDate: DEMO_REFERENCE_DATE,
    });
    setAgentSteps(run.steps);
  };

  const handleUpdateMember = (updatedMember: GroupMember) => {
    const updated = members.map((m) => (m.id === updatedMember.id ? updatedMember : m));
    setMembers(updated);
    setClaimApprovedForId(null);
    setReplanComparison(null);
    const run = runAgentPipeline({
      label: 'Updated Group',
      members: updated,
      offers: MOCK_OFFERS,
      expiredOfferIds,
      targetDay: DEMO_TARGET_DAY,
      referenceDate: DEMO_REFERENCE_DATE,
    });
    setAgentSteps(run.steps);
  };

  const handleRemoveMember = (id: string) => {
    const updated = members.filter((m) => m.id !== id);
    setMembers(updated);
    setClaimApprovedForId(null);
    setReplanComparison(null);
    const run = runAgentPipeline({
      label: 'Updated Group',
      members: updated,
      offers: MOCK_OFFERS,
      expiredOfferIds,
      targetDay: DEMO_TARGET_DAY,
      referenceDate: DEMO_REFERENCE_DATE,
    });
    setAgentSteps(run.steps);
  };

  const navItems: { id: NavTab; label: string; count?: number }[] = [
    { id: 'dashboard', label: t.navDashboard },
    { id: 'offers', label: t.navOffers, count: MOCK_OFFERS.length },
    { id: 'rejected', label: t.navRejected, count: snapshot.rejectedOffers.length },
    { id: 'members', label: t.navMembers, count: members.length },
    { id: 'agent', label: t.navAgent, count: agentSteps.length },
  ];

  return (
    <div
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-white text-slate-900 flex flex-col"
    >
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6 lg:gap-8 lg:px-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded"
          >
            {t.brandTitle}
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 ${
                    isActive
                      ? 'text-slate-900 font-semibold underline decoration-emerald-600 decoration-2 underline-offset-8'
                      : ''
                  }`}
                >
                  {item.label}
                  {typeof item.count === 'number' && (
                    <span className="ms-1.5 font-mono-num text-[11px] font-normal text-slate-400">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              disabled={!recommended}
              onClick={() => setClaimDialogOpen(true)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap shrink-0"
            >
              {isCurrentClaimApproved ? t.claimedLabel : t.claimAction}
            </button>
          </div>
        </div>

        {/* Mobile Nav Row */}
        <div className="subtle-scroll flex md:hidden items-center gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2 text-xs font-medium text-slate-600">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-slate-900 font-semibold underline decoration-emerald-600 decoration-2 underline-offset-4'
                    : ''
                }`}
              >
                {item.label}
                {typeof item.count === 'number' && (
                  <span className="ms-1 font-mono-num text-[10px] text-slate-400">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Workspace Toolbar: Mock Data Label + Event Context + Language Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {t.mockBannerShort}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t.eventLine}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t.resetBtn}
            </button>
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
              aria-label="Toggle language between English and Urdu"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              {t.langToggle}
            </button>
          </div>
        </div>

        {/* DASHBOARD VIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Hero Action Block */}
            <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8">
              <div className="max-w-3xl">
                <p className="text-xs font-medium text-slate-500">{t.heroKicker}</p>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
                  {t.heroTitle}
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                  {t.heroSubtitle}
                </p>

                {/* Two Prominent Scenario Controls */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={() => handleRunJudgeScenario()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{isRunning ? t.runningScenario : t.runJudgeBtn}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isRunning}
                    onClick={handleRunChangeScenario}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs sm:text-sm font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <RefreshCw className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <span>{t.changeScenarioBtn}</span>
                  </button>
                </div>

                {/* Custom Group Goal Form invoking real Gemini tool calling */}
                <form
                  onSubmit={handleRunCustomGoal}
                  className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={customGoal}
                    onChange={(e) => setCustomGoal(e.target.value)}
                    placeholder={
                      lang === 'ur'
                        ? 'جیمینائی ایجنٹ کو اپنی ہدایت دیں (مثلاً: ڈنر اور باؤلنگ کا بہترین منصوبہ بتائیں)...'
                        : 'Optional agent goal (e.g., Find best dinner + bowling activity under everyone’s budget)...'
                    }
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isRunning || !customGoal.trim()}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {lang === 'ur' ? 'ایجنٹ چلائیں' : 'Ask Agent'}
                  </button>
                </form>

                {usedLocalFallback && (
                  <p className="mt-3 text-xs text-slate-500">
                    {lang === 'ur'
                      ? 'مقامی ڈیٹرمینسٹک انجن استعمال ہوا'
                      : 'Local deterministic engine used'}
                  </p>
                )}

                {replanComparison && (
                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.replanCompleteNote}
                  </p>
                )}
              </div>

              {/* Active Hard Constraints Strip */}
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                  <Leaf className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  {snapshot.profile.vegetarianRequired
                    ? t.vegRuleBadge(snapshot.profile.vegetarianMembers.join(', '))
                    : lang === 'ur'
                    ? 'کوئی سبزی خور پابندی نہیں'
                    : 'No vegetarian restriction'}
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Wallet className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  {t.budgetRuleBadge(
                    formatPkr(snapshot.profile.minIndividualBudget),
                    snapshot.profile.minBudgetMemberName
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {t.dayRuleBadge}
                </span>
              </div>
            </section>

            {/* Full-Width 4-Column KPI Strip */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">{t.kpiGroupBudget}</p>
                <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
                  {formatPkr(snapshot.profile.totalBudget)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t.kpiMembersSub(
                    snapshot.profile.memberCount,
                    formatPkr(snapshot.profile.minIndividualBudget)
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">{t.kpiOffersCount}</p>
                <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
                  {MOCK_OFFERS.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t.kpiOffersSub(snapshot.eligibleOffers.length, snapshot.rejectedOffers.length)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">{t.kpiEstSavings}</p>
                <p className="mt-2 font-mono-num text-2xl font-bold text-emerald-700">
                  {recommended ? formatPkr(recommended.discountAmount) : 'Rs 0'}
                </p>
                <p className="mt-1 text-xs text-emerald-700 font-medium">
                  {recommended
                    ? t.kpiSavingsSub(
                        recommended.savingsPercent,
                        formatPkr(recommended.perPersonCost)
                      )
                    : '—'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">{t.kpiRecommendation}</p>
                <p className="mt-2 truncate text-lg font-bold text-slate-900">
                  {recommended
                    ? lang === 'ur'
                      ? recommended.offer.merchantNameUr
                      : recommended.offer.merchantName
                    : t.kpiRecEmpty}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {recommended
                    ? t.kpiRecSub(AREA_LABELS[lang][recommended.offer.area])
                    : t.kpiRecNoMatch}
                </p>
              </div>
            </section>

            {/* Live Google Gemini Orchestrator Summary */}
            {geminiNarrative && (
              <section className="rounded-xl border border-slate-300 bg-white p-5 animate-reveal">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <h2 className="text-sm font-bold text-slate-900">
                    {lang === 'ur'
                      ? 'گوگل جیمینائی ایجنٹ کا خلاصہ'
                      : 'Google Gemini Agent Synthesis'}
                  </h2>
                  <span className="font-mono-num text-[11px] text-emerald-700 font-medium">
                    {geminiModel || 'gemini-helium'} ·{' '}
                    {lang === 'ur' ? 'ٹول تصدیق شدہ' : 'Tool-verified response'}
                  </span>
                </div>
                <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  <RichText text={geminiNarrative} />
                </div>
              </section>
            )}

            {/* BEFORE vs AFTER Comparison Panel (when CHANGE scenario triggered) */}
            {replanComparison && <BeforeAfterView comparison={replanComparison} lang={lang} />}

            {/* Human-in-the-loop Approval Callout */}
            {recommended && (scenarioRanOnce || !isCurrentClaimApproved) && (
              <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-4">
                <div className="flex items-start gap-3 min-w-0">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {isCurrentClaimApproved ? t.claimedLabel : t.approveBannerTitle}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-700">
                      {t.approveBannerText(
                        lang === 'ur'
                          ? recommended.offer.merchantNameUr
                          : recommended.offer.merchantName,
                        formatPkr(recommended.perPersonCost)
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setClaimDialogOpen(true)}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                >
                  {isCurrentClaimApproved ? t.claimedLabel : t.claimAction}
                </button>
              </section>
            )}

            {/* Main 2-Column Workspace: Left Comparison + Explanation + Chart, Right Live Agent Activity */}
            <div className="grid gap-6 xl:grid-cols-12 items-start">
              <div className="space-y-6 xl:col-span-7 min-w-0">
                <PlanComparisonTable
                  recommended={snapshot.recommended}
                  runnerUp={snapshot.runnerUp}
                  lang={lang}
                  onApproveClaim={() => setClaimDialogOpen(true)}
                  claimApproved={isCurrentClaimApproved}
                />

                {/* Decision Explanation Section */}
                <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    {t.explanationTitle}
                  </h2>
                  <p className="text-sm font-semibold text-emerald-800">
                    <RichText
                      text={
                        lang === 'ur'
                          ? snapshot.explanation.headlineUr
                          : snapshot.explanation.headlineEn
                      }
                    />
                  </p>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 list-disc ps-5">
                    {(lang === 'ur'
                      ? snapshot.explanation.whyRecommendedUr
                      : snapshot.explanation.whyRecommendedEn
                    ).map((line, i) => (
                      <li key={i}>
                        <RichText text={line} />
                      </li>
                    ))}
                  </ul>

                  <div className="border-t border-slate-100 pt-3">
                    <h3 className="text-xs font-semibold text-slate-800">
                      {t.explanationRunnerUp}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      <RichText
                        text={
                          lang === 'ur'
                            ? snapshot.explanation.whyRunnerUpSecondUr
                            : snapshot.explanation.whyRunnerUpSecondEn
                        }
                      />
                    </p>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-slate-800">
                        {t.explanationRejections}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('rejected')}
                        className="text-xs font-medium text-emerald-700 hover:underline whitespace-nowrap shrink-0"
                      >
                        {t.navRejected} ({snapshot.rejectedOffers.length})
                      </button>
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-600 list-disc ps-5">
                      {(lang === 'ur'
                        ? snapshot.explanation.keyRejectionsUr
                        : snapshot.explanation.keyRejectionsEn
                      ).map((line, i) => (
                        <li key={i}>
                          <RichText text={line} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>

                <SavingsChart eligibleOffers={snapshot.eligibleOffers} lang={lang} />
              </div>

              {/* Sticky-safe Right Column: Real Tool-Using Agent Activity Panel */}
              <div className="xl:col-span-5 min-w-0">
                <AgentActivityPanel
                  steps={agentSteps}
                  lang={lang}
                  isRunning={isRunning}
                  compact
                />
              </div>
            </div>
          </div>
        )}

        {/* OFFERS DIRECTORY VIEW */}
        {activeTab === 'offers' && (
          <OffersExplorer evaluatedOffers={snapshot.evaluatedOffers} lang={lang} />
        )}

        {/* REJECTED OFFERS AUDIT VIEW */}
        {activeTab === 'rejected' && (
          <OffersExplorer
            evaluatedOffers={snapshot.evaluatedOffers}
            lang={lang}
            rejectedOnlyMode
          />
        )}

        {/* GROUP MEMBERS MANAGER VIEW */}
        {activeTab === 'members' && (
          <div className="space-y-6">
            <MembersPanel
              members={members}
              lang={lang}
              onAddMember={handleAddMember}
              onUpdateMember={handleUpdateMember}
              onRemoveMember={handleRemoveMember}
            />
            <PlanComparisonTable
              recommended={snapshot.recommended}
              runnerUp={snapshot.runnerUp}
              lang={lang}
              onApproveClaim={() => setClaimDialogOpen(true)}
              claimApproved={isCurrentClaimApproved}
            />
          </div>
        )}

        {/* FULL AGENT LOG VIEW */}
        {activeTab === 'agent' && (
          <AgentActivityPanel steps={agentSteps} lang={lang} isRunning={isRunning} />
        )}
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-slate-50/60 py-5">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          {t.footerDisclaimer}
        </div>
      </footer>

      <ClaimDialog
        open={claimDialogOpen}
        plan={recommended}
        groupSize={snapshot.profile.memberCount}
        vegMembers={snapshot.profile.vegetarianMembers}
        lang={lang}
        alreadyApproved={isCurrentClaimApproved}
        onConfirm={() => {
          if (recommended) {
            setClaimApprovedForId(recommended.offer.id);
          }
        }}
        onClose={() => setClaimDialogOpen(false)}
      />
    </div>
  );
}
