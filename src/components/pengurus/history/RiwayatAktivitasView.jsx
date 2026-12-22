import React, { useState, useMemo } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { Card } from '@/components/ui/card';
import { Clock, History, Search, X } from 'lucide-react';

const FILTER_OPTIONS = [
  { id: 'all', label: 'Semua' },
  { id: 'proker', label: 'Proker' },
  { id: 'audit', label: 'Audit' },
  { id: 'anggaran', label: 'Anggaran' },
  { id: 'revisi', label: 'Revisi' },
  { id: 'hapus', label: 'Dihapus' }
];

function getLogMeta(log) {
  const type = (log.type || '').toLowerCase();
  const title = (log.title || '').toLowerCase();
  if (type === 'proker_deleted' || type.includes('deleted') || title.includes('dihapus')) {
    return { category: 'hapus', badgeText: 'Dihapus', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  if (type === 'proker_added' || title.includes('baru ditambahkan')) {
    return { category: 'proker', badgeText: 'Dibuat', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  if (title.includes('audit') || type.includes('audit') || type.includes('lpj')) {
    return { category: 'audit', badgeText: 'Audit', badgeClass: 'bg-red-50 text-red-700 border-red-200' };
  }
  if (type.includes('budget') || type.includes('transaction') || title.includes('anggaran') || title.includes('pagu')) {
    return { category: 'anggaran', badgeText: 'Anggaran', badgeClass: 'bg-slate-100 text-slate-800 border-slate-300' };
  }
  if (title.includes('revisi') || type.includes('revisi')) {
    return { category: 'revisi', badgeText: 'Revisi', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  if (type.startsWith('proker_') || type.startsWith('proposal_')) {
    return { category: 'proker', badgeText: 'Proker', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
  return { category: 'lainnya', badgeText: 'Log Aktivitas', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' };
}

export default function RiwayatAktivitasView() {
  const {
    activityLogs = [],
    ormawas = [],
    selectedOrmawaFilter = 'all',
    currentUser
  } = useStore(useShallow(state => ({
    activityLogs: state.activityLogs,
    ormawas: state.ormawas,
    selectedOrmawaFilter: state.selectedOrmawaFilter,
    currentUser: state.currentUser
  })));

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [localSearch, setLocalSearch] = useState('');

  const isGuest = !currentUser || currentUser?.role === 'guest' || currentUser?.role === 'civitas';
  const isDpm = currentUser?.ormawaId === 'dpm' && !isGuest;
  const effectiveOrmawa = (isDpm || isGuest) ? selectedOrmawaFilter : (currentUser?.ormawaId || 'all');

  const filteredLogs = useMemo(() => {
    const query = localSearch.trim().toLowerCase();
    return activityLogs.filter((log) => {
      if (effectiveOrmawa !== 'all' && log.ormawaId && log.ormawaId !== effectiveOrmawa) {
        return false;
      }
      if (categoryFilter !== 'all') {
        const meta = getLogMeta(log);
        if (meta.category !== categoryFilter) return false;
      }
      if (query) {
        const hay = `${log.title || ''} ${log.description || ''} ${log.actor || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [activityLogs, effectiveOrmawa, categoryFilter, localSearch]);

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 border border-red-200/70 flex items-center justify-center shrink-0">
            <History className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Riwayat Aktivitas
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Feed
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Catatan pembaruan program kerja, evaluasi audit, dan perubahan anggaran organisasi.
            </p>
          </div>
        </div>

        <span className="text-xs font-bold text-slate-600 bg-white border border-slate-200/80 px-3 py-2 rounded-xl self-start md:self-auto shadow-2xs tabular-nums">
          {filteredLogs.length} Aktivitas Tercatat
        </span>
      </div>

      {/* Filter & Pencarian */}
      <Card className="rounded-3xl p-4 sm:p-5 border-slate-200/80 shadow-soft space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_OPTIONS.map((opt) => {
              const isActive = categoryFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategoryFilter(opt.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                    isActive
                      ? 'bg-red-600 text-white border-red-600 shadow-2xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Cari aktivitas atau aktor..."
              className="w-full h-10 pl-9 pr-8 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Daftar Aktivitas */}
        {filteredLogs.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center justify-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
            <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-2.5">
              <Clock className="w-5 h-5 stroke-[1.8]" />
            </div>
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
              Belum Ada Aktivitas Tercatat
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-1 max-w-sm">
              Semua pembaruan status, pengawasan proker, dan perubahan anggaran akan tampil di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredLogs.map((log) => {
              const ormawa = ormawas.find((o) => o.id === log.ormawaId);
              const meta = getLogMeta(log);

              return (
                <div
                  key={log.id}
                  className="p-4 rounded-2xl bg-slate-50/50 hover:bg-white border border-slate-200/80 hover:border-red-200/80 hover:shadow-xs transition-all duration-200 flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-xl bg-white border border-slate-200 shadow-2xs p-1 shrink-0 flex items-center justify-center overflow-hidden">
                          {ormawa?.logo ? (
                            <img
                              src={ormawa.logo}
                              alt={ormawa.name || 'Ormawa'}
                              className="w-full h-full object-contain"
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            />
                          ) : (
                            <span className="text-[10px] font-black text-slate-600 uppercase">
                              {ormawa?.shortName?.slice(0, 2) || 'OR'}
                            </span>
                          )}
                        </div>
                        <span className="font-extrabold text-xs text-slate-800 truncate">
                          {ormawa?.shortName || 'Ormawa'}
                        </span>
                      </div>

                      <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 uppercase tracking-wide ${meta.badgeClass}`}>
                        {meta.badgeText}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-xs leading-snug line-clamp-2 group-hover:text-red-600 transition">
                      {log.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-3 leading-relaxed">
                      {log.description}
                    </p>
                  </div>

                  <div className="pt-2.5 mt-3 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-400 gap-2">
                    <div className="flex items-center gap-1 min-w-0">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{log.timestamp || log.date || '-'}</span>
                    </div>
                    <span className="font-semibold text-slate-600 truncate max-w-[120px]">{log.actor || 'Sistem'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
