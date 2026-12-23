import React, { useState, useMemo } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  Award, 
  Clock, 
  Users, 
  Coins, 
  FileCheck, 
  ChevronDown, 
  ChevronUp, 
  Printer,
  Search,
  ShieldCheck,
  UserCheck,
  ClipboardCheck
} from 'lucide-react';
import { formatDateIndo, formatRupiah } from '@/utils/formatters';
import { canAuditProker } from '@/utils/permissions';
import { getScoreCategory, getAuditPercent } from '@/utils/auditScoring';

const AUDIT_PARAMETERS = [
  { no: '01', title: 'Keselarasan & Dampak Kegiatan', bobot: '0 - 20%', pct: '20%', desc: 'Kesesuaian tujuan/konsep proposal, dampak nyata bagi peserta/mitra, dan citra Fasilkom UMB.', icon: FileCheck },
  { no: '02', title: 'Disiplin Administrasi & Berkas', bobot: '0 - 20%', pct: '20%', desc: 'Proposal diajukan 1-2 bulan sebelum kegiatan (batas H-5 sebelum acara). LPJ dipantau hari ke-14/21, paling lambat selesai 1 bulan.', icon: Clock },
  { no: '03', title: 'Transparansi Anggaran & Bukti Nota', bobot: '0 - 20%', pct: '20%', desc: 'Pencairan didampingi DPM, kesesuaian realisasi RAB, dan kerapian bukti nota LPJ.', icon: Coins },
  { no: '04', title: 'Koordinasi, Rundown & Tata Kelola', bobot: '0 - 20%', pct: '20%', desc: 'Komunikasi proaktif (mitra/dosen/DPM), ketepatan rundown, dan efektivitas jobdesk.', icon: UserCheck },
  { no: '05', title: 'Partisipasi & Etika Organisasi', bobot: '0 - 20%', pct: '20%', desc: 'Kehadiran panitia & peserta/mitra sesuai target, etika komunikasi, sikap, dan kerapian PDL.', icon: Users }
];

function AuditSlaStatus({ p }) {
  if (p.status === 'lpj_overdue') {
    return <span className="text-rose-600 font-bold text-xs inline-flex items-center gap-1">Terlambat (&gt; 1 bln)</span>;
  }
  if (p.lpj?.fileName) {
    return <span className="text-emerald-600 font-medium text-xs inline-flex items-center gap-1">Tepat Waktu</span>;
  }
  return <span className="text-slate-500 text-xs">Batas LPJ: {p.lpj?.deadlineDate || '1 bln pasca-acara'}</span>;
}

function AuditScoreBadge({ audit }) {
  if (!audit) {
    return (
      <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        <span>Menunggu Evaluasi</span>
      </span>
    );
  }

  const totalPct =
    audit.totalScore !== undefined && audit.totalScore !== null
      ? Number(audit.totalScore)
      : audit.averageScore !== undefined && audit.averageScore !== null
        ? Number((Number(audit.averageScore) * 10).toFixed(1))
        : 0;
  const category = getScoreCategory(totalPct);
  const label = category.label;

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-black text-slate-900 tabular-nums">{totalPct}%</span>
      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${category.badgeCls}`}>
        {label}
      </span>
    </div>
  );
}

const AuditEvaluasiDanPilarCard = React.memo(function AuditEvaluasiDanPilarCard({
  auditedCount = 0,
  totalCount = 0,
  passedCount = 0,
  avgScore = null
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-soft w-full max-w-full overflow-hidden transition-all duration-300">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-3.5 border-b border-slate-100 gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 shadow-2xs border border-red-200/60">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
              Kriteria Penilaian Performa Ormawa
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start lg:self-auto flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <span className="text-slate-500 font-medium text-[11px]">Diaudit:</span>
            <span className="font-bold text-slate-900 tabular-nums text-xs">
              {auditedCount}<span className="text-slate-400 font-normal">/{totalCount}</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
            <span className="text-emerald-700 font-medium text-[11px]">Baik:</span>
            <span className="font-bold text-emerald-800 tabular-nums text-xs">
              {passedCount}
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-red-50 border border-red-200 text-xs">
            <span className="text-red-700 font-medium text-[11px]">Rata-rata:</span>
            <span className="font-bold text-red-800 tabular-nums text-xs">
              {avgScore !== null ? `${avgScore}%` : '-'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200/80 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer min-h-[32px]"
            title={isExpanded ? 'Ringkas Tampilan Parameter' : 'Tampilkan Detail 5 Parameter'}
          >
            {isExpanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                <span>Ringkas</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                <span>Detail</span>
              </>
            )}
          </button>
        </div>
      </div>

      {!isExpanded ? (
        <div className="pt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs">
          {AUDIT_PARAMETERS.map((param) => {
            const Icon = param.icon;
            return (
              <div 
                key={param.no} 
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50/80 hover:bg-white border border-slate-200/70 hover:border-red-200 text-slate-700 text-xs transition-colors"
              >
                <div className="flex items-center gap-2 truncate">
                  <div className="w-5 h-5 rounded-md bg-red-50 border border-red-200/60 flex items-center justify-center shrink-0 text-red-600 shadow-2xs">
                    <Icon className="w-3 h-3 stroke-[2.2]" />
                  </div>
                  <span className="truncate font-semibold text-[11px] text-slate-900">{param.title}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-1.5">
                  <span className="text-[10px] font-semibold text-red-600 tracking-tight">
                    Pilar {param.no}
                  </span>
                  <span className="text-[10px] font-bold text-red-700 bg-red-50 border border-red-200/80 px-1.5 py-0.2 rounded-md tabular-nums">
                    {param.pct}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3.5">
          {AUDIT_PARAMETERS.map((param) => {
            const Icon = param.icon;
            return (
              <div 
                key={param.no} 
                className="p-3.5 bg-slate-50/70 hover:bg-white rounded-2xl border border-slate-200/80 hover:border-red-200 flex flex-col justify-between transition-all duration-200 hover:shadow-2xs group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center border bg-red-50 border-red-200/60 text-red-600 shadow-2xs group-hover:bg-red-100/70 group-hover:border-red-300 transition-colors">
                      <Icon className="w-4 h-4 stroke-[2.2]" />
                    </div>
                    <span className="text-[10px] font-bold bg-red-50 text-red-700 border border-red-200/80 px-2 py-0.5 rounded-full shadow-2xs tracking-tight">
                      {param.bobot}
                    </span>
                  </div>
                  <h4 className="font-extrabold text-slate-900 text-xs mb-1 group-hover:text-red-600 transition">
                    {param.title}
                  </h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {param.desc}
                  </p>
                </div>
                <div className="pt-2 mt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-red-600 tracking-wider uppercase">
                    Pilar {param.no}
                  </span>
                  <span className="text-slate-500 font-medium">
                    Bobot <strong className="font-bold text-red-600">{param.pct}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});

const AuditOrmawaReport = React.memo(function AuditOrmawaReport({ ormawas, prokers, currentUser }) {
  const isGuest = !currentUser || currentUser?.role === 'guest' || currentUser?.role === 'civitas';
  const isDpm = currentUser?.ormawaId === 'dpm' && !isGuest;
  const canViewAll = isDpm || isGuest;
  const displayedOrmawas = canViewAll ? ormawas : ormawas.filter(o => o.id === currentUser?.ormawaId);

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-soft w-full max-w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight">
            {canViewAll ? 'Rapor Kinerja Ormawa' : `Rapor Kinerja: ${displayedOrmawas[0]?.shortName || 'Ormawa'}`}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Rata-rata skor evaluasi LPJ dan ketepatan waktu pelaporan periode aktif.
          </p>
        </div>
      </div>

      <div className={`grid gap-4 mt-5 ${canViewAll ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 max-w-xl'}`}>
        {displayedOrmawas.map((o) => {
          const oProkers = prokers.filter(p => p.ormawaId === o.id);
          const auditedProkers = oProkers.filter(p => getAuditPercent(p) !== null);
          const ormawaAvgScore = auditedProkers.length > 0
            ? Number((auditedProkers.reduce((acc, p) => acc + getAuditPercent(p), 0) / auditedProkers.length).toFixed(1))
            : null;
          const ormawaCategory = ormawaAvgScore !== null ? getScoreCategory(ormawaAvgScore) : null;
          const hasOverdue = oProkers.some(p => p.status === 'lpj_overdue');

          // Mapping sesuai instruksi user: nama UMB, nickname instagram, lingkup ormawa, dan nama ketua
          const ormawaConfig = {
            dpm: { name: 'DPM UMB', ig: 'dpmfasilkom.umb', type: 'Lembaga Legislatif Fasilkom', ketua: 'Muhammad Avrizal' },
            bem: { name: 'BEM FASILKOM UMB', ig: 'bemfasilkom.umb', type: 'Lembaga Eksekutif Fasilkom', ketua: 'Viola Yosefani Siregar' },
            himti: { name: 'HIMTI UMB', ig: 'himti.umb', type: 'Lembaga Eksekutif Teknik Informatika', ketua: 'Raka Alrasyid' },
            himsisfo: { name: 'HIMSISFO UMB', ig: 'himsisfo_umb', type: 'Lembaga Eksekutif Sistem Informasi', ketua: 'Faris Hirzi Amin' }
          }[o.id] || {
            name: o.name,
            ig: o.instagram || o.shortName.toLowerCase(),
            type: (o.type || '').replace('Eksekutif Program Studi ', 'Prodi ').replace('Eksekutif Tingkat ', ''),
            ketua: o.ketua || 'Nama Ketua'
          };

          const ormawaName = ormawaConfig.name;
          const ormawaIg = ormawaConfig.ig;
          const cleanType = ormawaConfig.type;
          const ketuaName = ormawaConfig.ketua || o.ketua || 'Nama Ketua';

          const complianceRate = oProkers.length > 0 
            ? Math.round(((oProkers.length - oProkers.filter(p => p.status === 'lpj_overdue').length) / oProkers.length) * 100) 
            : 100;

          return (
            <div 
              key={o.id}
              className={`p-4 sm:p-5 lg:p-6 rounded-2xl sm:rounded-3xl border flex flex-col justify-between transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
                hasOverdue 
                  ? 'border-rose-200/90 bg-white hover:border-rose-300' 
                  : 'border-slate-200/80 bg-white hover:border-slate-300 shadow-2xs'
              }`}
            >
              <div>
                {/* Centered Circular Logo Avatar (Fitur Mail & Star dihapus) */}
                <div className="flex justify-center mb-3 sm:mb-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 p-2.5 sm:p-3 rounded-full bg-slate-50 border border-slate-200/80 shadow-xs flex items-center justify-center shrink-0">
                    <img src={o.logo} alt={ormawaName} className="w-full h-full object-contain" />
                  </div>
                </div>

                {/* Identity: Centered Name, Instagram Handle, Lingkup & Nama Ketua */}
                <div className="text-center space-y-1">
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base tracking-tight truncate leading-snug" title={ormawaName}>
                    {ormawaName}
                  </h4>
                  <a 
                    href={`https://instagram.com/${ormawaIg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Instagram @${ormawaIg}`}
                    className="text-xs text-slate-400 hover:text-red-600 font-medium inline-block transition-colors"
                  >
                    @{ormawaIg}
                  </a>

                  {/* Lingkup & Letak Nama Ketua dibawah Legislatif / Fakultas / Prodi TI & SI */}
                  <div className="pt-2 space-y-0.5">
                    <p className="text-xs text-slate-600 font-medium" title={cleanType}>
                      {cleanType}
                    </p>
                    <p className="text-xs text-slate-500 font-medium">
                      Ketua: {ketuaName}
                    </p>
                  </div>
                </div>

                {/* 3-Kolom Statistik Ringkas (Bahasa Indonesia) */}
                <div className="mt-4 sm:mt-5 pt-3 sm:pt-4 border-t border-slate-100 grid grid-cols-3 text-center">
                  <div>
                    <span className="text-sm sm:text-lg font-bold text-slate-900 block leading-tight tabular-nums">
                      {oProkers.length}
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-slate-400 font-medium mt-1 block">
                      Total Proker
                    </span>
                  </div>
                  <div>
                    <span className="text-sm sm:text-lg font-bold text-slate-900 block leading-tight tabular-nums">
                      {auditedProkers.length}
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-slate-400 font-medium mt-1 block">
                      Diaudit
                    </span>
                  </div>
                  <div>
                    <span className="text-sm sm:text-lg font-bold text-slate-900 block leading-tight tabular-nums">
                      {complianceRate}%
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-slate-400 font-medium mt-1 block">
                      Kepatuhan
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[11px] font-medium text-slate-500">Rata-rata Skor</span>
                  {ormawaAvgScore !== null && ormawaCategory ? (
                    <div className="flex items-center gap-1.5">
                      <span className="font-black text-slate-900 tabular-nums">{ormawaAvgScore}%</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${ormawaCategory.badgeCls}`}>
                        {ormawaCategory.label}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400">Belum dinilai</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

function AuditProkerTable({ prokers, ormawas, onAuditLPJ, onOpenFormPengawasan, onPrintDoc }) {
  const currentUser = useStore(state => state.currentUser);
  const isGuest = currentUser?.role === 'guest' || currentUser?.role === 'civitas';
  const canAudit = canAuditProker(currentUser?.role);
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'pending', 'audited'
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedCards, setCollapsedCards] = useState({});

  const toggleCardCollapse = (id) => {
    setCollapsedCards(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Filter list
  const filteredProkers = useMemo(() => {
    return prokers.filter(p => {
      const ormawa = ormawas.find(o => o.id === p.ormawaId);
      const isAudited = Boolean(p.lpj?.auditDetails);

      if (filterStatus === 'pending' && isAudited) return false;
      if (filterStatus === 'audited' && !isAudited) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchTitle = p.title?.toLowerCase().includes(query);
        const matchOrmawa = ormawa?.name?.toLowerCase().includes(query) || ormawa?.shortName?.toLowerCase().includes(query);
        return matchTitle || matchOrmawa;
      }
      return true;
    });
  }, [prokers, ormawas, filterStatus, searchQuery]);

  const totalCount = prokers.length;
  const pendingCount = prokers.filter(p => !p.lpj?.auditDetails).length;
  const auditedCount = prokers.filter(p => p.lpj?.auditDetails).length;

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-soft w-full max-w-full overflow-hidden space-y-4">
      {/* Top Header & Search/Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h3 className="font-extrabold text-slate-900 text-sm">
            Rekapitulasi Audit Program Kerja
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar kegiatan ormawa untuk evaluasi parameter dan pengesahan LPJ
          </p>
        </div>

        {/* Action Controls: Search & Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {/* Status Tabs */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/70 text-xs overflow-x-auto hide-scrollbar w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setFilterStatus('all')}
              className={`flex-1 sm:flex-initial min-h-[36px] px-3 py-1.5 rounded-lg font-bold text-xs transition cursor-pointer text-center ${
                filterStatus === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('pending')}
              className={`flex-1 sm:flex-initial min-h-[36px] px-3 py-1.5 rounded-lg font-bold text-xs transition cursor-pointer text-center ${
                filterStatus === 'pending'
                  ? 'bg-red-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Menunggu ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('audited')}
              className={`flex-1 sm:flex-initial min-h-[36px] px-3 py-1.5 rounded-lg font-bold text-xs transition cursor-pointer text-center ${
                filterStatus === 'audited'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Selesai ({auditedCount})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari proker atau ormawa..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] h-11 sm:h-9.5 bg-slate-50 border border-slate-200/80 rounded-xl pl-9 pr-3 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition shadow-2xs"
            />
          </div>
        </div>
      </div>

      {/* Mobile Audit View */}
      <div className="lg:hidden space-y-3 w-full max-w-full overflow-hidden">
        {filteredProkers.length === 0 ? (
          <div className="py-8 text-center bg-slate-50/60 rounded-2xl border border-slate-200/80 p-5 w-full max-w-full">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 ring-8 ring-red-50/50 flex items-center justify-center mx-auto mb-2">
              <Award className="w-6 h-6 stroke-[1.8]" />
            </div>
            <h4 className="text-xs font-bold text-slate-900">Tidak ada kegiatan yang cocok</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Coba ubah kata kunci pencarian atau status filter.</p>
          </div>
        ) : (
          <div className="space-y-3 w-full max-w-full">
            {filteredProkers.map((p) => {
              const ormawa = ormawas.find(o => o.id === p.ormawaId);
              const audit = p.lpj?.auditDetails;
              const isCollapsed = collapsedCards[p.id];

              return (
                <div
                  key={`mob-audit-${p.id}`}
                  className="p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 bg-white shadow-2xs space-y-3 w-full max-w-full overflow-hidden"
                >
                  <div 
                    onClick={() => toggleCardCollapse(p.id)}
                    className="flex items-start justify-between gap-2 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 p-0.5 shrink-0 flex items-center justify-center">
                        <img src={ormawa?.logo} alt={ormawa?.name} className="w-full h-full object-contain" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-xs text-slate-900 leading-snug truncate">{p.title}</h4>
                        <p className="text-[10px] text-slate-500 truncate">{ormawa?.shortName} • {formatDateIndo(p.startDate)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="p-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/60 shrink-0 transition"
                      title={isCollapsed ? 'Buka Detail Parameter' : 'Tutup Detail Parameter'}
                    >
                      {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                    </button>
                  </div>

                  {!isCollapsed && (
                    <div className="space-y-2 pt-2 border-t border-slate-100 text-xs w-full animate-in fade-in-50 duration-150">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 block">Realisasi Kas</span>
                          <span className="font-black text-slate-900 text-xs block mt-0.5">
                            {formatRupiah(p.realisasiDana || p.rab)}
                          </span>
                        </div>
                        <div className="bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 block">Total Skor Audit</span>
                          <div className="mt-0.5">
                            <AuditScoreBadge audit={audit} />
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                        {!canAudit ? (
                          audit ? (
                            <button
                              type="button"
                              onClick={() => onPrintDoc({ type: 'audit', ...p, ormawaName: ormawa?.name })}
                              className="flex-1 min-h-[42px] h-11 py-2 px-3 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                            >
                              <Printer className="w-3.5 h-3.5 text-amber-500" /> Cetak Berita Acara
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic py-2">Belum Ada Berita Acara</span>
                          )
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onAuditLPJ(p)}
                              className={`flex-1 min-h-[42px] h-11 py-2 px-3 rounded-xl font-bold text-xs shadow-2xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                                audit
                                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                                  : 'bg-red-600 hover:bg-red-700 text-white'
                              }`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>{audit ? 'Ubah Penilaian' : 'Input Audit'}</span>
                            </button>
                            {onOpenFormPengawasan && (
                              <button
                                type="button"
                                onClick={() => onOpenFormPengawasan(p)}
                                className="min-h-[42px] min-w-[42px] h-11 w-11 p-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl transition flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                                title="Buka Form Pengawasan & Inspeksi"
                                aria-label={`Buka form pengawasan untuk ${p.title}`}
                              >
                                <ClipboardCheck className="w-4 h-4 text-slate-600" />
                              </button>
                            )}
                            {audit && (
                              <button
                                type="button"
                                onClick={() => onPrintDoc({ type: 'audit', ...p, ormawaName: ormawa?.name })}
                                className="min-h-[42px] min-w-[42px] h-11 w-11 p-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl transition flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                                title="Cetak Berita Acara Audit"
                              >
                                <Printer className="w-4 h-4 text-amber-500" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <th className="pb-3 pr-4 whitespace-nowrap">Program Kerja &amp; Ormawa</th>
              <th className="pb-3 pr-4 whitespace-nowrap">Realisasi Anggaran</th>
              <th className="pb-3 pr-4 whitespace-nowrap">Waktu Rundown</th>
              <th className="pb-3 pr-4 whitespace-nowrap">SLA LPJ</th>
              <th className="pb-3 pr-4 whitespace-nowrap">Total Skor Audit</th>
              <th className="pb-3 text-right whitespace-nowrap">{isGuest ? 'Dokumen Audit' : 'Aksi DPM'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredProkers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <Award className="w-8 h-8 text-slate-300 stroke-[1.5]" />
                    <p className="text-xs font-semibold text-slate-700">Tidak ada kegiatan yang sesuai filter</p>
                    <p className="text-[11px] text-slate-400">Silakan sesuaikan filter pencarian atau status.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredProkers.map((p) => {
                const ormawa = ormawas.find(o => o.id === p.ormawaId);
                const audit = p.lpj?.auditDetails;

                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 pr-4 min-w-[200px]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 p-0.5 shrink-0 flex items-center justify-center">
                          <img src={ormawa?.logo} alt={ormawa?.name} className="w-full h-full object-contain" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{p.title}</p>
                          <p className="text-[10px] text-slate-500">{ormawa?.shortName} • {formatDateIndo(p.startDate)}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <span className="font-bold text-slate-900 block">
                        {formatRupiah(p.realisasiDana || p.rab)}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        RAB: {formatRupiah(p.rab)}
                      </span>
                    </td>

                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <span className="text-slate-700 font-medium">
                        {p.inspection?.rundownAccuracy || 'Belum Diinspeksi'}
                      </span>
                    </td>

                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <AuditSlaStatus p={p} />
                    </td>

                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <AuditScoreBadge audit={audit} />
                    </td>

                    <td className="py-3.5 text-right whitespace-nowrap">
                      {!canAudit ? (
                        audit ? (
                          <button
                            onClick={() => onPrintDoc({ type: 'audit', ...p, ormawaName: ormawa?.name })}
                            className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 transition shadow-2xs"
                            title="Cetak Berita Acara Audit"
                          >
                            <Printer className="w-3.5 h-3.5 text-amber-500" /> Cetak BAP
                          </button>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Belum Ada BAP</span>
                        )
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onAuditLPJ(p)}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-2xs active:scale-95 ${
                              audit
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
                                : 'bg-red-600 hover:bg-red-700 text-white'
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{audit ? 'Ubah Penilaian' : 'Input Audit'}</span>
                          </button>
                          {onOpenFormPengawasan && (
                            <button
                              type="button"
                              onClick={() => onOpenFormPengawasan(p)}
                              className="p-1.5 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl transition cursor-pointer"
                              title="Buka Form Pengawasan & Inspeksi"
                              aria-label={`Buka form pengawasan untuk ${p.title}`}
                            >
                              <ClipboardCheck className="w-4 h-4 text-slate-600" />
                            </button>
                          )}
                          {audit && (
                            <button
                              onClick={() => onPrintDoc({ type: 'audit', ...p, ormawaName: ormawa?.name })}
                              className="p-1.5 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl transition cursor-pointer"
                              title="Cetak Berita Acara Audit"
                            >
                              <Printer className="w-4 h-4 text-amber-500" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AuditView({ onAuditLPJ, onOpenFormPengawasan, onPrintDoc }) {
  const { ormawas, prokers, currentUser } = useStore(useShallow(state => ({
    ormawas: state.ormawas,
    prokers: state.prokers,
    currentUser: state.currentUser
  })));

  const isGuest = !currentUser || currentUser?.role === 'guest' || currentUser?.role === 'civitas';
  const isDpm = currentUser?.ormawaId === 'dpm' && !isGuest;
  const canViewAll = isDpm || isGuest;

  const displayedProkers = canViewAll ? prokers : prokers.filter(p => p.ormawaId === currentUser?.ormawaId);
  const displayedOrmawas = canViewAll ? ormawas : ormawas.filter(o => o.id === currentUser?.ormawaId);

  // Quick Stats (5 Pilar x 20% = 100%)
  const auditedList = displayedProkers.filter(p => getAuditPercent(p) !== null);
  const avgScore = auditedList.length > 0 
    ? Number((auditedList.reduce((acc, p) => acc + getAuditPercent(p), 0) / auditedList.length).toFixed(1))
    : null;
  const passedCount = auditedList.filter(p => getAuditPercent(p) >= 70).length;

  return (
    <div className="space-y-5">
      <AuditEvaluasiDanPilarCard 
        auditedCount={auditedList.length}
        totalCount={displayedProkers.length}
        passedCount={passedCount}
        avgScore={avgScore}
      />
      <AuditOrmawaReport ormawas={displayedOrmawas} prokers={displayedProkers} currentUser={currentUser} />
      <AuditProkerTable 
        prokers={displayedProkers} 
        ormawas={displayedOrmawas} 
        onAuditLPJ={onAuditLPJ} 
        onOpenFormPengawasan={onOpenFormPengawasan}
        onPrintDoc={onPrintDoc} 
      />
    </div>
  );
}
