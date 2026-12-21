import React from 'react';
import { Clock, Users, Coins, FileCheck, UserCheck } from 'lucide-react';
import {
  PILLAR_MIN_SCORE,
  PILLAR_MAX_SCORE,
  getScoreCategory,
} from '@/utils/auditScoring';

const PILLAR_ICONS = {
  rundown: Clock,
  peserta: Users,
  anggaran: Coins,
  sla: FileCheck,
  output: UserCheck,
};

const QUICK_SCORES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function PillarScoreControl({
  pillarKey,
  title,
  subtitle,
  score,
  onChange,
  disabled = false,
}) {
  const Icon = PILLAR_ICONS[pillarKey] || Clock;
  const category = getScoreCategory(score);

  return (
    <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-colors space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 border border-red-200/60 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-slate-900 truncate">{title}</h4>
            <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${category.badgeCls}`}>
            {category.label}
          </span>
          <span className="text-xs font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded-lg tabular-nums">
            {score} / {PILLAR_MAX_SCORE}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <input
          type="range"
          min={PILLAR_MIN_SCORE}
          max={PILLAR_MAX_SCORE}
          step="1"
          value={score}
          onChange={(e) => onChange(Number(e.target.value))}
          disabled={disabled}
          aria-label={`Nilai ${title}`}
          className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-red-600 disabled:opacity-50"
        />

        {!disabled && (
          <div className="grid grid-cols-11 gap-1 pt-0.5">
            {QUICK_SCORES.map((val) => {
              const isSelected = score === val;
              const valCategory = getScoreCategory(val);
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChange(val)}
                  aria-label={`Pilih nilai ${val} untuk ${title} (${valCategory.label})`}
                  className={`min-h-[32px] sm:min-h-[28px] text-[11px] font-bold rounded-lg border transition cursor-pointer tabular-nums active:scale-95 ${
                    isSelected
                      ? `${valCategory.solidBadgeCls} shadow-2xs`
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200/80'
                  }`}
                >
                  {val}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between text-[10px] font-medium text-slate-400">
          <span>0 - 3: Kurang</span>
          <span>4 - 7: Cukup</span>
          <span>8 - 10: Baik</span>
        </div>
      </div>
    </div>
  );
}
