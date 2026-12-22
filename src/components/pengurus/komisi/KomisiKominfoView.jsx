import React, { useState, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  Calendar, 
  Palette, 
  Camera, 
  Plus, 
  CheckCircle2, 
  ExternalLink,
  UploadCloud,
  X,
  Play,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import DatePickerDropdown from '@/components/ui/date-picker-dropdown';
import { formatDateIndo } from '@/utils/formatters';

const TOOL_OPTIONS = [
  { value: 'Figma', label: 'Figma' },
  { value: 'Canva', label: 'Canva' },
  { value: 'CapCut', label: 'CapCut' },
  { value: 'Adobe Photoshop', label: 'Photoshop' }
];

export default function KomisiKominfoView() {
  const { currentUser } = useStore(useShallow(state => ({
    currentUser: state.currentUser
  })));

  const canEdit = ['ketua', 'wakil', 'komisi_kominfo'].includes((currentUser?.role || '').toLowerCase());
  const [activeTab, setActiveTab] = useState('konten'); // 'konten' | 'desain' | 'mediapartner'

  // 1. Data Jadwal Konten
  const [contentSchedules, setContentSchedules] = useState([]);
  // 2. Data Progress Desain Media & Sosmed
  const [designTasks, setDesignTasks] = useState([]);
  // 3. Bukti Kehadiran & Liputan Media Partner
  const [mediaPartnerNotes, setMediaPartnerNotes] = useState([]);

  // Progressive Disclosure State for Konten Cards
  const [expandedContentId, setExpandedContentId] = useState(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Input states
  const [formKonten, setFormKonten] = useState({ title: '', platform: 'Instagram Feed', publishDate: '', pic: '', copywriting: '' });
  const [formDesain, setFormDesain] = useState({ title: '', format: 'Figma', designer: '', deadline: '', linkFigma: '' });
  const [formMP, setFormMP] = useState({ 
    eventTitle: '', 
    eventDate: '', 
    location: '', 
    repsAttended: '', 
    coverageNote: '', 
    documentationLink: '',
    mediaFiles: []
  });

  // Upload & Lightbox state
  const mediaInputRef = useRef(null);
  const [uploadError, setUploadError] = useState('');
  const [previewMedia, setPreviewMedia] = useState(null);

  const MAX_SECTION_BYTES = 10 * 1024 * 1024; // 10 MB

  const handleMediaUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadError('');

    const currentTotalBytes = (formMP.mediaFiles || []).reduce((acc, m) => acc + (m.sizeBytes || 0), 0);
    let accumulatedBytes = currentTotalBytes;
    const validFiles = [];

    for (const file of files) {
      const isVid = file.type.startsWith('video/');
      const isImg = file.type.startsWith('image/');

      if (!isVid && !isImg) {
        setUploadError(`Berkas "${file.name}" tidak didukung. Harap unggah foto (JPG, PNG, WebP) atau video (MP4, WebM).`);
        return;
      }

      if (accumulatedBytes + file.size > MAX_SECTION_BYTES) {
        setUploadError(`Total berkas melebihi batas 10 MB.`);
        return;
      }

      accumulatedBytes += file.size;
      validFiles.push(file);
    }

    validFiles.forEach(file => {
      const isVid = file.type.startsWith('video/');
      const sizeInKb = Math.round(file.size / 1024);
      const sizeStr = sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`;

      const reader = new FileReader();
      reader.onload = (event) => {
        setFormMP(prev => ({
          ...prev,
          mediaFiles: [
            ...(prev.mediaFiles || []),
            {
              id: `media-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              name: file.name,
              sizeStr,
              sizeBytes: file.size,
              type: isVid ? 'video' : 'image',
              url: event.target.result
            }
          ]
        }));
      };
      reader.readAsDataURL(file);
    });

    if (mediaInputRef.current) {
      mediaInputRef.current.value = '';
    }
  };

  const handleRemoveMedia = (idToRemove) => {
    setFormMP(prev => ({
      ...prev,
      mediaFiles: (prev.mediaFiles || []).filter(m => m.id !== idToRemove)
    }));
  };

  const handleSaveModal = (e) => {
    e.preventDefault();
    if (activeTab === 'konten') {
      if (!formKonten.title.trim()) return;
      const formattedPublishDate = formKonten.publishDate
        ? (formKonten.publishDate.includes('-')
            ? formatDateIndo(formKonten.publishDate, { day: '2-digit', month: 'short', year: 'numeric' })
            : formKonten.publishDate)
        : 'Segera';

      setContentSchedules([{
        id: `konten-${Date.now()}`,
        title: formKonten.title.trim(),
        platform: formKonten.platform,
        publishDate: formattedPublishDate,
        status: 'Drafting',
        pic: formKonten.pic.trim() || currentUser?.name || 'Kominfo',
        copywriting: formKonten.copywriting.trim(),
        tags: ['#DPMFASILKOM']
      }, ...contentSchedules]);
      setFormKonten({ title: '', platform: 'Instagram Feed', publishDate: '', pic: '', copywriting: '' });
    } else if (activeTab === 'desain') {
      if (!formDesain.title.trim()) return;
      const formattedDeadline = formDesain.deadline
        ? (formDesain.deadline.includes('-')
            ? formatDateIndo(formDesain.deadline, { day: '2-digit', month: 'short', year: 'numeric' })
            : formDesain.deadline)
        : 'Minggu ini';

      setDesignTasks([{
        id: `ds-${Date.now()}`,
        title: formDesain.title.trim(),
        format: formDesain.format || 'Figma',
        designer: formDesain.designer.trim() || currentUser?.name || 'Tim Desain',
        progress: 10,
        status: 'Pengerjaan',
        deadline: formattedDeadline,
        linkFigma: formDesain.linkFigma.trim() || '#'
      }, ...designTasks]);
      setFormDesain({ title: '', format: 'Figma', designer: '', deadline: '', linkFigma: '' });
    } else {
      if (!formMP.eventTitle.trim()) return;
      const formattedEventDate = formMP.eventDate
        ? (formMP.eventDate.includes('-')
            ? formatDateIndo(formMP.eventDate, { day: '2-digit', month: 'short', year: 'numeric' })
            : formMP.eventDate)
        : 'Hari ini';

      setMediaPartnerNotes([{
        id: `mp-${Date.now()}`,
        eventTitle: formMP.eventTitle.trim(),
        eventDate: formattedEventDate,
        location: formMP.location.trim() || 'Fasilkom UMB',
        repsAttended: formMP.repsAttended.trim() || currentUser?.name || 'Tim Kominfo',
        role: 'Official Media Partner',
        coverageNote: formMP.coverageNote.trim(),
        documentationLink: formMP.documentationLink.trim() || '#',
        mediaFiles: formMP.mediaFiles || [],
        verified: true
      }, ...mediaPartnerNotes]);
      setFormMP({ 
        eventTitle: '', 
        eventDate: '', 
        location: '', 
        repsAttended: '', 
        coverageNote: '', 
        documentationLink: '',
        mediaFiles: [] 
      });
      setUploadError('');
    }
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* 1. Header Ringkas Kominfo */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-6 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-0.5 sm:space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-600" />
              <p className="text-[10px] sm:text-xs font-bold text-purple-900 uppercase tracking-wider">
                Komisi Komunikasi &amp; Informasi
              </p>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
              Pusat Desain Media Sosial &amp; Media Partner
            </h1>
          </div>

          {canEdit && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>
                {activeTab === 'konten' ? 'Jadwalkan Konten' : activeTab === 'desain' ? 'Tambah Tugas Desain' : 'Catat Media Partner'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Tabs & Konten Kominfo */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-3.5 sm:p-6 space-y-4 sm:space-y-6">
        <div className="hidden sm:flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Publikasi &amp; Desain
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-0.5">
              Manajemen Konten &amp; Media Partner
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Kelola antrean konten Instagram, pengerjaan grafis, dan dokumentasi liputan
            </p>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold transition active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-slate-900" />
              <span>
                {activeTab === 'konten' ? 'Jadwalkan Konten' : activeTab === 'desain' ? 'Tambah Tugas Desain' : 'Catat Media Partner'}
              </span>
            </button>
          )}
        </div>

        {/* Sub-navigation Tabs with Counts */}
        <div className="flex items-center gap-2 sm:gap-6 border-b border-slate-100 overflow-x-auto pb-px hide-scrollbar">
          {[
            { id: 'konten', label: 'Jadwal Konten', count: contentSchedules.length, icon: Calendar },
            { id: 'desain', label: 'Progres Desain', count: designTasks.length, icon: Palette },
            { id: 'mediapartner', label: 'Media Partner', count: mediaPartnerNotes.length, icon: Camera }
          ].map(tab => {
            const isActive = activeTab === tab.id;
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] flex items-center gap-1.5 sm:gap-2 px-1 sm:px-0 pb-2.5 sm:pb-3 text-[11px] sm:text-sm font-bold transition-all relative cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive 
                    ? 'text-slate-900' 
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5 shrink-0" />
                <span className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold tabular-nums ${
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

      {/* 3. Tab 1: Jadwal Konten dengan Progressive Disclosure */}
      {activeTab === 'konten' && (
        contentSchedules.length === 0 ? (
          <div className="bg-slate-50/70 rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">Belum ada jadwal publikasi konten</p>
            <p className="text-xs text-slate-400">Silakan klik tombol "Jadwalkan Konten" di atas untuk menambahkan agenda baru.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {contentSchedules.map((c) => {
              const isExpanded = expandedContentId === c.id;
              return (
                <div 
                  key={c.id} 
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden transition hover:border-purple-200"
                >
                  <div 
                    onClick={() => setExpandedContentId(prev => (prev === c.id ? null : c.id))}
                    className="p-4 sm:p-5 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 select-none"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200/70 text-[11px]">
                          {c.platform}
                        </span>
                        <span className="text-slate-400 text-xs flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-purple-500" />
                          {c.publishDate}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-slate-500 font-medium text-xs">
                          PIC: {c.pic}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                        {c.title}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                        c.status === 'Tayang' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80' 
                          : c.status === 'Proses Review' 
                            ? 'bg-purple-50 text-purple-700 border-purple-200/80' 
                            : 'bg-amber-50 text-amber-700 border-amber-200/80'
                      }`}>
                        {c.status}
                      </span>

                      <button 
                        type="button" 
                        aria-label={isExpanded ? 'Tutup rincian' : 'Buka rincian'}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-purple-700 hover:bg-purple-50 transition"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {isExpanded && c.copywriting && (
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-0 border-t border-slate-100/80 bg-slate-50/50 space-y-2">
                      <div className="pt-3.5">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                          Draf Copywriting &amp; Pesan Kunci
                        </span>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-white p-3.5 rounded-xl border border-slate-200/80 whitespace-pre-line">
                          {c.copywriting}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* 4. Tab 2: Progres Desain Medsos (Grid Ringkas) */}
      {activeTab === 'desain' && (
        designTasks.length === 0 ? (
          <div className="bg-slate-50/70 rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">Belum ada tugas desain media sosial</p>
            <p className="text-xs text-slate-400">Silakan klik tombol "Tambah Tugas Desain" di atas untuk menugaskan pengerjaan visual.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {designTasks.map((d) => (
              <div key={d.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-3.5 flex flex-col justify-between hover:border-purple-200 transition">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200/70">
                      {d.format}
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                      d.status === 'Selesai & ACC' 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80' 
                        : 'bg-purple-50 text-purple-700 border-purple-200/80'
                    }`}>
                      {d.status}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm sm:text-base text-slate-900 leading-snug">{d.title}</h3>
                  <p className="text-xs text-slate-400">Desainer: <strong className="text-slate-700">{d.designer}</strong></p>
                </div>

                {/* Progress Bar Ungu */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-500 text-[11px]">Progres</span>
                    <span className="text-purple-700">{d.progress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div 
                      className="h-full rounded-full bg-purple-600 transition-all duration-300"
                      style={{ width: `${d.progress}%` }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Tenggat: <strong className="text-slate-700">{d.deadline}</strong></span>
                  {d.linkFigma && d.linkFigma !== '#' ? (
                    <a 
                      href={d.linkFigma} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold border border-purple-200 transition text-xs"
                    >
                      <span>Buka File</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-slate-400 text-[11px]">Belum ada tautan</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* 5. Tab 3: Media Partner Ringkas */}
      {activeTab === 'mediapartner' && (
        mediaPartnerNotes.length === 0 ? (
          <div className="bg-slate-50/70 rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">Belum ada catatan liputan media partner</p>
            <p className="text-xs text-slate-400">Silakan klik tombol "Catat Media Partner" di atas untuk mendokumentasikan delegasi liputan.</p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {mediaPartnerNotes.map((mp) => (
              <div key={mp.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-3 hover:border-purple-200 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900">{mp.eventTitle}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{mp.location} • {mp.eventDate}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold self-start sm:self-auto">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Hadir Resmi</span>
                  </span>
                </div>

                <div className="text-xs text-slate-600 leading-relaxed bg-slate-50/70 p-3 rounded-xl border border-slate-200/60">
                  <p>{mp.coverageNote}</p>
                </div>

                {/* Thumbnails Galeri */}
                {mp.mediaFiles && mp.mediaFiles.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-bold text-purple-900 flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-purple-600" />
                      <span>Dokumentasi Terlampir ({mp.mediaFiles.length})</span>
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {mp.mediaFiles.map((media) => {
                        const isVid = media.type === 'video';
                        return (
                          <div 
                            key={media.id}
                            onClick={() => setPreviewMedia({ ...media, eventTitle: mp.eventTitle })}
                            className="group relative aspect-video bg-slate-900 rounded-xl overflow-hidden cursor-pointer border border-slate-200 hover:border-purple-400 transition flex items-center justify-center"
                          >
                            {isVid ? (
                              <video src={media.url} className="w-full h-full object-cover opacity-80" preload="metadata" />
                            ) : (
                              <img src={media.url} alt={media.name} className="w-full h-full object-cover" />
                            )}
                            {isVid && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-7 h-7 rounded-full bg-purple-600/90 text-white flex items-center justify-center">
                                  <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                                </div>
                              </div>
                            )}
                            <div className="absolute bottom-1 inset-x-1 text-white text-[9px] truncate px-1 font-medium bg-black/60 rounded">
                              {media.name}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-400 gap-1.5 pt-2 border-t border-slate-100">
                  <span>Delegasi DPM: <strong className="text-slate-700">{mp.repsAttended}</strong></span>
                  {mp.documentationLink && mp.documentationLink !== '#' && (
                    <a
                      href={mp.documentationLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-purple-700 hover:text-purple-900"
                    >
                      <span>Folder Drive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}
      </div>

      {/* 6. Modal Input Form Bersih dengan Aksen Ungu */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/60 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-100">
                  {activeTab === 'konten' ? <Calendar className="w-4 h-4" /> : activeTab === 'desain' ? <Palette className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                    {activeTab === 'konten' ? 'Jadwalkan Konten' : activeTab === 'desain' ? 'Tambah Tugas Desain' : 'Catat Media Partner'}
                  </h3>
                  <p className="text-[11px] text-slate-500">Isi data ringkas untuk pencatatan komisi</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setUploadError('');
                }} 
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs sm:text-sm flex-1">
                {activeTab === 'konten' && (
                  <>
                    <div>
                      <label className="font-bold text-slate-800 block mb-1">Judul Konten</label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: Rangkuman Sidang Umum Parlemen"
                        value={formKonten.title}
                        onChange={(e) => setFormKonten({ ...formKonten, title: e.target.value })}
                        className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-800 block mb-1">Platform</label>
                        <input
                          type="text"
                          placeholder="Instagram Feed / Story / Reels"
                          value={formKonten.platform}
                          onChange={(e) => setFormKonten({ ...formKonten, platform: e.target.value })}
                          className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-800 block mb-1">Target Tanggal Tayang</label>
                        <DatePickerDropdown
                          value={formKonten.publishDate}
                          onChange={(val) => setFormKonten({ ...formKonten, publishDate: val })}
                          placeholder="Pilih Tanggal Tayang"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-800 block mb-1">Draf Copywriting / Caption</label>
                      <textarea
                        rows={3}
                        placeholder="Intisari caption atau poin pesan..."
                        value={formKonten.copywriting}
                        onChange={(e) => setFormKonten({ ...formKonten, copywriting: e.target.value })}
                        className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition resize-none"
                      />
                    </div>
                  </>
                )}

                {activeTab === 'desain' && (
                  <>
                    <div>
                      <label className="font-bold text-slate-800 block mb-1">Judul Desain</label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: Desain Feed Sambutan Maba"
                        value={formDesain.title}
                        onChange={(e) => setFormDesain({ ...formDesain, title: e.target.value })}
                        className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-800 block mb-1">Tools Desain</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {TOOL_OPTIONS.map((t) => (
                          <button
                            key={t.value}
                            type="button"
                            onClick={() => setFormDesain(prev => ({ ...prev, format: t.value }))}
                            className={`min-h-[36px] py-1.5 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                              formDesain.format === t.value
                                ? 'bg-purple-600 text-white shadow-2xs'
                                : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-purple-50 hover:text-purple-700'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-800 block mb-1">Tenggat Waktu</label>
                        <DatePickerDropdown
                          value={formDesain.deadline}
                          onChange={(val) => setFormDesain({ ...formDesain, deadline: val })}
                          placeholder="Pilih Tenggat Waktu"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-800 block mb-1">Desainer / PIC</label>
                        <input
                          type="text"
                          placeholder="Nama anggota"
                          value={formDesain.designer}
                          onChange={(e) => setFormDesain({ ...formDesain, designer: e.target.value })}
                          className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-800 block mb-1">Tautan File Desain (Figma/Drive/Canva)</label>
                      <input
                        type="text"
                        placeholder="https://..."
                        value={formDesain.linkFigma}
                        onChange={(e) => setFormDesain({ ...formDesain, linkFigma: e.target.value })}
                        className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition"
                      />
                    </div>
                  </>
                )}

                {activeTab === 'mediapartner' && (
                  <>
                    <div>
                      <label className="font-bold text-slate-800 block mb-1">Nama Acara Ormawa</label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: Tech Workshop HIMTI"
                        value={formMP.eventTitle}
                        onChange={(e) => setFormMP({ ...formMP, eventTitle: e.target.value })}
                        className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-bold text-slate-800 block mb-1">Lokasi Kegiatan</label>
                        <input
                          type="text"
                          placeholder="Auditorium UMB"
                          value={formMP.location}
                          onChange={(e) => setFormMP({ ...formMP, location: e.target.value })}
                          className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-800 block mb-1">Tanggal Acara</label>
                        <DatePickerDropdown
                          value={formMP.eventDate}
                          onChange={(val) => setFormMP({ ...formMP, eventDate: val })}
                          placeholder="Pilih Tanggal Acara"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-800 block mb-1">Delegasi Hadir</label>
                        <input
                          type="text"
                          placeholder="Nama anggota"
                          value={formMP.repsAttended}
                          onChange={(e) => setFormMP({ ...formMP, repsAttended: e.target.value })}
                          className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-800 block mb-1">Catatan Liputan</label>
                      <textarea
                        rows={2}
                        placeholder="Ringkasan jalannya liputan..."
                        value={formMP.coverageNote}
                        onChange={(e) => setFormMP({ ...formMP, coverageNote: e.target.value })}
                        className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition resize-none"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-800 block mb-1">Unggah Foto / Video Liputan</label>
                      <div 
                        onClick={() => mediaInputRef.current?.click()}
                        className="border border-dashed border-purple-200 hover:border-purple-400 bg-purple-50/30 hover:bg-purple-50/70 rounded-xl p-3 text-center cursor-pointer transition flex items-center justify-center gap-2"
                      >
                        <input 
                          ref={mediaInputRef}
                          type="file" 
                          accept="image/*,video/*"
                          multiple
                          onChange={handleMediaUpload}
                          className="hidden" 
                        />
                        <UploadCloud className="w-4 h-4 text-purple-600" />
                        <span className="text-[11px] font-bold text-purple-900">Pilih berkas foto/video (Maks. 10 MB)</span>
                      </div>

                      {uploadError && (
                        <p className="text-[11px] text-rose-600 mt-1">{uploadError}</p>
                      )}

                      {formMP.mediaFiles && formMP.mediaFiles.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {formMP.mediaFiles.map((m) => (
                            <span key={m.id} className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200">
                              <span className="truncate max-w-[120px]">{m.name}</span>
                              <button type="button" onClick={() => handleRemoveMedia(m.id)} className="text-purple-400 hover:text-rose-600">×</button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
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
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Preview */}
      {previewMedia && (
        <div 
          onClick={() => setPreviewMedia(null)}
          className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between p-3 px-4 border-b border-slate-800 text-white">
              <span className="font-bold text-xs truncate">{previewMedia.name}</span>
              <button onClick={() => setPreviewMedia(null)} className="p-1 text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="p-2 flex items-center justify-center bg-black/50">
              {previewMedia.type === 'video' ? (
                <video src={previewMedia.url} controls autoPlay className="max-h-[60vh] w-auto rounded-lg" />
              ) : (
                <img src={previewMedia.url} alt={previewMedia.name} className="max-h-[60vh] w-auto rounded-lg object-contain" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
