import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  TrendingUp, 
  Lightbulb, 
  Plus, 
  CheckCircle2, 
  PieChart,
  Target,
  ChevronDown,
  UserCheck,
  X,
  Check
} from 'lucide-react';
import { canManageOrmawaBudget } from '@/utils/permissions';
import { formatRupiah } from '@/utils/formatters';
import DropdownSelect from '@/components/ui/dropdown-select';

function formatRoleName(role) {
  switch (role) {
    case 'komisi_keuangan':
      return 'Komisi Keuangan';
    case 'ketua':
      return 'Ketua DPM';
    case 'wakil':
      return 'Wakil Ketua DPM';
    case 'bendahara':
      return 'Bendahara DPM';
    case 'sekretaris':
      return 'Sekretaris DPM';
    case 'komisi_kominfo':
      return 'Komisi Kominfo';
    case 'komisi_pengawasan':
      return 'Komisi Pengawasan';
    default:
      return 'Pengurus DPM';
  }
}

function getPriorityBadgeStyle(priority) {
  switch (priority) {
    case 'Tinggi':
      return 'bg-rose-50 text-rose-700 border-rose-200/80';
    case 'Penting':
      return 'bg-amber-50 text-amber-700 border-amber-200/80';
    case 'Sedang':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200/80';
  }
}

function getStatusStyle(status) {
  switch (status) {
    case 'Diterapkan':
      return {
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs hover:border-emerald-400',
        dot: 'bg-emerald-600'
      };
    case 'Sedang Berjalan':
      return {
        bg: 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 shadow-2xs hover:border-amber-400',
        dot: 'bg-amber-600'
      };
    case 'Menunggu Tindak Lanjut':
    default:
      return {
        bg: 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200/80 shadow-2xs hover:border-slate-400',
        dot: 'bg-slate-500'
      };
  }
}

export default function KomisiKeuanganView() {
  const { ormawas, currentUser, prokers = [] } = useStore(useShallow(state => ({
    ormawas: state.ormawas,
    currentUser: state.currentUser,
    prokers: state.prokers
  })));

  const canManage = canManageOrmawaBudget(currentUser?.role);
  const [selectedOrmawa, setSelectedOrmawa] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedProkerFilter, setSelectedProkerFilter] = useState('all');
  const [detailRec, setDetailRec] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeStatusDropdownId, setActiveStatusDropdownId] = useState(null);

  useEffect(() => {
    if (!activeStatusDropdownId) return;
    const handleClickOutside = () => setActiveStatusDropdownId(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [activeStatusDropdownId]);

  // Rekomendasi Anggaran
  const [recommendations, setRecommendations] = useState([]);

  // Form input state
  const [newRec, setNewRec] = useState({
    ormawaId: 'bem',
    prokerId: '',
    title: '',
    category: 'Efisiensi Anggaran',
    priority: 'Sedang',
    content: '',
    impact: ''
  });

  // Perhitungan agregat
  const activeOrmawaObj = useMemo(() => {
    if (selectedOrmawa === 'all') return null;
    return ormawas.find(o => o.id === selectedOrmawa) || null;
  }, [ormawas, selectedOrmawa]);

  const totalPagu = useMemo(() => {
    if (activeOrmawaObj) return Number(activeOrmawaObj.paguAnggaran) || 0;
    return ormawas.reduce((acc, o) => acc + (Number(o.paguAnggaran) || 0), 0);
  }, [ormawas, activeOrmawaObj]);

  const totalSerapan = useMemo(() => {
    if (activeOrmawaObj) return Number(activeOrmawaObj.serapanAnggaran) || 0;
    return ormawas.reduce((acc, o) => acc + (Number(o.serapanAnggaran) || 0), 0);
  }, [ormawas, activeOrmawaObj]);

  const rasioSerapan = totalPagu > 0 ? ((totalSerapan / totalPagu) * 100).toFixed(1) : 0;

  const filteredRecs = useMemo(() => {
    return recommendations.filter(r => {
      const matchOrmawa = selectedOrmawa === 'all' || r.ormawaId === selectedOrmawa;
      const matchStatus = selectedStatus === 'all' || r.status === selectedStatus;
      const matchProker = selectedProkerFilter === 'all' || r.prokerId === selectedProkerFilter;
      return matchOrmawa && matchStatus && matchProker;
    });
  }, [recommendations, selectedOrmawa, selectedStatus, selectedProkerFilter]);

  const completedRecsCount = useMemo(() => {
    return recommendations.filter(r => r.status === 'Diterapkan').length;
  }, [recommendations]);

  const statusCounts = useMemo(() => {
    const base = selectedOrmawa === 'all' 
      ? recommendations 
      : recommendations.filter(r => r.ormawaId === selectedOrmawa);
    return {
      all: base.length,
      waiting: base.filter(r => r.status === 'Menunggu Tindak Lanjut').length,
      inProgress: base.filter(r => r.status === 'Sedang Berjalan').length,
      applied: base.filter(r => r.status === 'Diterapkan').length,
    };
  }, [recommendations, selectedOrmawa]);

  const statusTabs = [
    { id: 'all', label: 'Semua Catatan', count: statusCounts.all },
    { id: 'Menunggu Tindak Lanjut', label: 'Menunggu', count: statusCounts.waiting },
    { id: 'Sedang Berjalan', label: 'Sedang Berjalan', count: statusCounts.inProgress },
    { id: 'Diterapkan', label: 'Diterapkan', count: statusCounts.applied }
  ];

  const ormawaFilterOptions = useMemo(() => [
    { value: 'all', label: 'Semua Ormawa', badge: String(recommendations.length) },
    ...ormawas.map(o => {
      const count = recommendations.filter(r => r.ormawaId === o.id).length;
      return {
        value: o.id,
        label: o.shortName || o.name,
        badge: count > 0 ? String(count) : undefined
      };
    })
  ], [ormawas, recommendations]);

  // Proker yang sesuai dengan Ormawa yang dipilih di form
  const availableProkersForOrmawa = useMemo(() => {
    if (!newRec.ormawaId) return [];
    return prokers.filter(p => p.ormawaId === newRec.ormawaId);
  }, [prokers, newRec.ormawaId]);

  const prokerFormOptions = useMemo(() => {
    const list = [
      { value: '', label: 'Catatan Umum / Non-Proker', badge: 'Umum' }
    ];
    availableProkersForOrmawa.forEach(p => {
      list.push({
        value: p.id,
        label: p.title,
        badge: p.status || 'BPH'
      });
    });
    return list;
  }, [availableProkersForOrmawa]);

  // Options untuk Filter Proker di Header
  const prokerFilterOptions = useMemo(() => {
    const relevant = selectedOrmawa === 'all' 
      ? prokers 
      : prokers.filter(p => p.ormawaId === selectedOrmawa);
    return [
      { value: 'all', label: 'Semua Proker' },
      ...relevant.map(p => ({
        value: p.id,
        label: p.title,
        badge: p.status || 'BPH'
      }))
    ];
  }, [prokers, selectedOrmawa]);

  const ormawaFormOptions = useMemo(() => ormawas.map(o => ({
    value: o.id,
    label: o.name
  })), [ormawas]);

  const categoryOptions = [
    { value: 'Pagu & Alokasi Anggaran', label: 'Pagu & Alokasi Anggaran' },
    { value: 'Serapan & Realisasi Dana', label: 'Serapan & Realisasi Dana' },
    { value: 'Efisiensi Anggaran', label: 'Efisiensi Anggaran' },
    { value: 'Kepatuhan SPJ & Nota Fisik', label: 'Kepatuhan SPJ & Nota Fisik' },
    { value: 'Lainnya', label: 'Lainnya' }
  ];

  const handleSetStatus = (recId, nextStatus) => {
    setRecommendations(prev => prev.map(item => {
      if (item.id !== recId) return item;
      const updated = { ...item, status: nextStatus };
      if (detailRec?.id === recId) {
        setDetailRec(updated);
      }
      return updated;
    }));
  };

  const handleAddRec = (e) => {
    e.preventDefault();
    if (!newRec.title.trim() || !newRec.content.trim()) return;

    const targetOrm = ormawas.find(o => o.id === newRec.ormawaId) || { name: 'Ormawa' };
    const selectedProkerObj = availableProkersForOrmawa.find(p => p.id === newRec.prokerId);
    const now = new Date();
    const dateFormatted = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

    const activeAuthor = currentUser?.name || 'Komisi Keuangan';
    const activeRole = formatRoleName(currentUser?.role || 'komisi_keuangan');

    const item = {
      id: `rec-${Date.now()}`,
      ormawaId: newRec.ormawaId,
      ormawaName: targetOrm.shortName || targetOrm.name,
      prokerId: newRec.prokerId || null,
      prokerTitle: selectedProkerObj?.title || null,
      title: newRec.title.trim(),
      category: newRec.category,
      priority: newRec.priority,
      status: 'Menunggu Tindak Lanjut',
      date: dateFormatted,
      author: activeAuthor,
      authorRole: activeRole,
      content: newRec.content.trim(),
      impact: newRec.impact.trim() || ''
    };

    setRecommendations([item, ...recommendations]);
    setDetailRec(item);
    setNewRec({
      ormawaId: 'bem',
      prokerId: '',
      title: '',
      category: 'Efisiensi Anggaran',
      priority: 'Sedang',
      content: '',
      impact: ''
    });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* 1. Header Bersih & Terarah */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-6 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-0.5 sm:space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
                Komisi Keuangan &amp; Anggaran
              </p>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
              Pusat Catatan &amp; Efisiensi Anggaran
            </h1>
            <p className="text-[11px] sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
              Monitoring realisasi serapan dana fakultas dan penerbitan rekomendasi pos anggaran bagi ormawa.
            </p>
          </div>

          {canManage && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>Buat Catatan Ormawa</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Ringkasan Metrik Finansial (2x2 Bento Ringkas di Mobile) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        {/* Card 1: Pagu Anggaran */}
        <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1 text-slate-500 text-[10px] sm:text-xs font-semibold">
            <span className="truncate">{activeOrmawaObj ? `Pagu ${activeOrmawaObj.shortName}` : 'Pagu Anggaran'}</span>
            <PieChart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2 sm:mt-3">
            <p className="text-sm sm:text-xl lg:text-2xl font-black text-slate-900 tracking-tight tabular-nums whitespace-nowrap">
              {formatRupiah(totalPagu)}
            </p>
            <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 sm:mt-1 truncate">
              Alokasi resmi fakultas
            </p>
          </div>
        </div>

        {/* Card 2: Dana Terpakai */}
        <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1 text-slate-500 text-[10px] sm:text-xs font-semibold">
            <span className="truncate">{activeOrmawaObj ? `Terpakai ${activeOrmawaObj.shortName}` : 'Dana Terpakai'}</span>
            <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2 sm:mt-3">
            <p className="text-sm sm:text-xl lg:text-2xl font-black text-slate-900 tracking-tight tabular-nums whitespace-nowrap">
              {formatRupiah(totalSerapan)}
            </p>
            <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 sm:mt-1 truncate">
              {totalPagu > 0 ? `${rasioSerapan}% dari pagu` : 'Belum ada pencairan'}
            </p>
          </div>
        </div>

        {/* Card 3: Catatan Evaluasi */}
        <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1 text-slate-500 text-[10px] sm:text-xs font-semibold">
            <span className="truncate">Catatan Evaluasi</span>
            <Lightbulb className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2 sm:mt-3">
            <p className="text-sm sm:text-xl lg:text-2xl font-black text-slate-900 tracking-tight tabular-nums whitespace-nowrap">
              {filteredRecs.length} Catatan
            </p>
            <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 sm:mt-1 truncate">
              {statusCounts.waiting > 0 ? `${statusCounts.waiting} menunggu` : 'Tuntas ditindaklanjuti'}
            </p>
          </div>
        </div>

        {/* Card 4: Sudah Diterapkan */}
        <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1 text-slate-500 text-[10px] sm:text-xs font-semibold">
            <span className="truncate">Sudah Diterapkan</span>
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2 sm:mt-3">
            <p className="text-sm sm:text-xl lg:text-2xl font-black text-slate-900 tracking-tight tabular-nums whitespace-nowrap">
              {completedRecsCount} Selesai
            </p>
            <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 sm:mt-1 truncate">
              Disesuaikan ormawa
            </p>
          </div>
        </div>
      </div>

      {/* 3. Pusat Catatan Evaluasi Anggaran (Konsep Grid Card EverDo) */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4 sm:space-y-6">
        {/* Top Header & Ormawa Filter Pills */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-base sm:text-xl font-bold text-slate-900 tracking-tight">
              Evaluasi Finansial
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
              Telaah anggaran, kepatuhan SPJ, dan rekomendasi efisiensi dana ormawa
            </p>
          </div>

          {/* Filter Dropdowns: 2 Kolom Sejajar di Mobile */}
          <div className="grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
            {/* Filter Ormawa */}
            <div className="w-full sm:w-44 md:w-52">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Filter Ormawa
              </span>
              <DropdownSelect
                value={selectedOrmawa}
                onChange={(val) => {
                  setSelectedOrmawa(val);
                  setSelectedProkerFilter('all');
                }}
                options={ormawaFilterOptions}
                placeholder="Semua Ormawa"
                align="left"
                triggerClassName="min-h-[38px] h-9.5 py-1.5 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full font-bold text-slate-800 hover:bg-white transition"
                contentClassName="w-52 z-50 shadow-xl"
              />
            </div>

            {/* Filter Proker BPH */}
            <div className="w-full sm:w-52 md:w-60">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Filter Proker
              </span>
              <DropdownSelect
                value={selectedProkerFilter}
                onChange={setSelectedProkerFilter}
                options={prokerFilterOptions}
                placeholder="Semua Proker"
                align="right"
                triggerClassName="min-h-[38px] h-9.5 py-1.5 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full font-bold text-slate-800 hover:bg-white transition"
                contentClassName="w-60 sm:w-72 z-50 shadow-xl"
              />
            </div>
          </div>
        </div>

        {/* Sub-navigation Tabs with Counts (Aesthetic [10] Todos, [3] Notes) */}
        <div className="flex items-center gap-4 sm:gap-6 border-b border-slate-100 overflow-x-auto pb-px">
          {statusTabs.map(tab => {
            const isActive = selectedStatus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedStatus(tab.id)}
                className={`flex items-center gap-2 pb-3 text-xs sm:text-sm font-bold transition-all relative cursor-pointer whitespace-nowrap ${
                  isActive 
                    ? 'text-slate-900' 
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isActive 
                    ? 'bg-slate-900 text-white' 
                    : 'bg-slate-100 text-slate-600'
                }`}>
                  {tab.count}
                </span>
                <span>{tab.label}</span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Section Heading: Product Planning Header Style */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              {selectedOrmawa === 'all' 
                ? 'Daftar Catatan & Rekomendasi' 
                : `Catatan ${activeOrmawaObj?.shortName || 'Ormawa'}`}
            </h3>
            <span className="text-xs text-slate-400 font-medium">
              ({filteredRecs.length} item)
            </span>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold transition active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-slate-900" />
              <span>Tambah Catatan</span>
            </button>
          )}
        </div>

        {/* Card Grid (3 Columns on Desktop, 2 on Tablet, 1 on Mobile) */}
        {filteredRecs.length === 0 ? (
          <div className="bg-slate-50/70 rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">Belum ada catatan untuk kriteria ini</p>
            <p className="text-xs text-slate-400">Pilih filter ormawa atau status lain, atau buat catatan evaluasi baru.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredRecs.map((rec) => {
              const targetOrm = ormawas.find(o => o.id === rec.ormawaId);
              const statusStyle = getStatusStyle(rec.status);
              // Card 3 highlighted style (tinted) if priority Tinggi or active in modal
              const isHighlighted = rec.priority === 'Tinggi' || detailRec?.id === rec.id;

              return (
                <div
                  key={rec.id}
                  onClick={() => setDetailRec(rec)}
                  className={`rounded-2xl p-5 sm:p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between group text-left relative ${
                    activeStatusDropdownId === rec.id ? 'z-30 ring-2 ring-slate-900/10' : 'z-1'
                  } ${
                    isHighlighted
                      ? 'bg-red-50/70 border border-red-200/90 shadow-2xs hover:shadow-xs hover:border-red-300'
                      : 'bg-[#F8FAFC] border border-slate-200/70 hover:bg-white hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  {/* Top Row: Date on left, Pill Tag on right */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-medium ${isHighlighted ? 'text-red-700/80' : 'text-slate-400'}`}>
                        {rec.date}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isHighlighted
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-200/80 text-slate-700'
                      }`}>
                        {targetOrm?.shortName || rec.ormawaName}
                      </span>
                    </div>

                    {/* Title */}
                    <h4 className={`text-base font-bold leading-snug line-clamp-2 mt-3.5 mb-1.5 transition-colors ${
                      isHighlighted ? 'text-red-950' : 'text-slate-900 group-hover:text-red-600'
                    }`}>
                      {rec.title}
                    </h4>

                    {/* Proker Badge jika terkait proker BPH / Ormawa */}
                    {rec.prokerTitle && (
                      <div className="mb-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-200/70 text-slate-700 text-[11px] font-semibold max-w-full truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0" />
                        <span className="text-slate-400 font-normal">Proker:</span>
                        <span className="truncate">{rec.prokerTitle}</span>
                      </div>
                    )}

                    {/* Excerpt */}
                    <p className={`text-xs sm:text-sm leading-relaxed line-clamp-3 ${
                      isHighlighted ? 'text-red-900/80' : 'text-slate-500'
                    }`}>
                      {rec.content}
                    </p>
                  </div>

                  {/* Card Footer: PIC Penelaah & Tombol Status Interaktif */}
                  <div className={`mt-5 pt-3.5 border-t flex items-center justify-between gap-3 text-xs ${
                    isHighlighted ? 'border-red-200/70' : 'border-slate-200/70'
                  }`}>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <UserCheck className={`w-3.5 h-3.5 shrink-0 ${isHighlighted ? 'text-red-700' : 'text-slate-400'}`} />
                      <span className={`truncate text-[11px] font-medium ${isHighlighted ? 'text-red-800' : 'text-slate-500'}`}>
                        PIC: <strong className={isHighlighted ? 'text-red-950' : 'text-slate-700'}>{rec.author}</strong>
                      </span>
                    </div>

                    {/* Button Status Interaktif dengan Dropdown Pilihan Status */}
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (canManage) {
                            setActiveStatusDropdownId(prev => (prev === rec.id ? null : rec.id));
                          }
                        }}
                        title={canManage ? "Klik untuk memilih status: Menunggu / Sedang Berjalan / Diterapkan" : undefined}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all duration-150 ${
                          canManage 
                            ? 'cursor-pointer active:scale-95 hover:shadow-xs group/btn' 
                            : 'cursor-default'
                        } ${statusStyle.bg}`}
                      >
                        <span className={`w-2 h-2 rounded-full shrink-0 ${statusStyle.dot}`} />
                        <span className="leading-none">{rec.status}</span>
                        {canManage && (
                          <ChevronDown className={`w-3.5 h-3.5 shrink-0 opacity-70 group-hover/btn:opacity-100 transition-transform duration-150 ${
                            activeStatusDropdownId === rec.id ? 'rotate-180' : ''
                          }`} />
                        )}
                      </button>

                      {/* Dropdown Popover Pilihan Status */}
                      {canManage && activeStatusDropdownId === rec.id && (
                        <div 
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 bottom-full mb-1.5 w-52 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-1.5 z-40 animate-in fade-in zoom-in-95 duration-150"
                        >
                          <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                            Pilih Status Tindak Lanjut
                          </div>
                          <div className="p-1 space-y-0.5">
                            {[
                              { val: 'Menunggu Tindak Lanjut', label: 'Menunggu Tindak Lanjut' },
                              { val: 'Sedang Berjalan', label: 'Sedang Berjalan' },
                              { val: 'Diterapkan', label: 'Diterapkan' }
                            ].map((opt) => {
                              const isSelected = rec.status === opt.val;
                              const optStyle = getStatusStyle(opt.val);
                              return (
                                <button
                                  key={opt.val}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSetStatus(rec.id, opt.val);
                                    setActiveStatusDropdownId(null);
                                  }}
                                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer text-left ${
                                    isSelected
                                      ? 'bg-slate-100 text-slate-900 font-bold'
                                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className={`w-2 h-2 rounded-full shrink-0 ${optStyle.dot}`} />
                                    <span className="truncate">{opt.label}</span>
                                  </div>
                                  {isSelected && (
                                    <Check className="w-3.5 h-3.5 text-red-600 shrink-0 ml-1.5" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Modal Detail Catatan Evaluasi (Progressive Disclosure) */}
      {detailRec && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Detail Rekomendasi Finansial
                  </span>
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {detailRec.ormawaName} • {detailRec.date}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailRec(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 text-xs sm:text-sm">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  {detailRec.category}
                </span>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {detailRec.title}
                </h2>
              </div>

              {/* Tag Program Kerja Terkait */}
              {detailRec.prokerTitle ? (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    Program Kerja Terkait:
                  </span>
                  <span className="text-xs font-bold text-slate-900 px-2.5 py-1 rounded-lg bg-white border border-slate-200 shadow-2xs truncate max-w-[260px]">
                    {detailRec.prokerTitle}
                  </span>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-[11px] text-slate-500 font-medium">
                  Catatan Umum / Non-Proker Khusus
                </div>
              )}

              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Uraian Evaluasi Finansial
                </span>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200/70">
                  {detailRec.content}
                </p>
              </div>

              {detailRec.impact && (
                <div className="p-4 rounded-xl bg-red-50/60 border border-red-200/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-red-900 font-bold text-xs">
                    <Target className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span>Arahan & Saran dari Komisi Keuangan:</span>
                  </div>
                  <p className="text-xs sm:text-sm text-red-800 leading-relaxed">
                    {detailRec.impact}
                  </p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-red-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">PIC Penelaah</span>
                    <span className="text-slate-800 font-bold">
                      {detailRec.author} <span className="text-slate-500 font-normal">({detailRec.authorRole || 'Komisi Keuangan'})</span>
                    </span>
                  </div>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md border w-fit ${getPriorityBadgeStyle(detailRec.priority)}`}>
                  Prioritas {detailRec.priority}
                </span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex flex-col sm:flex-row sm:items-start sm:items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Status:
                </span>
                {canManage ? (
                  <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
                    {[
                      { val: 'Menunggu Tindak Lanjut', label: 'Menunggu' },
                      { val: 'Sedang Berjalan', label: 'Sedang Berjalan' },
                      { val: 'Diterapkan', label: 'Diterapkan' }
                    ].map(st => {
                      const isActive = detailRec.status === st.val;
                      const sStyle = getStatusStyle(st.val);
                      return (
                        <button
                          key={st.val}
                          type="button"
                          onClick={() => handleSetStatus(detailRec.id, st.val)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                            isActive
                              ? `${sStyle.bg} ring-1 ring-black/5 font-black`
                              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${sStyle.dot}`} />
                          <span>{st.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusStyle(detailRec.status).bg}`}>
                    {detailRec.status}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDetailRec(null)}
                className="min-h-[38px] px-4 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer active:scale-95 text-xs transition self-end sm:self-auto"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Modal Catat Evaluasi Ormawa */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/60 shrink-0">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">Catat Evaluasi Anggaran Ormawa</h3>
                <p className="text-[11px] text-slate-500">Arahan atau catatan efisiensi untuk tindak lanjut ormawa</p>
              </div>
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)} 
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddRec} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs sm:text-sm flex-1">
                {/* Banner Akun Pengurus sebagai PIC */}
                <div className="p-3 rounded-xl bg-red-50/70 border border-red-200/70 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-red-800 block">
                        PIC Penelaah (Akun Pengurus)
                      </span>
                      <span className="text-xs font-bold text-slate-900 truncate block">
                        {currentUser?.name || 'Komisi Keuangan'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white text-red-700 border border-red-200 font-bold shrink-0">
                    {formatRoleName(currentUser?.role || 'komisi_keuangan')}
                  </span>
                </div>
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Target Ormawa</label>
                  <DropdownSelect
                    value={newRec.ormawaId}
                    onChange={(val) => setNewRec(prev => ({ ...prev, ormawaId: val, prokerId: '' }))}
                    options={ormawaFormOptions}
                    placeholder="Pilih Ormawa"
                    triggerClassName="min-h-[42px] h-10 py-2 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full"
                    contentClassName="w-full z-50 shadow-xl"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-800">Program Kerja (Proker BPH / Ormawa)</label>
                    <span className="text-[11px] text-slate-400">
                      {availableProkersForOrmawa.length > 0 ? `${availableProkersForOrmawa.length} proker tersedia` : 'Belum ada proker terdaftar'}
                    </span>
                  </div>
                  <DropdownSelect
                    value={newRec.prokerId}
                    onChange={(val) => {
                      const selectedP = availableProkersForOrmawa.find(p => p.id === val);
                      setNewRec(prev => ({ 
                        ...prev, 
                        prokerId: val,
                        title: (!prev.title || prev.title.startsWith('Evaluasi Anggaran ')) && selectedP 
                          ? `Evaluasi Anggaran ${selectedP.title}` 
                          : prev.title
                      }));
                    }}
                    options={prokerFormOptions}
                    placeholder="Pilih Program Kerja"
                    triggerClassName="min-h-[42px] h-10 py-2 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full font-medium"
                    contentClassName="w-full z-50 shadow-xl max-h-60"
                  />
                  {availableProkersForOrmawa.length === 0 && (
                    <p className="text-[11px] text-amber-600 mt-1">
                      Belum ada proker untuk ormawa ini yang dibuat oleh BPH. Anda tetap dapat mencatat evaluasi umum non-proker.
                    </p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Pokok Catatan / Topik</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Optimalisasi Pos Konsumsi Acara Seminar"
                    value={newRec.title}
                    onChange={(e) => setNewRec({ ...newRec, title: e.target.value })}
                    className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Kategori</label>
                    <DropdownSelect
                      value={newRec.category}
                      onChange={(val) => setNewRec(prev => ({ ...prev, category: val }))}
                      options={categoryOptions}
                      placeholder="Pilih Kategori"
                      triggerClassName="min-h-[42px] h-10 py-2 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full"
                      contentClassName="w-full z-50 shadow-xl"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Prioritas</label>
                    <DropdownSelect
                      value={newRec.priority}
                      onChange={(val) => setNewRec(prev => ({ ...prev, priority: val }))}
                      options={[
                        { value: 'Sedang', label: 'Sedang' },
                        { value: 'Penting', label: 'Penting' },
                        { value: 'Tinggi', label: 'Tinggi' }
                      ]}
                      placeholder="Pilih Prioritas"
                      triggerClassName="min-h-[42px] h-10 py-2 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full"
                      contentClassName="w-full z-50 shadow-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Uraian Evaluasi</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Tuliskan temuan atau poin telaah secara konstruktif..."
                    value={newRec.content}
                    onChange={(e) => setNewRec({ ...newRec, content: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 transition resize-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Arahan & Saran Komisi Keuangan</label>
                  <input
                    type="text"
                    placeholder="Langkah spesifik yang disarankan (opsional)"
                    value={newRec.impact}
                    onChange={(e) => setNewRec({ ...newRec, impact: e.target.value })}
                    className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/10 focus:border-red-500 transition"
                  />
                </div>
              </div>

              <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex flex-col-reverse sm:flex-row justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold hover:bg-slate-50 cursor-pointer active:scale-95 text-xs sm:text-sm transition flex items-center justify-center"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer active:scale-95 text-xs sm:text-sm transition shadow-2xs flex items-center justify-center"
                >
                  Simpan Catatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
