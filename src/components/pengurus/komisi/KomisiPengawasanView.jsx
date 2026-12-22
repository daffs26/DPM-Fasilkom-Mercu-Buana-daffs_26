import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import {
  ClipboardCheck,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Award,
  Search,
  ArrowRight,
  AlertCircle,
  BarChart3,
  Building2,
} from 'lucide-react';
import { canAuditProker } from '@/utils/permissions';
import { getAuditPercent, getScoreCategory } from '@/utils/auditScoring';
import { formatDateIndo } from '@/utils/formatters';
import AuditView from '../audit/AuditView';
import FormPengawasanView from '../audit/FormPengawasanView';
import DropdownSelect from '@/components/ui/dropdown-select';

const QUEUE_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'uninspected', label: 'Belum Diawasi' },
  { id: 'unscored', label: 'Belum Diskor' },
  { id: 'done', label: 'Selesai Lengkap' },
];

export default function KomisiPengawasanView({
  onAuditLPJ,
  onOpenAddProker,
  onPrintDoc,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { ormawas, prokers, currentUser } = useStore(
    useShallow((state) => ({
      ormawas: state.ormawas,
      prokers: state.prokers,
      currentUser: state.currentUser,
    }))
  );

  const canEdit = canAuditProker(currentUser?.role);
  const rawTab = searchParams.get('tab') || 'progress';
  const selectedProkerIdParam = searchParams.get('prokerId') || '';

  let currentTab = rawTab;
  if (!['progress', 'audit', 'form'].includes(currentTab)) currentTab = 'progress';
  if (!canEdit && currentTab === 'form') currentTab = 'progress';

  const overdueLPJCount = prokers.filter((p) => p.status === 'lpj_overdue').length;
  const pendingAuditCount = prokers.filter((p) => !p.lpj?.auditDetails).length;

  const workspaceTabs = [
    {
      id: 'progress',
      label: 'Progress',
      icon: BarChart3,
      badge: null,
      allowed: true,
    },
    {
      id: 'audit',
      label: 'Audit & Skor',
      icon: Award,
      badge: overdueLPJCount > 0 ? { text: `${overdueLPJCount} Terlambat`, color: 'bg-rose-100 text-rose-800' } : null,
      allowed: true,
    },
    {
      id: 'form',
      label: 'Form Penilaian',
      icon: ClipboardCheck,
      badge: pendingAuditCount > 0 ? { text: `${pendingAuditCount}`, color: 'bg-amber-100 text-amber-800' } : null,
      allowed: canEdit,
    },
  ].filter((t) => t.allowed);

  const [queueFilter, setQueueFilter] = useState('all');
  const [ormawaFilter, setOrmawaFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const metrics = useMemo(() => {
    const total = prokers.length;
    const inspectedCount = prokers.filter((p) => Boolean(p.inspection?.inspected)).length;
    const auditedList = prokers.filter((p) => getAuditPercent(p) !== null);
    const auditedCount = auditedList.length;
    const completedBothCount = prokers.filter(
      (p) => Boolean(p.inspection?.inspected) && getAuditPercent(p) !== null
    ).length;

    const avgScore =
      auditedCount > 0
        ? Number(
            (
              auditedList.reduce((acc, p) => acc + getAuditPercent(p), 0) /
              auditedCount
            ).toFixed(1)
          )
        : null;

    return {
      total,
      inspectedCount,
      auditedCount,
      completedBothCount,
      inspectedPct: total > 0 ? Math.round((inspectedCount / total) * 100) : 0,
      auditedPct: total > 0 ? Math.round((auditedCount / total) * 100) : 0,
      completedBothPct: total > 0 ? Math.round((completedBothCount / total) * 100) : 0,
      avgScore,
      avgCategory: avgScore !== null ? getScoreCategory(avgScore) : null,
    };
  }, [prokers]);

  const ormawaBreakdown = useMemo(() => {
    return ormawas.map((o) => {
      const list = prokers.filter((p) => p.ormawaId === o.id);
      const total = list.length;
      const inspected = list.filter((p) => Boolean(p.inspection?.inspected)).length;
      const scoredList = list.filter((p) => getAuditPercent(p) !== null);
      const scored = scoredList.length;
      const pending = list.filter(
        (p) => !p.inspection?.inspected || getAuditPercent(p) === null
      ).length;
      const avg =
        scored > 0
          ? Number(
              (
                scoredList.reduce((acc, p) => acc + getAuditPercent(p), 0) /
                scored
              ).toFixed(1)
            )
          : null;

      return {
        ormawa: o,
        total,
        inspected,
        scored,
        pending,
        inspectedPct: total > 0 ? Math.round((inspected / total) * 100) : 0,
        scoredPct: total > 0 ? Math.round((scored / total) * 100) : 0,
        avg,
        category: avg !== null ? getScoreCategory(avg) : null,
      };
    });
  }, [ormawas, prokers]);

  const filterCounts = useMemo(() => {
    const base =
      ormawaFilter === 'all' ? prokers : prokers.filter((p) => p.ormawaId === ormawaFilter);
    return {
      all: base.length,
      uninspected: base.filter((p) => !p.inspection?.inspected).length,
      unscored: base.filter((p) => getAuditPercent(p) === null).length,
      done: base.filter(
        (p) => Boolean(p.inspection?.inspected) && getAuditPercent(p) !== null
      ).length,
    };
  }, [prokers, ormawaFilter]);

  const filteredQueue = useMemo(() => {
    return prokers.filter((p) => {
      if (ormawaFilter !== 'all' && p.ormawaId !== ormawaFilter) return false;

      const isInspected = Boolean(p.inspection?.inspected);
      const isScored = getAuditPercent(p) !== null;

      if (queueFilter === 'uninspected' && isInspected) return false;
      if (queueFilter === 'unscored' && isScored) return false;
      if (queueFilter === 'done' && (!isInspected || !isScored)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const o = ormawas.find((item) => item.id === p.ormawaId);
        const matchTitle = (p.title || '').toLowerCase().includes(q);
        const matchOrmawa =
          (o?.name || '').toLowerCase().includes(q) ||
          (o?.shortName || '').toLowerCase().includes(q);
        return matchTitle || matchOrmawa;
      }
      return true;
    });
  }, [prokers, ormawas, ormawaFilter, queueFilter, searchQuery]);

  return (
    <div className="space-y-5">
      {!canEdit && (
        <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            Mode lihat saja: hanya <strong>Wakil Ketua Umum</strong> dan <strong>Komisi Pengawasan</strong> yang dapat memasukkan data atau memperbarui progress penilaian.
          </span>
        </div>
      )}

      {/* Header Workspace & Segmented Sub-Tabs (Editorial Hierarchy, No Meta-Label Pill) */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3 sm:gap-4 pb-2.5 sm:pb-3 border-b border-slate-200/80">
        <div className="min-w-0 max-w-2xl">
          <h1 className="text-xl sm:text-[28px] font-black text-slate-950 tracking-tight leading-tight">
            Pengawasan &amp; Audit
          </h1>
          <p className="text-[11px] sm:text-[13px] text-slate-500 mt-0.5 sm:mt-1 leading-relaxed">
            Pantau progress inspeksi Hari-H, rekap skor 5 pilar (20% × 5 = 100%), dan kelola penilaian program kerja.
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80 self-stretch xl:self-auto gap-1 max-w-full overflow-x-auto hide-scrollbar shrink-0">
          {workspaceTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSearchParams({ tab: tab.id })}
                className={`flex-1 sm:flex-initial min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all duration-150 cursor-pointer select-none shrink-0 active:scale-[0.98] ${
                  isActive
                    ? 'bg-slate-950 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-white/70'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-red-400 stroke-[2.2]' : 'text-slate-400 stroke-[1.8]'}`} />
                <span className="tracking-tight whitespace-nowrap">{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md font-extrabold tracking-wide tabular-nums leading-none ${
                      isActive ? 'bg-white/15 text-white' : tab.badge.color
                    }`}
                  >
                    {tab.badge.text}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {currentTab === 'audit' ? (
        <AuditView
          onAuditLPJ={onAuditLPJ}
          onOpenFormPengawasan={
            canEdit ? (proker) => setSearchParams({ tab: 'form', prokerId: proker.id }) : undefined
          }
          onPrintDoc={onPrintDoc}
        />
      ) : currentTab === 'form' && canEdit ? (
        <FormPengawasanView
          initialProkerId={selectedProkerIdParam}
          onOpenAddProker={onOpenAddProker}
          onPrintDoc={onPrintDoc}
        />
      ) : (
        <div className="space-y-5">
      {/* Action Shortcuts on Progress Tab */}
      <div className={canEdit ? "grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2" : "flex items-center justify-end gap-2"}>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'audit' })}
          className="min-h-[40px] px-3 sm:px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
        >
          <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 shrink-0" />
          <span className="truncate">Audit &amp; Skor</span>
        </button>
        {canEdit && (
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'form' })}
            className="min-h-[40px] px-3 sm:px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
          >
            <ClipboardCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">Form Penilaian</span>
          </button>
        )}
      </div>

      {/* 4 Kartu Ringkasan KPI Progress (2x2 Bento Ringkas Mobile + 1 Dark Anchor) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 grid-flow-dense gap-2 sm:gap-3.5">
        <div className="bg-slate-950 text-white rounded-2xl p-3 sm:p-5 border border-slate-800 shadow-sm space-y-2 sm:space-y-3">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 truncate">Selesai Lengkap</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white/10 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="text-xl sm:text-3xl font-black text-white tabular-nums tracking-tight">
              {metrics.completedBothCount}
            </span>
            <span className="text-[10px] sm:text-xs font-medium text-slate-400 tabular-nums truncate">
              / {metrics.total} ({metrics.completedBothPct}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-red-500 rounded-full transition-all duration-300"
              style={{ width: `${metrics.completedBothPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-soft space-y-2 sm:space-y-2.5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 truncate">Pengawasan</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 border border-slate-200/70">
              <ClipboardCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums">
              {metrics.inspectedCount}
            </span>
            <span className="text-[10px] sm:text-xs font-semibold text-slate-400 tabular-nums truncate">
              / {metrics.total} ({metrics.inspectedPct}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${metrics.inspectedPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-soft space-y-2 sm:space-y-2.5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 truncate">Skor Kinerja</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-200/60">
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums">
              {metrics.auditedCount}
            </span>
            <span className="text-[10px] sm:text-xs font-semibold text-slate-400 tabular-nums truncate">
              / {metrics.total} ({metrics.auditedPct}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-red-600 rounded-full transition-all duration-300"
              style={{ width: `${metrics.auditedPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-soft space-y-2 sm:space-y-2.5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 truncate">Rata-rata Skor</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/70">
              <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums">
              {metrics.avgScore !== null ? `${metrics.avgScore}%` : '-'}
            </span>
            {metrics.avgCategory && (
              <span
                className={`text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full border ${metrics.avgCategory.badgeCls}`}
              >
                {metrics.avgCategory.shortLabel}
              </span>
            )}
          </div>
          <p className="text-[9px] sm:text-[10px] text-slate-400 font-medium truncate">
            5 Pilar × 20% = 100%
          </p>
        </div>
      </div>

      {/* Progress per Ormawa */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/80 shadow-soft space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Progress Pengawasan per Ormawa
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pengawasan Proker (cek pelaksanaan acara) dan Skor Kinerja (nilai 5 pilar). Klik kartu untuk filter daftar proker.
            </p>
          </div>
          {ormawaFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setOrmawaFilter('all')}
              className="self-start sm:self-auto px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 transition cursor-pointer shrink-0"
            >
              Reset Filter Ormawa
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {ormawaBreakdown.map(({ ormawa, total, inspected, scored, pending, inspectedPct, scoredPct, avg, category }) => {
            const isSelected = ormawaFilter === ormawa.id;
            const isEmpty = total === 0;
            const isDone = total > 0 && pending === 0;

            return (
              <button
                key={ormawa.id}
                type="button"
                onClick={() => setOrmawaFilter(isSelected ? 'all' : ormawa.id)}
                className={`text-left p-4 rounded-2xl border transition-all space-y-3.5 cursor-pointer ${
                  isSelected
                    ? 'border-red-500 bg-red-50/30 ring-2 ring-red-500/15'
                    : 'border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                      {ormawa.logo ? (
                        <img src={ormawa.logo} alt={ormawa.name} className="w-full h-full object-contain" />
                      ) : (
                        <Building2 className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-extrabold text-slate-900 truncate">{ormawa.shortName}</h3>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {isEmpty ? 'Belum ada proker' : `${total} proker terdaftar`}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 text-[11px]">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-slate-700 font-semibold">Pengawasan Proker</span>
                      <span className="font-bold text-slate-800 tabular-nums">
                        {inspected}/{total} ({inspectedPct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                        style={{ width: `${inspectedPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-slate-700 font-semibold">Skor Kinerja</span>
                      <span className="font-bold text-slate-800 tabular-nums">
                        {scored}/{total} ({scoredPct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-600 rounded-full transition-all duration-300"
                        style={{ width: `${scoredPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2 text-[11px]">
                  {isEmpty ? (
                    <span className="text-slate-400 font-medium">Menunggu proker ditambahkan</span>
                  ) : (
                    <>
                      {avg !== null && category ? (
                        <span className={`font-bold px-2 py-0.5 rounded-full border text-[10px] ${category.badgeCls}`}>
                          {avg}% ({category.shortLabel})
                        </span>
                      ) : (
                        <span className="text-slate-500 font-medium">Menunggu skor</span>
                      )}

                      {isDone ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          Selesai
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 tabular-nums">
                          {pending} tersisa
                        </span>
                      )}
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Antrean Tindak Lanjut Pengawasan */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-soft space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Antrean Tindak Lanjut Pengawasan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar program kerja untuk melanjutkan pengawasan proker atau pengisian skor kinerja 5 pilar.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <DropdownSelect
              value={ormawaFilter}
              onChange={(val) => setOrmawaFilter(val)}
              placeholder="Semua Ormawa"
              options={[
                { value: 'all', label: 'Semua Ormawa' },
                ...ormawas.map((o) => ({ value: o.id, label: o.shortName })),
              ]}
              className="min-w-[165px]"
              triggerClassName="min-h-[42px] sm:min-h-[38px]"
            />

            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari proker atau ormawa..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[42px] sm:min-h-[38px] bg-slate-50 border border-slate-200/80 rounded-xl pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition"
              />
            </div>
          </div>
        </div>

        {/* Filter Status Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
          {QUEUE_FILTERS.map((f) => {
            const active = queueFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setQueueFilter(f.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer shrink-0 tabular-nums ${
                  active
                    ? 'bg-red-600 text-white border-red-600 shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200/80'
                }`}
              >
                {f.label} ({filterCounts[f.id]})
              </button>
            );
          })}
        </div>

        {filteredQueue.length === 0 ? (
          <div className="py-10 text-center bg-slate-50/60 rounded-2xl border border-slate-200/70">
            <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2 stroke-[1.6]" />
            <p className="text-xs font-bold text-slate-700">Tidak ada program kerja pada filter ini</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Ubah filter status, ormawa, atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="lg:hidden space-y-2.5">
              {filteredQueue.map((p) => {
                const ormawa = ormawas.find((o) => o.id === p.ormawaId);
                const isInspected = Boolean(p.inspection?.inspected);
                const avg = getAuditPercent(p);
                const isScored = avg !== null;
                const cat = isScored ? getScoreCategory(avg) : null;
                const pct = (isInspected ? 50 : 0) + (isScored ? 50 : 0);

                return (
                  <div
                    key={`mob-prog-${p.id}`}
                    className="p-3.5 rounded-2xl border border-slate-200/80 bg-white space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-xs font-bold text-slate-900 truncate">{p.title}</h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {ormawa?.shortName || p.ormawaId.toUpperCase()} • {formatDateIndo(p.startDate)}
                        </p>
                      </div>
                      <span className="text-[11px] font-black text-slate-800 bg-slate-100 px-2 py-0.5 rounded-lg tabular-nums shrink-0">
                        {pct}%
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/60">
                        <span className="text-[10px] text-slate-400 font-bold block">Pengawasan Proker</span>
                        <span className={`font-bold ${isInspected ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {isInspected ? (p.inspection?.rundownAccuracy || 'Selesai') : 'Belum'}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/60">
                        <span className="text-[10px] text-slate-400 font-bold block">Skor Kinerja</span>
                        <span className={`font-bold tabular-nums ${isScored && cat ? cat.textCls : 'text-amber-700'}`}>
                          {isScored && cat ? `${avg}% (${cat.shortLabel})` : 'Belum Diskor'}
                        </span>
                      </div>
                    </div>

                    {canEdit ? (
                      <button
                        type="button"
                        onClick={() => setSearchParams({ tab: 'form', prokerId: p.id })}
                        className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          pct === 100
                            ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                            : 'bg-red-600 hover:bg-red-700 text-white'
                        }`}
                      >
                        <span>{pct === 100 ? 'Lihat / Ubah Penilaian' : 'Lanjutkan di Form'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <div className="pt-1 border-t border-slate-100 text-[11px] font-medium text-slate-400 text-center">
                        Lihat saja (hanya Pengawasan &amp; Wakil)
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                    <th className="pb-3 pr-4">Program Kerja &amp; Ormawa</th>
                    <th className="pb-3 pr-4">Pengawasan Proker</th>
                    <th className="pb-3 pr-4">Skor Kinerja</th>
                    <th className="pb-3 pr-4">Progress</th>
                    <th className="pb-3 text-right">{canEdit ? 'Aksi' : 'Akses'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQueue.map((p) => {
                    const ormawa = ormawas.find((o) => o.id === p.ormawaId);
                    const isInspected = Boolean(p.inspection?.inspected);
                    const avg = getAuditPercent(p);
                    const isScored = avg !== null;
                    const cat = isScored ? getScoreCategory(avg) : null;
                    const pct = (isInspected ? 50 : 0) + (isScored ? 50 : 0);

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 pr-4 min-w-[220px]">
                          <p className="font-bold text-slate-900">{p.title}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {ormawa?.shortName || p.ormawaId.toUpperCase()} • {formatDateIndo(p.startDate)}
                          </p>
                        </td>

                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          {isInspected ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              {p.inspection?.rundownAccuracy || 'Selesai'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Belum Diawasi
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          {isScored && cat ? (
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border tabular-nums ${cat.badgeCls}`}>
                              {avg}% ({cat.shortLabel})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Belum Diskor
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 pr-4 whitespace-nowrap min-w-[130px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${pct === 100 ? 'bg-emerald-500' : pct === 50 ? 'bg-amber-500' : 'bg-slate-300'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-700 tabular-nums w-8 text-right">
                              {pct}%
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 text-right whitespace-nowrap">
                          {canEdit ? (
                            <button
                              type="button"
                              onClick={() => setSearchParams({ tab: 'form', prokerId: p.id })}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                                pct === 100
                                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                                  : 'bg-red-600 hover:bg-red-700 text-white'
                              }`}
                            >
                              <span>{pct === 100 ? 'Ubah' : 'Isi Form'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-[11px] font-medium text-slate-400 italic">
                              Lihat saja
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
        </div>
      )}
    </div>
  );
}
