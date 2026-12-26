import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Terminal,
  XCircle,
} from 'lucide-react';
import { TEXT } from '../i18n/translations';
import { AgentStep, Language } from '../types';
import { RichText } from './RichText';

function summarizeRecord(rec: Record<string, unknown>, maxLen = 90): string {
  const entries = Object.entries(rec).slice(0, 3);
  if (entries.length === 0) return '—';
  const text = entries
    .map(([k, v]) => {
      if (Array.isArray(v)) return `${k}: [${v.length}]`;
      if (v && typeof v === 'object') return `${k}: {...}`;
      return `${k}: ${String(v)}`;
    })
    .join(', ');
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

interface AgentActivityPanelProps {
  steps: AgentStep[];
  lang: Language;
  isRunning?: boolean;
  compact?: boolean;
}

export const AgentActivityPanel: React.FC<AgentActivityPanelProps> = ({
  steps,
  lang,
  isRunning = false,
  compact = false,
}) => {
  const t = TEXT[lang];
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderStatus = (status: AgentStep['status']) => {
    if (status === 'running') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 whitespace-nowrap shrink-0">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {t.agentStatusRun}
        </span>
      );
    }
    if (status === 'warning') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          {t.agentStatusWarn}
        </span>
      );
    }
    if (status === 'failed') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 whitespace-nowrap shrink-0">
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {t.agentStatusFail}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        {t.agentStatusDone}
      </span>
    );
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900">{t.agentPanelTitle}</h2>
          <p className="mt-0.5 text-xs text-slate-500">{t.agentPanelSubtitle}</p>
        </div>
        <span className="font-mono-num text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
          {t.agentStepsCount(steps.length)}
        </span>
      </div>

      {steps.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <Terminal className="mx-auto mb-2.5 h-6 w-6 text-slate-300" aria-hidden="true" />
          <p className="text-sm text-slate-500">{t.agentEmpty}</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {steps.map((step) => {
            const isOpen = !!expandedIds[step.id] || (!compact && step.stepNumber <= 2 && steps.length <= 7);
            const title = lang === 'ur' ? step.titleUr : step.titleEn;
            const summary = lang === 'ur' ? step.summaryUr : step.summaryEn;

            return (
              <div key={step.id} className="animate-reveal">
                <button
                  type="button"
                  onClick={() => toggleExpand(step.id)}
                  className="flex w-full items-start justify-between gap-3 px-5 py-3.5 text-start transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900"
                  aria-expanded={isOpen}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-mono-num text-xs font-medium text-slate-400">
                        {String(step.stepNumber).padStart(2, '0')}
                      </span>
                      <code
                        dir="ltr"
                        className="font-mono-num text-xs font-semibold text-slate-900"
                      >
                        {step.tool}
                      </code>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-xs font-medium text-slate-600">{title}</span>
                      {step.source === 'gemini_tool_call' && (
                        <span className="text-[11px] font-medium text-emerald-700">
                          · {lang === 'ur' ? 'جیمینائی ٹول کال' : 'Gemini tool call'}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      <RichText text={summary} />
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                      <span dir="ltr" className="font-mono-num truncate max-w-full">
                        <span className="font-semibold text-slate-600">{t.agentInput}:</span>{' '}
                        {summarizeRecord(step.input)}
                      </span>
                      <span dir="ltr" className="font-mono-num truncate max-w-full">
                        <span className="font-semibold text-slate-600">{t.agentOutput}:</span>{' '}
                        {summarizeRecord(step.output)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 pt-0.5">
                    {renderStatus(step.status)}
                    <span className="text-slate-400">
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="grid gap-3 bg-slate-50 px-5 py-3.5 sm:grid-cols-2 border-t border-slate-100">
                    <div className="min-w-0">
                      <div className="mb-1.5 text-[11px] font-semibold text-slate-500">
                        {t.agentInput}
                      </div>
                      <pre
                        dir="ltr"
                        className="subtle-scroll max-h-44 overflow-auto rounded-lg border border-slate-200 bg-white p-2.5 font-mono-num text-[11px] leading-relaxed text-slate-700"
                      >
                        {JSON.stringify(step.input, null, 2)}
                      </pre>
                    </div>
                    <div className="min-w-0">
                      <div className="mb-1.5 text-[11px] font-semibold text-slate-500">
                        {t.agentOutput}
                      </div>
                      <pre
                        dir="ltr"
                        className="subtle-scroll max-h-44 overflow-auto rounded-lg border border-slate-200 bg-white p-2.5 font-mono-num text-[11px] leading-relaxed text-slate-800"
                      >
                        {JSON.stringify(step.output, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {isRunning && (
            <div className="flex items-center gap-2 px-5 py-3 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>{t.runningScenario}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
