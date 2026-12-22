import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  AUDIT_PILLARS,
  FULFILLMENT_LEVELS,
  computeSubPillarScore,
  computePillarScoreFromAnswers,
  roundOneDecimal,
} from '@/utils/auditScoring';

export default function WeightedPillarAccordion({
  answers = {},
  onChangeAnswer,
  disabled = false,
  targetPeserta = 0,
  realisasiPeserta = 0,
  defaultOpenKey = 'outputScore',
}) {
  const [openKey, setOpenKey] = useState(defaultOpenKey);

  return (
    <div className="space-y-2.5">
      {AUDIT_PILLARS.map((pillar) => {
        const isOpen = openKey === pillar.key;
        const pillarScore = computePillarScoreFromAnswers(pillar, answers);
        const pctWidth = Math.min(100, Math.max(0, (pillarScore / 20) * 100));

        return (
          <div
            key={pillar.key}
            className={`rounded-2xl border transition-colors overflow-hidden ${
              isOpen ? 'border-red-300 bg-white shadow-2xs' : 'border-slate-200/80 bg-slate-50/60 hover:bg-white'
            }`}
          >
            {/* Header Pilar (Klik untuk buka/tutup 4 pertanyaan berbobot) */}
            <button
              type="button"
              onClick={() => setOpenKey(isOpen ? '' : pillar.key)}
              className="w-full p-3 sm:p-3.5 text-left cursor-pointer space-y-2"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-extrabold text-red-700 bg-red-50 border border-red-200/80 px-1.5 py-0.5 rounded-md tabular-nums">
                      Pilar {pillar.no}
                    </span>
                    <h4 className="text-xs sm:text-[13px] font-extrabold text-slate-900 leading-snug">
                      {pillar.title}
                    </h4>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    {pillar.key === 'pesertaScore'
                      ? `Realisasi: ${realisasiPeserta || 0} dari ${targetPeserta || 0} peserta • ${pillar.subtitle}`
                      : pillar.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <span className="text-xs sm:text-sm font-black text-slate-900 tabular-nums block leading-none">
                      {pillarScore}%
                    </span>
                    <span className="text-[9px] font-semibold text-slate-400 tabular-nums">
                      dari 20%
                    </span>
                  </div>
                  <span className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-600">
                    {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </span>
                </div>
              </div>

              <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-600 rounded-full transition-all duration-300"
                  style={{ width: `${pctWidth}%` }}
                />
              </div>
            </button>

            {/* Daftar 2 Sub-Pilar (10% + 10% = 20%), masing-masing 2 pertanyaan (5% per soal) */}
            {isOpen && (
              <div className="px-3 pb-3.5 sm:px-3.5 sm:pb-4 pt-2.5 border-t border-slate-100 space-y-3 bg-slate-50/40">
                {pillar.subPillars.map((sub) => {
                  const subScore = computeSubPillarScore(sub, answers);
                  return (
                    <div key={sub.code} className="space-y-2">
                      <div className="flex items-center justify-between gap-2 px-0.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[10px] font-extrabold text-slate-700 bg-slate-200/80 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                            {sub.code}
                          </span>
                          <span className="text-[11px] font-bold text-slate-800 truncate">
                            {sub.title}
                          </span>
                        </div>
                        <span className="text-[10px] font-extrabold text-slate-600 tabular-nums shrink-0">
                          {subScore} / {sub.weight}%
                        </span>
                      </div>

                      <div className="space-y-2">
                        {sub.questions.map((q, idx) => {
                          const selectedRatio = answers[q.id] ?? 0;
                          const earned = roundOneDecimal(q.weight * selectedRatio);

                          return (
                            <div
                              key={q.id}
                              className="p-2.5 sm:p-3 rounded-xl bg-white border border-slate-200/80 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[11px] sm:text-xs font-semibold text-slate-800 leading-relaxed flex-1">
                                  <span className="text-slate-400 font-bold mr-1 tabular-nums">{idx + 1}.</span>
                                  {q.text}
                                </p>
                                <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
                                  {earned} / {q.weight}%
                                </span>
                              </div>

                              <div className="grid grid-cols-5 gap-1">
                                {FULFILLMENT_LEVELS.map((lvl) => {
                                  const isSelected = Math.abs(selectedRatio - lvl.ratio) < 0.01;
                                  return (
                                    <button
                                      key={lvl.label}
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => onChangeAnswer?.(q.id, lvl.ratio)}
                                      className={`min-h-[38px] px-1 py-1 rounded-lg border text-center transition cursor-pointer disabled:cursor-not-allowed flex flex-col items-center justify-center leading-tight ${
                                        isSelected
                                          ? 'bg-slate-950 text-white border-slate-950 shadow-2xs'
                                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white hover:border-slate-300'
                                      }`}
                                    >
                                      <span className="text-[10px] sm:text-[11px] font-extrabold tabular-nums">
                                        {lvl.label}
                                      </span>
                                      <span className={`text-[8.5px] sm:text-[9px] font-medium truncate max-w-full ${
                                        isSelected ? 'text-slate-300' : 'text-slate-400'
                                      }`}>
                                        {lvl.desc}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
