import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  Plus, 
  CheckCircle2, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  Calendar,
  Building2,
  FileText,
  AlertCircle,
  UserCheck,
  X,
  Check,
  TrendingUp,
  Tag
} from 'lucide-react';
import DropdownSelect from '@/components/ui/dropdown-select';

function getStatusStyle(status) {
  if (status.includes('Selesai') || status.includes('Tuntas')) {
    return {
      bg: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs hover:border-emerald-400',
      dot: 'bg-emerald-600',
      badge: 'bg-emerald-600 text-white'
    };
  }
  if (status.includes('Advokasi') || status.includes('Audiensi')) {
    return {
      bg: 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 shadow-2xs hover:border-amber-400',
      dot: 'bg-amber-600',
      badge: 'bg-amber-600 text-white'
    };
  }
  if (status.includes('Verifikasi') || status.includes('Diterima')) {
    return {
      bg: 'bg-sky-50 text-sky-900 border-sky-300 hover:bg-sky-100 shadow-2xs hover:border-sky-400',
      dot: 'bg-sky-600',
      badge: 'bg-sky-600 text-white'
    };
  }
  return {
    bg: 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200/80 shadow-2xs hover:border-slate-400',
    dot: 'bg-slate-500',
    badge: 'bg-slate-700 text-white'
  };
}

export default function KomisiAdvokasiView() {
  const { currentUser } = useStore(useShallow(state => ({
    currentUser: state.currentUser
  })));

  const canEdit = ['ketua', 'wakil', 'komisi_advokasi'].includes((currentUser?.role || '').toLowerCase());
  const [filterCategory, setFilterCategory] = useState('all');
  const [selectedStatusTab, setSelectedStatusTab] = useState('all');
  const [detailAsp, setDetailAsp] = useState(null);
  const [activeStatusDropdownId, setActiveStatusDropdownId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!activeStatusDropdownId) return;
    const handleClickOutside = () => setActiveStatusDropdownId(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [activeStatusDropdownId]);

  // Data Aspirasi & Advokasi
  const [aspirasiList, setAspirasiList] = useState([
    {
      id: 'asp-1',
      ticketNo: 'ADV-2026-001',
      title: 'Keluhan Kecepatan Wi-Fi & Fasilitas Stopkontak Lab Komputer 401',
      category: 'Fasilitas & Sarpras',
      date: '04 Okt 2026',
      status: 'Dalam Advokasi Dekanat',
      priority: 'Tinggi',
      summary: 'Mahasiswa prodi Informatika melaporkan seringnya diskoneksi jaringan saat praktikum mata kuliah Jaringan Komputer, serta keterbatasan colokan listrik untuk laptop.',
      actionTaken: 'Audiensi tahap 1 telah dilakukan bersama Wakil Dekan II dan Kepala Lab Komputer. Dijadwalkan pemasangan access point tambahan minggu depan.',
      targetDepartment: 'Laboratorium & Bagian Umum Fasilkom'
    },
    {
      id: 'asp-2',
      ticketNo: 'ADV-2026-002',
      title: 'Keterlambatan Input Nilai Praktikum Basis Data Semester Lalu',
      category: 'Akademik & Perkuliahan',
      date: '29 Sep 2026',
      status: 'Selesai & Tuntas',
      priority: 'Sedang',
      summary: 'Mahasiswa angkatan 2024 menyampaikan kendala nilai KHS belum terbit tepat waktu menjelang pengisian KRS semester baru.',
      actionTaken: 'Komisi Advokasi melayangkan surat konfirmasi resmi kepada Sekretaris Program Studi. Seluruh nilai telah disinkronkan ke SIAKAD.',
      targetDepartment: 'Program Studi Sistem Informasi'
    },
    {
      id: 'asp-3',
      ticketNo: 'ADV-2026-003',
      title: 'Permohonan Keringanan Batas Pembayaran Cicilan UKT Tahap 2',
      category: 'Finansial & Beasiswa',
      date: '02 Okt 2026',
      status: 'Diterima & Verifikasi Berkas',
      priority: 'Tinggi',
      summary: 'Perwakilan mahasiswa mengajukan perpanjangan batas akhir pembayaran SPP/BPP karena kendala pencairan beasiswa eksternal.',
      actionTaken: 'Mengumpulkan 12 berkas mahasiswa terdampak untuk diteruskan dalam nota dinas advokasi kolektif ke Biro Keuangan Universitas.',
      targetDepartment: 'Biro Keuangan UMB'
    }
  ]);

  const [formAsp, setFormAsp] = useState({
    title: '',
    category: 'Fasilitas & Sarpras',
    priority: 'Sedang',
    summary: '',
    targetDepartment: ''
  });

  const handleUpdateStatus = (id, newStatus) => {
    setAspirasiList(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, status: newStatus };
      }
      return item;
    }));
    if (detailAsp && detailAsp.id === id) {
      setDetailAsp(prev => ({ ...prev, status: newStatus }));
    }
    setActiveStatusDropdownId(null);
  };

  const handleSaveAsp = (e) => {
    e.preventDefault();
    if (!formAsp.title.trim() || !formAsp.summary.trim()) return;

    const newTicket = {
      id: `asp-${Date.now()}`,
      ticketNo: `ADV-2026-00${aspirasiList.length + 1}`,
      title: formAsp.title.trim(),
      category: formAsp.category,
      date: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'Menunggu Kajian DPM',
      priority: formAsp.priority,
      summary: formAsp.summary.trim(),
      actionTaken: 'Aspirasi telah dicatat dan masuk dalam agenda rapat kerja Komisi Advokasi.',
      targetDepartment: formAsp.targetDepartment.trim() || 'Dekanat Fasilkom'
    };

    setAspirasiList([newTicket, ...aspirasiList]);
    setDetailAsp(newTicket);
    setFormAsp({
      title: '',
      category: 'Fasilitas & Sarpras',
      priority: 'Sedang',
      summary: '',
      targetDepartment: ''
    });
    setIsModalOpen(false);
  };

  // Status Tab counts
  const totalCount = aspirasiList.length;
  const kajianCount = aspirasiList.filter(a => a.status === 'Menunggu Kajian DPM').length;
  const prosesCount = aspirasiList.filter(a => a.status.includes('Advokasi') || a.status.includes('Verifikasi')).length;
  const selesaiCount = aspirasiList.filter(a => a.status.includes('Selesai') || a.status.includes('Tuntas')).length;

  const statusTabs = [
    { id: 'all', label: 'Semua Isu', count: totalCount },
    { id: 'kajian', label: 'Menunggu Kajian', count: kajianCount },
    { id: 'proses', label: 'Dalam Advokasi', count: prosesCount },
    { id: 'selesai', label: 'Selesai & Tuntas', count: selesaiCount }
  ];

  // Filtering
  const filteredList = aspirasiList.filter(item => {
    // Category filter
    if (filterCategory !== 'all' && item.category !== filterCategory) {
      return false;
    }
    // Status tab filter
    if (selectedStatusTab === 'kajian' && item.status !== 'Menunggu Kajian DPM') {
      return false;
    }
    if (selectedStatusTab === 'proses' && !(item.status.includes('Advokasi') || item.status.includes('Verifikasi'))) {
      return false;
    }
    if (selectedStatusTab === 'selesai' && !(item.status.includes('Selesai') || item.status.includes('Tuntas'))) {
      return false;
    }
    return true;
  });

  const categoryDropdownOptions = useMemo(() => [
    { value: 'all', label: 'Semua Kategori', badge: String(aspirasiList.length) },
    { value: 'Fasilitas & Sarpras', label: 'Fasilitas & Sarpras', badge: String(aspirasiList.filter(a => a.category === 'Fasilitas & Sarpras').length) },
    { value: 'Akademik & Perkuliahan', label: 'Akademik & Perkuliahan', badge: String(aspirasiList.filter(a => a.category === 'Akademik & Perkuliahan').length) },
    { value: 'Finansial & Beasiswa', label: 'Finansial & Beasiswa', badge: String(aspirasiList.filter(a => a.category === 'Finansial & Beasiswa').length) }
  ], [aspirasiList]);

  const statusOptions = [
    'Menunggu Kajian DPM',
    'Diterima & Verifikasi Berkas',
    'Dalam Advokasi Dekanat',
    'Selesai & Tuntas'
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. Header Tenang & Terarah */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-slate-900" />
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Komisi Advokasi &amp; Kebijakan Kampus
              </p>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Kanal Aspirasi &amp; Advokasi Mahasiswa
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
              Pusat pencatatan dan pengawalan isu mahasiswa terkait fasilitas, akademik, dan finansial menuju dekanat.
            </p>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Catat Aspirasi Baru</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Ringkasan Kunci (3 Cards Seimbang) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-500">Total Aspirasi Masuk</span>
          <p className="text-2xl font-black text-slate-900 mt-2">{aspirasiList.length}</p>
          <span className="text-[11px] text-slate-400 mt-1">Periode aktif berjalan</span>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-500">Sedang Diaudiensikan</span>
          <p className="text-2xl font-black text-amber-600 mt-2">{prosesCount}</p>
          <span className="text-[11px] text-amber-700/80 font-medium mt-1">Tahap audiensi dekanat / biro</span>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-500">Tuntas Diselesaikan</span>
          <p className="text-2xl font-black text-emerald-600 mt-2">{selesaiCount}</p>
          <span className="text-[11px] text-emerald-700/80 font-medium mt-1">Solusi resmi terealisasi</span>
        </div>
      </div>

      {/* 3. EverDo Clean Section: Filter Pills, Sub-Tabs, Section Header & 3-Column Card Grid */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 sm:p-7 space-y-6">
        {/* Top Header Row with Filter Pills on Right */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Advokasi Kampus
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              Daftar Isu &amp; Tindak Lanjut
            </h2>
          </div>

          {/* Category Dropdown Filter */}
          <div className="w-full sm:w-60 md:w-64 shrink-0 self-start sm:self-center">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Filter Kategori
            </span>
            <DropdownSelect
              value={filterCategory}
              onChange={setFilterCategory}
              options={categoryDropdownOptions}
              placeholder="Semua Kategori"
              align="right"
              triggerClassName="min-h-[38px] h-9.5 py-1.5 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full font-bold text-slate-800 hover:bg-white transition"
              contentClassName="w-60 sm:w-64 z-50 shadow-xl"
            />
          </div>
        </div>

        {/* Sub-navigation Tabs with Counts */}
        <div className="flex items-center gap-4 sm:gap-6 border-b border-slate-100 overflow-x-auto pb-px">
          {statusTabs.map(tab => {
            const isActive = selectedStatusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedStatusTab(tab.id)}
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
              {filterCategory === 'all' 
                ? 'Semua Isu Aspirasi' 
                : `Kategori ${filterCategory}`}
            </h3>
            <span className="text-xs text-slate-400 font-medium">
              ({filteredList.length} item)
            </span>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold transition active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-slate-900" />
              <span>+ Tambah Aspirasi</span>
            </button>
          )}
        </div>

        {/* 3-Column Card Grid */}
        {filteredList.length === 0 ? (
          <div className="bg-slate-50/70 rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">Belum ada aspirasi untuk kriteria ini</p>
            <p className="text-xs text-slate-400">Pilih kategori atau status lain, atau catat laporan advokasi baru.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredList.map((asp) => {
              const statusStyle = getStatusStyle(asp.status);
              const isHighlighted = asp.priority === 'Tinggi' || detailAsp?.id === asp.id;

              return (
                <div
                  key={asp.id}
                  onClick={() => setDetailAsp(asp)}
                  className={`rounded-2xl p-5 sm:p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between group text-left relative ${
                    activeStatusDropdownId === asp.id ? 'z-30 ring-2 ring-slate-900/10' : 'z-1'
                  } ${
                    isHighlighted
                      ? 'bg-sky-50/70 border border-sky-200/90 shadow-2xs hover:shadow-xs hover:border-sky-300'
                      : 'bg-[#F8FAFC] border border-slate-200/70 hover:bg-white hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  {/* Top Row: Date & Ticket on left, Category tag on right */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-medium">
                        <span className={`font-mono font-bold text-[11px] ${isHighlighted ? 'text-sky-900' : 'text-slate-600'}`}>
                          {asp.ticketNo}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className={`text-[11px] ${isHighlighted ? 'text-sky-700/80' : 'text-slate-400'}`}>
                          {asp.date}
                        </span>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isHighlighted
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-200/80 text-slate-700'
                      }`}>
                        {asp.category.split('&')[0].trim()}
                      </span>
                    </div>

                    {/* Title */}
                    <h4 className={`text-base font-bold leading-snug line-clamp-2 mt-3.5 mb-2 transition-colors ${
                      isHighlighted ? 'text-sky-950' : 'text-slate-900 group-hover:text-sky-600'
                    }`}>
                      {asp.title}
                    </h4>

                    {/* Excerpt */}
                    <p className={`text-xs sm:text-sm leading-relaxed line-clamp-3 ${
                      isHighlighted ? 'text-sky-900/80' : 'text-slate-500'
                    }`}>
                      {asp.summary}
                    </p>
                  </div>

                  {/* Card Footer: Sasaran Unit & Interactive Status Button */}
                  <div className={`mt-5 pt-3.5 border-t flex items-center justify-between gap-3 text-xs ${
                    isHighlighted ? 'border-sky-200/70' : 'border-slate-200/70'
                  }`}>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Building2 className={`w-3.5 h-3.5 shrink-0 ${isHighlighted ? 'text-sky-700' : 'text-slate-400'}`} />
                      <span className={`truncate text-[11px] font-medium ${isHighlighted ? 'text-sky-800' : 'text-slate-500'}`}>
                        <strong className={isHighlighted ? 'text-sky-950' : 'text-slate-700'}>{asp.targetDepartment}</strong>
                      </span>
                    </div>

                    {/* Button Status Interaktif dengan Dropdown Pilihan Status */}
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (canEdit) {
                            setActiveStatusDropdownId(prev => (prev === asp.id ? null : asp.id));
                          }
                        }}
                        title={canEdit ? "Klik untuk mengubah status advokasi" : undefined}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all duration-150 ${
                          canEdit 
                            ? 'cursor-pointer active:scale-95 hover:shadow-xs group/btn' 
                            : 'cursor-default'
                        } ${statusStyle.bg}`}
                      >
                        <span className={`w-2 h-2 rounded-full shrink-0 ${statusStyle.dot}`} />
                        <span className="leading-none">{asp.status}</span>
                        {canEdit && (
                          <ChevronDown className={`w-3.5 h-3.5 shrink-0 opacity-70 group-hover/btn:opacity-100 transition-transform duration-150 ${
                            activeStatusDropdownId === asp.id ? 'rotate-180' : ''
                          }`} />
                        )}
                      </button>

                      {/* Dropdown Popover Pilihan Status */}
                      {canEdit && activeStatusDropdownId === asp.id && (
                        <div 
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 bottom-full mb-1.5 w-56 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-1.5 z-40 animate-in fade-in zoom-in-95 duration-150"
                        >
                          <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                            Pilih Status Advokasi
                          </div>
                          <div className="p-1 space-y-0.5">
                            {statusOptions.map((st) => {
                              const isCurrent = asp.status === st;
                              const optStyle = getStatusStyle(st);
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleUpdateStatus(asp.id, st)}
                                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition text-left cursor-pointer ${
                                    isCurrent 
                                      ? 'bg-slate-100 text-slate-900 font-extrabold' 
                                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className={`w-2 h-2 rounded-full ${optStyle.dot}`} />
                                    <span>{st}</span>
                                  </div>
                                  {isCurrent && <Check className="w-3.5 h-3.5 text-slate-800" />}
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

      {/* 4. Detail Modal (Progressive Disclosure - Anti-Fatigue) */}
      {detailAsp && (
        <div 
          onClick={() => setDetailAsp(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150"
          >
            {/* Header Modal */}
            <div className="flex items-center justify-between p-5 sm:p-6 border-b border-slate-100 bg-slate-50/70 shrink-0">
              <div>
                <div className="flex items-center gap-2 text-xs mb-1">
                  <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 text-[11px]">
                    {detailAsp.ticketNo}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-500 font-medium">{detailAsp.date}</span>
                </div>
                <h3 className="font-extrabold text-slate-900 text-base sm:text-lg leading-snug">
                  {detailAsp.title}
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setDetailAsp(null)} 
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer text-sm font-bold shrink-0"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm flex-1">
              {/* Badges Row */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  {detailAsp.category}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                  detailAsp.priority === 'Tinggi' 
                    ? 'bg-rose-50 text-rose-700 border-rose-200' 
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}>
                  Prioritas {detailAsp.priority}
                </span>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${getStatusStyle(detailAsp.status).bg}`}>
                  <span className={`w-2 h-2 rounded-full ${getStatusStyle(detailAsp.status).dot}`} />
                  <span>{detailAsp.status}</span>
                </span>
              </div>

              {/* Uraian Masalah */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Uraian Masalah &amp; Laporan Mahasiswa
                </span>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 leading-relaxed text-xs sm:text-sm">
                  {detailAsp.summary}
                </div>
              </div>

              {/* Langkah Advokasi DPM */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Langkah Advokasi &amp; Tindak Lanjut DPM
                </span>
                <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-100 text-slate-800 leading-relaxed text-xs sm:text-sm">
                  {detailAsp.actionTaken}
                </div>
              </div>

              {/* Sasaran Unit */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Unit / Bagian Sasaran</span>
                <span className="font-bold text-slate-900">{detailAsp.targetDepartment}</span>
              </div>

              {/* Status Selector in Modal */}
              {canEdit && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Ubah Status Pengawalan Isu
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {statusOptions.map((st) => {
                      const isCurrent = detailAsp.status === st;
                      const optStyle = getStatusStyle(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleUpdateStatus(detailAsp.id, st)}
                          className={`p-2.5 rounded-xl text-xs font-bold border text-left flex items-center gap-2 transition cursor-pointer ${
                            isCurrent
                              ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full shrink-0 ${isCurrent ? 'bg-white' : optStyle.dot}`} />
                          <span className="truncate">{st}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setDetailAsp(null)}
                className="min-h-[40px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer active:scale-95 text-xs sm:text-sm transition shadow-2xs"
              >
                Tutup Rincian
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Modal Input Aspirasi Baru */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/60 shrink-0">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">Catat Aspirasi Mahasiswa</h3>
                <p className="text-[11px] text-slate-500">Input ringkas untuk pengawalan oleh Komisi Advokasi</p>
              </div>
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)} 
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAsp} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs sm:text-sm flex-1">
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Judul Pokok Aspirasi</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kendala Sinyal Wi-Fi di Gedung D"
                    value={formAsp.title}
                    onChange={(e) => setFormAsp({ ...formAsp, title: e.target.value })}
                    className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Kategori</label>
                    <DropdownSelect
                      value={formAsp.category}
                      onChange={(val) => setFormAsp(prev => ({ ...prev, category: val }))}
                      options={[
                        { value: 'Fasilitas & Sarpras', label: 'Fasilitas & Sarpras' },
                        { value: 'Akademik & Perkuliahan', label: 'Akademik & Perkuliahan' },
                        { value: 'Finansial & Beasiswa', label: 'Finansial & Beasiswa' },
                        { value: 'Pelayanan Kampus', label: 'Pelayanan Kampus' }
                      ]}
                      placeholder="Pilih Kategori"
                      triggerClassName="min-h-[42px] h-10 py-2 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full"
                      contentClassName="w-full z-50 shadow-xl"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Prioritas Tindak Lanjut</label>
                    <DropdownSelect
                      value={formAsp.priority}
                      onChange={(val) => setFormAsp(prev => ({ ...prev, priority: val }))}
                      options={[
                        { value: 'Sedang', label: 'Sedang' },
                        { value: 'Tinggi', label: 'Tinggi' },
                        { value: 'Mendesak', label: 'Mendesak' }
                      ]}
                      placeholder="Pilih Prioritas"
                      triggerClassName="min-h-[42px] h-10 py-2 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full"
                      contentClassName="w-full z-50 shadow-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Uraian Masalah &amp; Fakta Lapangan</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Tuliskan intisari masalah secara objektif..."
                    value={formAsp.summary}
                    onChange={(e) => setFormAsp({ ...formAsp, summary: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition resize-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Unit / Bagian Sasaran</label>
                  <input
                    type="text"
                    placeholder="Contoh: Dekanat Fasilkom / Bagian Laboratorium"
                    value={formAsp.targetDepartment}
                    onChange={(e) => setFormAsp({ ...formAsp, targetDepartment: e.target.value })}
                    className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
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
                  Simpan Aspirasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
