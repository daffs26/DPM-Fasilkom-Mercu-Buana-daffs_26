import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';
import { getHoliday } from '@/data/holidays';
import { formatDateIndo } from '@/utils/formatters';
import DropdownSelect from '@/components/ui/dropdown-select';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

const WEEKDAYS = [
  { short: 'Sen', full: 'Senin' },
  { short: 'Sel', full: 'Selasa' },
  { short: 'Rab', full: 'Rabu' },
  { short: 'Kam', full: 'Kamis' },
  { short: 'Jum', full: 'Jumat' },
  { short: 'Sab', full: 'Sabtu' },
  { short: 'Min', full: 'Minggu' },
];

const ITEMS_PER_PAGE = 5;

// Pemetaan warna identitas resmi ormawa DPM FASILKOM UMB
const ORMAWA_CALENDAR_COLORS = {
  dpm: {
    bar: '#DC2626', // Merah Resmi DPM FASILKOM
    name: 'DPM FASILKOM',
    shortName: 'DPM'
  },
  bem: {
    bar: '#0284C7', // Biru Muda Resmi BEM FASILKOM
    name: 'BEM FASILKOM',
    shortName: 'BEM'
  },
  himti: {
    bar: '#172554', // Biru Dongker Resmi HIMTI
    name: 'HIMTI UMB',
    shortName: 'HIMTI'
  },
  himsisfo: {
    bar: '#9A7B56', // Krem Resmi HIMSISFO
    name: 'HIMSISFO UMB',
    shortName: 'HIMSISFO'
  }
};

// Data demonstrasi kegiatan ormawa jika store masih kosong
const FALLBACK_EVENTS = [
  {
    id: 'fb-1',
    title: 'Startups & Technopreneurship Bootcamp Fasilkom',
    ormawaId: 'bem',
    startDate: '2026-10-18',
    endDate: '2026-10-18',
    time: '09:00 WIB',
    location: 'Auditorium Gedung Teater Lt. 3, Kampus Meruya',
    tag: 'Free / Kas',
    description: 'Pelatihan intensif pengembangan ide startup teknologi, validasi pasar, dan penyusunan pitch deck mahasiswa Fakultas Ilmu Komputer.',
    status: 'disetujui'
  },
  {
    id: 'fb-2',
    title: 'Cloud Architecture & Kubernetes Workshop',
    ormawaId: 'himti',
    startDate: '2026-10-24',
    endDate: '2026-10-24',
    time: '13:00 WIB',
    location: 'Lab Riset Rekayasa Perangkat Lunak, Fasilkom',
    tag: 'Kas Ormawa',
    description: 'Hands-on deployment arsitektur microservices berbasis container menggunakan Google Kubernetes Engine dan CI/CD automation.',
    status: 'disetujui'
  },
  {
    id: 'fb-3',
    title: 'Design System & UI/UX Masterclass with Figma',
    ormawaId: 'himsisfo',
    startDate: '2026-10-28',
    endDate: '2026-10-28',
    time: '10:00 WIB',
    location: 'Ruang Seminar Fasilkom B-201',
    tag: 'Free',
    description: 'Penyusunan standar antarmuka enterprise, tokenisasi warna, varian komponen atomik, dan prototipe interaktif modern.',
    status: 'disetujui'
  },
  {
    id: 'fb-4',
    title: 'Sidang Pleno Evaluasi Kinerja Ormawa Tengah Periode',
    ormawaId: 'dpm',
    startDate: '2026-11-05',
    endDate: '2026-11-05',
    time: '13:30 WIB',
    location: 'Ruang Rapat Pimpinan DPM FASILKOM',
    tag: 'DPM Resmi',
    description: 'Agenda pengawasan triwulanan kepatuhan regulasi, pelaporan serapan pagu anggaran kas, dan evaluasi capaian target organisasi.',
    status: 'disetujui'
  },
  {
    id: 'fb-5',
    title: 'Fasilkom Cyber Security Challenge & Capture The Flag (CTF)',
    ormawaId: 'himti',
    startDate: '2026-11-12',
    endDate: '2026-11-13',
    time: '08:30 WIB',
    location: 'Lab Jaringan & Keamanan Sistem Komputer',
    tag: 'Kas Ormawa',
    description: 'Kompetisi peretasan etis, kriptografi, reverse engineering, dan forensik digital terbuka bagi seluruh mahasiswa Fasilkom.',
    status: 'disetujui'
  },
  {
    id: 'fb-6',
    title: 'National Seminar: Artificial Intelligence in Modern Healthcare',
    ormawaId: 'bem',
    startDate: '2026-11-20',
    endDate: '2026-11-20',
    time: '09:00 WIB',
    location: 'Auditorium Utama Universitas Mercu Buana',
    tag: 'Free / Kas',
    description: 'Diskusi panel pemanfaatan Large Multimodal Models untuk diagnosis medis bersama pakar industri teknologi dan akademisi.',
    status: 'disetujui'
  }
];

const FALLBACK_PAST_EVENTS = [
  {
    id: 'past-1',
    title: 'Latihan Keterampilan Manajemen Mahasiswa (LKMM-TD)',
    description: 'Pelatihan kepemimpinan dan manajemen organisasi bagi fungsionaris baru ormawa.',
    date: '15 Sep 2026'
  },
  {
    id: 'past-2',
    title: 'Webinar Karier IT: Software Engineering Roadmap',
    description: 'Bimbingan persiapan portofolio dan standar rekrutmen engineer di tech company.',
    date: '28 Agu 2026'
  }
];

export default function KalenderView({ onOpenAddProker: _onOpenAddProker, onReviewProposal, onDateChange }) {
  const { prokers, ormawas } = useStore(useShallow(state => ({
    prokers: state.prokers,
    ormawas: state.ormawas
  })));

  const today = new Date();
  const todayISO = today.toISOString().split('T')[0];

  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrmawaFilter, setSelectedOrmawaFilter] = useState('all');
  const [isCollisionExpanded, setIsCollisionExpanded] = useState(false);
  const [isDateFiltered, setIsDateFiltered] = useState(false);

  // Gabungkan proker dari store dengan demo proker jika store masih kosong
  const allEvents = useMemo(() => {
    if (prokers && prokers.length > 0) {
      return prokers;
    }
    return FALLBACK_EVENTS;
  }, [prokers]);

  useEffect(() => {
    onDateChange?.(selectedDate);
  }, [selectedDate, onDateChange]);

  // Deteksi jadwal bentrok antar ormawa untuk keperluan koordinasi pengurus
  const collisions = useMemo(() => {
    const result = [];
    allEvents.forEach((p1, idx) => {
      allEvents.slice(idx + 1).forEach((p2) => {
        if (p1.startDate === p2.startDate || (p1.startDate <= p2.endDate && p1.endDate >= p2.startDate)) {
          result.push({ p1, p2, date: p1.startDate });
        }
      });
    });
    return result;
  }, [allEvents]);

  // Navigasi Bulan
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
    setCurrentPage(1);
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
    setCurrentPage(1);
  };

  // Navigasi ke Hari Ini
  const handleGoToToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    setSelectedDate(todayISO);
    setIsDateFiltered(false);
    setCurrentPage(1);
  };

  // Kalkulasi hari-hari kalender (Dimulai dari Senin)
  const calendarDays = useMemo(() => {
    const rawFirstDay = new Date(currentYear, currentMonth, 1).getDay();
    const firstDayIndex = (rawFirstDay + 6) % 7;

    const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();
    const days = [];

    // Hari dari bulan sebelumnya
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        day: d,
        dateStr,
        isCurrentMonth: false,
        holiday: getHoliday(dateStr)
      });
    }

    // Hari dari bulan berjalan
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        day: d,
        dateStr,
        isCurrentMonth: true,
        holiday: getHoliday(dateStr)
      });
    }

    // Hari dari bulan berikutnya
    const remainingSlots = (7 - (days.length % 7)) % 7;
    for (let d = 1; d <= remainingSlots; d++) {
      const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
      const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
      const dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        day: d,
        dateStr,
        isCurrentMonth: false,
        holiday: getHoliday(dateStr)
      });
    }

    return days;
  }, [currentYear, currentMonth]);

  // Set tanggal yang memiliki acara
  const eventDatesSet = useMemo(() => {
    const set = new Set();
    allEvents.forEach(e => {
      if (e.startDate) set.add(e.startDate);
      if (e.endDate && e.endDate !== e.startDate) {
        const start = new Date(e.startDate);
        const end = new Date(e.endDate);
        const curr = new Date(start);
        while (curr <= end) {
          set.add(curr.toISOString().split('T')[0]);
          curr.setDate(curr.getDate() + 1);
        }
      }
    });
    return set;
  }, [allEvents]);

  // Pisahkan Upcoming Events vs Past Events
  const { upcomingEvents, pastEvents } = useMemo(() => {
    const upcoming = [];
    const past = [];

    allEvents.forEach(e => {
      const targetDate = e.endDate || e.startDate || todayISO;
      if (targetDate >= todayISO) {
        upcoming.push(e);
      } else {
        past.push(e);
      }
    });

    upcoming.sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
    past.sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

    return { upcomingEvents: upcoming, pastEvents: past };
  }, [allEvents, todayISO]);

  // Filter Upcoming Events berdasarkan ormawa dan tanggal
  const filteredUpcomingEvents = useMemo(() => {
    let list = upcomingEvents;

    if (selectedOrmawaFilter !== 'all') {
      list = list.filter(e => e.ormawaId === selectedOrmawaFilter);
    }

    if (isDateFiltered && selectedDate) {
      list = list.filter(e => e.startDate === selectedDate || (e.startDate <= selectedDate && e.endDate >= selectedDate));
    }

    return list;
  }, [upcomingEvents, selectedOrmawaFilter, isDateFiltered, selectedDate]);

  // Pagination untuk Upcoming Events
  const totalPages = Math.max(1, Math.ceil(filteredUpcomingEvents.length / ITEMS_PER_PAGE));
  const currentEventsOnPage = useMemo(() => {
    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredUpcomingEvents.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredUpcomingEvents, currentPage]);

  const handleDateClick = (dateStr) => {
    setSelectedDate(dateStr);
    setIsDateFiltered(true);
    setCurrentPage(1);
  };

  const getOrmawaInfo = (rawOrmawaId) => {
    const raw = (rawOrmawaId || '').toLowerCase().trim();
    let key = raw;
    if (raw.includes('dpm')) key = 'dpm';
    else if (raw.includes('bem')) key = 'bem';
    else if (raw.includes('himsisfo')) key = 'himsisfo';
    else if (raw.includes('himti')) key = 'himti';

    const preset = ORMAWA_CALENDAR_COLORS[key];
    const found = ormawas.find(o => o.id?.toLowerCase() === key || o.id?.toLowerCase() === raw);

    if (preset) {
      return {
        ...(found || {}),
        name: found?.name || preset.name,
        shortName: found?.shortName || preset.shortName,
        barColor: preset.bar,
        color: {
          ...(found?.color || {}),
          primary: preset.bar
        }
      };
    }

    const fallbackColor = found?.color?.primary || '#DC2626';
    return {
      ...(found || {}),
      name: (found?.name || rawOrmawaId || 'Ormawa').toUpperCase(),
      shortName: (found?.shortName || rawOrmawaId || 'Ormawa').toUpperCase(),
      barColor: fallbackColor,
      color: { ...(found?.color || {}), primary: fallbackColor }
    };
  };

  const ormawaOptions = useMemo(() => [
    { value: 'all', label: 'Seluruh Ormawa' },
    ...ormawas.map(o => ({ value: o.id, label: o.shortName || o.name }))
  ], [ormawas]);

  return (
    <div className="space-y-4">
      {/* Banner Deteksi Jadwal Bentrok Khusus Pengurus */}
      {collisions.length > 0 ? (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-start justify-between gap-3 text-amber-900 shadow-2xs transition-all">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-xs text-amber-800 truncate">
                  {collisions.length} Jadwal Bentrok Terdeteksi
                </h4>
                <span className="text-[10px] font-bold bg-amber-200/70 text-amber-900 px-2 py-0.5 rounded-full">
                  Perlu Koordinasi Ruangan
                </span>
              </div>
              {isCollisionExpanded && (
                <p className="text-[11px] text-amber-700 mt-1 leading-relaxed">
                  Terdapat program kerja ormawa yang dijadwalkan pada hari yang sama. Harap lakukan koordinasi fasilitas ruangan dan peserta.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsCollisionExpanded(!isCollisionExpanded)}
            className="flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:text-amber-950 px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 transition cursor-pointer"
          >
            {isCollisionExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{isCollisionExpanded ? 'Tutup' : 'Detail'}</span>
          </button>
        </div>
      ) : null}

      {/* Kontainer Kalender Utama 2-Kolom Sesuai Konsep Website Pengunjung */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-soft overflow-hidden">
        <div className="flex flex-col lg:flex-row items-stretch">
          
          {/* ======================================================== */}
          {/* KOLOM KIRI: KALENDER UTAMA LEBIH BESAR & PAST EVENTS */}
          {/* ======================================================== */}
          <div className="w-full lg:w-[480px] xl:w-[540px] p-6 sm:p-8 xl:p-9 border-b lg:border-b-0 lg:border-r border-slate-100 flex flex-col justify-between shrink-0">
            <div>
              {/* Header Kalender: Bulan Lebih Besar & Navigasi Panah */}
              <div className="flex items-center justify-between gap-3 mb-6 sm:mb-8">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {MONTH_NAMES[currentMonth]}
                  </h3>
                  <span className="text-xl sm:text-2xl font-light text-slate-400">
                    {currentYear}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-slate-900 transition shadow-2xs cursor-pointer"
                    title="Bulan Sebelumnya"
                    aria-label="Bulan Sebelumnya"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-slate-900 transition shadow-2xs cursor-pointer"
                    title="Bulan Berikutnya"
                    aria-label="Bulan Berikutnya"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Header Nama Hari (Sen - Min) */}
              <div className="grid grid-cols-7 text-center mb-3">
                {WEEKDAYS.map((wd, i) => (
                  <div key={i} className="text-xs sm:text-sm font-bold text-slate-400 py-1.5 sm:py-2">
                    {wd.short}
                  </div>
                ))}
              </div>

              {/* Grid Tanggal Kalender yang Lebih Besar */}
              <div className="grid grid-cols-7 gap-y-2.5 sm:gap-y-3.5 text-center">
                {calendarDays.map((cd, idx) => {
                  const isSelected = cd.dateStr === selectedDate;
                  const isToday = cd.dateStr === todayISO;
                  const hasEvent = eventDatesSet.has(cd.dateStr);
                  const isHoliday = Boolean(cd.holiday);

                  return (
                    <div key={idx} className="flex flex-col items-center justify-center py-0.5">
                      <button
                        type="button"
                        onClick={() => handleDateClick(cd.dateStr)}
                        className={`w-9 h-9 sm:w-11 sm:h-11 rounded-2xl flex flex-col items-center justify-center relative transition font-bold cursor-pointer ${
                          isSelected
                            ? 'bg-red-600 text-white font-black shadow-lg shadow-red-200/90 scale-105'
                            : isToday
                            ? 'text-red-600 font-black bg-red-50 hover:bg-red-100 border border-red-200/80'
                            : cd.isCurrentMonth
                            ? 'text-slate-800 hover:bg-slate-100/80 text-xs sm:text-sm'
                            : 'text-slate-300 hover:text-slate-400 hover:bg-slate-50 text-xs sm:text-sm'
                        }`}
                        title={cd.holiday ? `${cd.day}: ${cd.holiday.name}` : undefined}
                      >
                        <span className="leading-none text-xs sm:text-sm">
                          {cd.day}
                        </span>

                        {/* Indikator titik kegiatan atau hari libur */}
                        {hasEvent ? (
                          <span
                            className={`w-1.5 h-1.5 rounded-full absolute bottom-1 sm:bottom-1.5 ${
                              isSelected ? 'bg-white' : 'bg-red-600'
                            }`}
                          />
                        ) : isHoliday ? (
                          <span
                            className={`w-1.5 h-1.5 rounded-full absolute bottom-1 sm:bottom-1.5 ${
                              isSelected ? 'bg-white' : 'bg-amber-400'
                            }`}
                          />
                        ) : null}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Tombol kembali ke Hari Ini */}
              {(selectedDate !== todayISO || currentMonth !== today.getMonth() || currentYear !== today.getFullYear()) && (
                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400 text-[11px]">
                    Dipilih: <strong className="text-slate-700">{formatDateIndo(selectedDate, { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleGoToToday}
                    className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
                  >
                    Hari Ini
                  </button>
                </div>
              )}
            </div>

            {/* Bagian Past Event */}
            <div className="mt-8 pt-6 border-t border-slate-100">
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight mb-3.5">
                Past Event
              </h4>

              <div className="space-y-3.5">
                {(pastEvents.length > 0 ? pastEvents.slice(0, 2) : FALLBACK_PAST_EVENTS).map((pe, pIdx) => {
                  const eventDateStr = pe.endDate || pe.startDate || pe.date;
                  return (
                    <div key={pe.id || pIdx} className="group">
                      <h5
                        onClick={() => onReviewProposal?.(pe)}
                        className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline cursor-pointer leading-snug line-clamp-1 transition-colors"
                      >
                        {pe.title}
                      </h5>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                        {pe.description || 'Program kerja telah selesai dilaksanakan oleh ormawa.'}
                      </p>
                      <span className="text-[10px] text-slate-400 font-medium mt-1 block">
                        {typeof eventDateStr === 'string' && eventDateStr.includes('-')
                          ? formatDateIndo(eventDateStr, { day: 'numeric', month: 'short', year: 'numeric' })
                          : eventDateStr}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* KOLOM KANAN: UPCOMING EVENTS & AKSI PENGURUS */}
          {/* ======================================================== */}
          <div className="flex-1 p-5 sm:p-6 lg:p-7 flex flex-col justify-between min-w-0 bg-slate-50/40">
            <div>
              {/* Header Kolom Kanan: Title, Filter Ormawa & Tombol Ajukan */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 sm:pb-5 border-b border-slate-200/70">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-800 tracking-tight">
                    Upcoming Event
                  </h3>
                  {isDateFiltered && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-100">
                      <span>{formatDateIndo(selectedDate, { day: 'numeric', month: 'short' })}</span>
                      <button
                        type="button"
                        onClick={() => setIsDateFiltered(false)}
                        className="hover:text-red-900 p-0.5 rounded-full"
                        title="Tampilkan Semua Tanggal"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end">
                  <div className="w-44 sm:w-48">
                    <DropdownSelect
                      value={selectedOrmawaFilter}
                      onChange={(val) => {
                        setSelectedOrmawaFilter(val);
                        setCurrentPage(1);
                      }}
                      options={ormawaOptions}
                      placeholder="Pilih Ormawa"
                      triggerClassName="py-1.5 px-3 rounded-xl text-xs font-bold bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-2xs"
                      contentClassName="w-48 sm:w-56 z-50 shadow-xl"
                    />
                  </div>
                </div>
              </div>

              {/* Daftar Event Mendatang */}
              <div className="py-1 divide-y divide-slate-100">
                {currentEventsOnPage.length > 0 ? (
                  currentEventsOnPage.map((event) => {
                    const ormawa = getOrmawaInfo(event.ormawaId || event.creatorOrmawaId || event.ormawa);
                    const barColor = ormawa.barColor || '#DC2626';
                    
                    let dayNum = '1';
                    let monthShort = 'Bln';
                    if (event.startDate && event.startDate.includes('-')) {
                      const parts = event.startDate.split('-').map(Number);
                      if (parts.length === 3) {
                        dayNum = String(parts[2]);
                        monthShort = MONTH_NAMES_SHORT[parts[1] - 1] || 'Bln';
                      }
                    }

                    const timeDisplay = event.time || '09:00 WIB';
                    const tagDisplay = event.tag || ormawa.shortName || 'Ormawa';
                    const locationDisplay = event.location || 'Fakultas Ilmu Komputer, Kampus Meruya';

                    return (
                      <div
                        key={event.id}
                        className="py-3.5 sm:py-4 px-2 sm:px-3 flex items-start gap-2.5 sm:gap-3.5 group transition-colors hover:bg-white rounded-2xl border border-transparent hover:border-slate-200/70"
                      >
                        {/* Sub-kolom Kiri: Tanggal, Waktu & Tag/Biaya */}
                        <div className="w-14 sm:w-16 shrink-0 text-left">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                            {dayNum} {monthShort}
                          </div>
                          <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 mt-0.5">
                            {timeDisplay}
                          </div>
                          <div 
                            className="text-[10px] sm:text-[11px] font-bold mt-1 truncate"
                            style={{ color: barColor }}
                          >
                            {tagDisplay}
                          </div>
                        </div>

                        {/* Garis Aksen Vertikal Sesuai Warna Ormawa */}
                        <div
                          className="w-[3px] min-h-[38px] self-stretch rounded-full shrink-0 mx-1 sm:mx-1.5 transition-colors"
                          style={{ backgroundColor: barColor }}
                        />

                        {/* Sub-kolom Tengah: Lokasi/Ormawa, Judul & Deskripsi */}
                        <div className="flex-1 min-w-0 pr-1.5">
                          <div className="text-[10px] font-semibold text-slate-400 truncate mb-0.5">
                            {ormawa.name} • {locationDisplay}
                          </div>
                          <h4
                            onClick={() => onReviewProposal?.(event)}
                            className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug hover:opacity-80 transition cursor-pointer line-clamp-1"
                          >
                            {event.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed font-normal">
                            {event.description || 'Program kerja resmi organisasi mahasiswa Fakultas Ilmu Komputer Universitas Mercu Buana.'}
                          </p>
                        </div>

                        {/* Sub-kolom Kanan: Tombol Detail / Review Proposal */}
                        <div className="shrink-0 self-center">
                          <button
                            type="button"
                            onClick={() => onReviewProposal?.(event)}
                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center justify-center transition cursor-pointer shadow-2xs group-hover:scale-105"
                            style={{ color: barColor }}
                            title="Buka Detail Program Kerja"
                            aria-label={`Buka detail ${event.title}`}
                          >
                            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-12 text-center">
                    <div className="w-10 h-10 rounded-2xl bg-white text-slate-400 flex items-center justify-center mx-auto mb-2.5 border border-slate-200/80 shadow-2xs">
                      <CalendarIcon className="w-5 h-5 stroke-[1.5]" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800">
                      Tidak Ada Kegiatan Pada Filter Ini
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 max-w-xs mx-auto leading-relaxed">
                      {isDateFiltered 
                        ? `Tidak ada agenda kegiatan di tanggal ${formatDateIndo(selectedDate)}. Anda dapat mereset filter.`
                        : 'Belum ada agenda kegiatan mendatang yang terdaftar.'}
                    </p>
                    {isDateFiltered && (
                      <button
                        type="button"
                        onClick={() => setIsDateFiltered(false)}
                        className="mt-3 px-3 py-1 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs border border-slate-200 transition cursor-pointer"
                      >
                        Tampilkan Semua Tanggal
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Paginasi Bawah */}
            {totalPages > 1 && (
              <div className="pt-4 border-t border-slate-200/70 flex items-center justify-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  className="px-2 py-0.5 text-xs font-bold text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                >
                  &lt; Prev
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                  const isActive = pageNum === currentPage;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full text-xs font-bold flex items-center justify-center transition cursor-pointer ${
                        isActive
                          ? 'bg-red-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  className="px-2 py-0.5 text-xs font-bold text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                >
                  Next &gt;
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}