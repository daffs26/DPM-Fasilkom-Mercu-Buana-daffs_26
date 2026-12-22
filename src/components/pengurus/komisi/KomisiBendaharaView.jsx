import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  Wallet, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Plus, 
  Calendar, 
  Receipt,
  Search,
  ChevronDown,
  UserCheck,
  Camera,
  ImageIcon,
  Trash2,
  Check,
  FileSpreadsheet,
  Download,
  ExternalLink,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { canManageInternalBudget } from '@/utils/permissions';
import { formatRupiah, formatCurrencyInput, parseCurrencyInput, formatDateRange, formatDateIndo } from '@/utils/formatters';
import { exportBendaharaWorkbook } from '@/utils/bendaharaSpreadsheet';
import DropdownSelect from '@/components/ui/dropdown-select';
import DatePickerDropdown from '@/components/ui/date-picker-dropdown';
import BendaharaSpreadsheetModal from './BendaharaSpreadsheetModal';

function getProkerStatusStyle(status) {
  switch (status) {
    case 'Selesai LPJ':
      return {
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs hover:border-emerald-400',
        dot: 'bg-emerald-600',
        badge: 'bg-emerald-600 text-white'
      };
    case 'Sedang Berjalan':
      return {
        bg: 'bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100 shadow-2xs hover:border-sky-400',
        dot: 'bg-sky-600',
        badge: 'bg-sky-600 text-white'
      };
    case 'Perencanaan':
      return {
        bg: 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 shadow-2xs hover:border-amber-400',
        dot: 'bg-amber-600',
        badge: 'bg-amber-600 text-white'
      };
    case 'Rutin Berjalan':
    default:
      return {
        bg: 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200/80 shadow-2xs hover:border-slate-400',
        dot: 'bg-slate-500',
        badge: 'bg-slate-700 text-white'
      };
  }
}

export default function KomisiBendaharaView() {
  const { currentUser, prokers = [], ormawas = [] } = useStore(useShallow(state => ({
    currentUser: state.currentUser,
    prokers: state.prokers || [],
    ormawas: state.ormawas || []
  })));

  const canManage = canManageInternalBudget(currentUser?.role);

  // Inisialisasi data dari localStorage atau default bersih
  const [prokerData, setProkerData] = useState(() => {
    try {
      const saved = localStorage.getItem('dpm-bendahara-proker-finance-v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Gagal memuat cache kas bendahara proker:', e);
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('dpm-bendahara-proker-finance-v3', JSON.stringify(prokerData));
    } catch (e) {
      console.warn('Gagal menyimpan cache kas bendahara proker:', e);
    }
  }, [prokerData]);

  // State Integrasi Excel / Google Sheets
  const [isSpreadsheetModalOpen, setIsSpreadsheetModalOpen] = useState(false);
  const [isExportingXlsx, setIsExportingXlsx] = useState(false);
  const [sheetNotice, setSheetNotice] = useState('');
  const [sheetUrl, setSheetUrl] = useState(() => {
    try {
      return localStorage.getItem('dpm-bendahara-sheet-url-v1') || '';
    } catch {
      return '';
    }
  });

  const handleSaveSheetUrl = (url) => {
    setSheetUrl(url);
    try {
      if (url) localStorage.setItem('dpm-bendahara-sheet-url-v1', url);
      else localStorage.removeItem('dpm-bendahara-sheet-url-v1');
    } catch (e) {
      console.warn('Gagal menyimpan tautan spreadsheet:', e);
    }
  };

  // Sinkronisasi proker yang dibuat oleh BPH (dari useStore.prokers)
  const combinedProkers = useMemo(() => {
    const localMap = new Map();
    prokerData.forEach(lp => {
      localMap.set(lp.id, lp);
    });

    // Proker dari store (dibuat oleh BPH)
    const bphProkers = prokers.map(bp => {
      const existing = localMap.get(bp.id);
      const ormawaObj = ormawas.find(o => o.id === bp.ormawaId);

      let periodStr = 'Periode 2026/2027';
      if (bp.startDate && bp.endDate) {
        periodStr = formatDateRange(bp.startDate, bp.endDate);
      } else if (bp.startDate) {
        periodStr = formatDateIndo(bp.startDate);
      }

      return {
        id: bp.id,
        title: bp.title,
        period: existing?.period || periodStr,
        startDate: bp.startDate || existing?.startDate || '',
        endDate: bp.endDate || existing?.endDate || '',
        pic: bp.pic || existing?.pic || 'Pengurus DPM',
        rabTarget: existing?.rabTarget !== undefined ? existing.rabTarget : (Number(bp.rab) || 0),
        status: existing?.status || (bp.status === 'selesai' ? 'Selesai LPJ' : 'Sedang Berjalan'),
        statusVariant: existing?.statusVariant || 'info',
        description: bp.description || existing?.description || 'Program kerja BPH DPM',
        transactions: existing?.transactions || [],
        isBphProker: true,
        ormawaName: ormawaObj?.shortName || (bp.ormawaId === 'dpm' ? 'DPM' : bp.ormawaId?.toUpperCase() || 'DPM')
      };
    });

    const bphIdSet = new Set(prokers.map(bp => bp.id));
    const customLocalProkers = prokerData.filter(lp => !bphIdSet.has(lp.id));

    return [...bphProkers, ...customLocalProkers];
  }, [prokers, prokerData, ormawas]);

  // Kalkulasi Angka Per-Proker
  const calculatedProkers = useMemo(() => {
    return combinedProkers.map(p => {
      let masuk = 0;
      let keluar = 0;
      const txs = p.transactions || [];

      txs.forEach(t => {
        if (t.type === 'pemasukan') masuk += Number(t.nominal || 0);
        if (t.type === 'pengeluaran') keluar += Number(t.nominal || 0);
      });

      const saldo = masuk - keluar;
      const serapanPersen = p.rabTarget > 0 ? Math.min(100, Math.round((keluar / p.rabTarget) * 100)) : 0;

      return {
        ...p,
        totalPemasukan: masuk,
        totalPengeluaran: keluar,
        saldo,
        serapanPersen
      };
    });
  }, [combinedProkers]);

  // State Proker Terpilih (Sistem: Input/Pilih Proker Terlebih Dahulu)
  const [selectedProkerId, setSelectedProkerId] = useState('');

  // Pastikan activeProker selalu valid dari calculatedProkers
  const activeProker = useMemo(() => {
    return calculatedProkers.find(p => p.id === selectedProkerId) || calculatedProkers[0] || null;
  }, [calculatedProkers, selectedProkerId]);

  const currentSelectedId = activeProker?.id || selectedProkerId;

  // State Filter Mutasi Kas untuk Proker Terpilih
  const [selectedTxType, setSelectedTxType] = useState('all'); // 'all', 'pemasukan', 'pengeluaran'
  const [selectedTxCategory, setSelectedTxCategory] = useState('all');
  const [searchTxQuery, setSearchTxQuery] = useState('');
  const [activeStatusDropdownId, setActiveStatusDropdownId] = useState(null);

  // State Modal
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isAddProkerModalOpen, setIsAddProkerModalOpen] = useState(false);
  const [selectedPreviewImage, setSelectedPreviewImage] = useState(null);
  const [selectedDetailTx, setSelectedDetailTx] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!activeStatusDropdownId) return;
    const handleClickOutside = () => setActiveStatusDropdownId(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [activeStatusDropdownId]);

  // Form Transaksi
  const [formTx, setFormTx] = useState({
    targetProkerId: selectedProkerId,
    type: 'pengeluaran',
    category: 'Konsumsi & Logistik Makanan',
    nominal: '',
    receiptNumber: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    receiptPhoto: null,
    receiptPhotoName: '',
    receiptPhotoSize: ''
  });

  // Update targetProkerId saat activeProker berganti
  useEffect(() => {
    if (activeProker) {
      setFormTx(prev => ({ ...prev, targetProkerId: activeProker.id }));
    }
  }, [activeProker]);

  // Handler Upload Foto Bukti Nota
  const handleTxFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Ukuran foto terlalu besar. Maksimal 5 MB.');
      return;
    }
    setUploadError('');

    const sizeInKb = Math.round(file.size / 1024);
    const formattedSize = sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      setFormTx(prev => ({
        ...prev,
        receiptPhoto: event.target.result,
        receiptPhotoName: file.name,
        receiptPhotoSize: formattedSize
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveTxPhoto = () => {
    setFormTx(prev => ({
      ...prev,
      receiptPhoto: null,
      receiptPhotoName: '',
      receiptPhotoSize: ''
    }));
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Form Proker Baru
  const [formNewProker, setFormNewProker] = useState({
    title: '',
    startDate: '',
    endDate: '',
    pic: '',
    rabTarget: '',
    description: ''
  });
  const [selectedBphImportId, setSelectedBphImportId] = useState('');

  // Kalkulasi Global Seluruh Proker
  const globalStats = useMemo(() => {
    let totalPemasukan = 0;
    let totalPengeluaran = 0;
    let totalTxCount = 0;

    calculatedProkers.forEach(p => {
      (p.transactions || []).forEach(tx => {
        totalTxCount++;
        if (tx.type === 'pemasukan') totalPemasukan += Number(tx.nominal || 0);
        if (tx.type === 'pengeluaran') totalPengeluaran += Number(tx.nominal || 0);
      });
    });

    const saldoBersih = totalPemasukan - totalPengeluaran;
    return {
      totalPemasukan,
      totalPengeluaran,
      saldoBersih,
      totalTxCount,
      totalProker: calculatedProkers.length
    };
  }, [calculatedProkers]);

  // Kategori Dinamis dari Transaksi Proker Terpilih
  const availableTxCategories = useMemo(() => {
    if (!activeProker) return ['all'];
    const set = new Set();
    (activeProker.transactions || []).forEach(t => {
      if (t.category) set.add(t.category);
    });
    return ['all', ...Array.from(set)];
  }, [activeProker]);

  // Sub-Navigation Tabs untuk Mutasi Proker Terpilih
  const activeTransactions = useMemo(() => activeProker?.transactions || [], [activeProker]);
  const totalTxCount = activeTransactions.length;
  const masukTxCount = activeTransactions.filter(t => t.type === 'pemasukan').length;
  const keluarTxCount = activeTransactions.filter(t => t.type === 'pengeluaran').length;

  const txTypeTabs = [
    { id: 'all', label: 'Semua Mutasi', count: totalTxCount },
    { id: 'pengeluaran', label: 'Uang Keluar (Belanja)', count: keluarTxCount },
    { id: 'pemasukan', label: 'Uang Masuk', count: masukTxCount }
  ];

  // Options untuk Filter Kategori Dropdown
  const categoryFilterOptions = useMemo(() => {
    return availableTxCategories.map(cat => {
      const count = cat === 'all'
        ? activeTransactions.length
        : activeTransactions.filter(t => t.category === cat).length;
      return {
        value: cat,
        label: cat === 'all' ? 'Semua Kategori' : cat,
        badge: count > 0 ? String(count) : undefined
      };
    });
  }, [availableTxCategories, activeTransactions]);

  // Reset filter kategori jika berpindah proker terpilih
  useEffect(() => {
    setSelectedTxCategory('all');
  }, [selectedProkerId]);

  // Filter Mutasi Berdasarkan Tipe, Kategori, dan Pencarian
  const filteredTransactions = useMemo(() => {
    return activeTransactions.filter(tx => {
      // Type Tab filter
      if (selectedTxType === 'pemasukan' && tx.type !== 'pemasukan') return false;
      if (selectedTxType === 'pengeluaran' && tx.type !== 'pengeluaran') return false;

      // Category filter
      if (selectedTxCategory !== 'all' && tx.category !== selectedTxCategory) return false;

      // Search Query (untuk apa dibelinya / deskripsi / nomor nota / nominal)
      if (searchTxQuery.trim()) {
        const q = searchTxQuery.toLowerCase();
        const rawDigits = q.replace(/\D/g, '');
        const matchDesc = (tx.description || '').toLowerCase().includes(q);
        const matchCat = (tx.category || '').toLowerCase().includes(q);
        const matchNota = (tx.receiptNumber || '').toLowerCase().includes(q);
        const matchNominal = (rawDigits && String(tx.nominal || '').includes(rawDigits)) || Number(tx.nominal || 0).toLocaleString('id-ID').includes(q);
        if (!matchDesc && !matchCat && !matchNota && !matchNominal) return false;
      }

      return true;
    });
  }, [activeTransactions, selectedTxType, selectedTxCategory, searchTxQuery]);

  // Handler Update Status Proker
  const handleUpdateProkerStatus = (prokerId, newStatus) => {
    let newVariant = 'info';
    if (newStatus === 'Selesai LPJ') newVariant = 'success';
    else if (newStatus === 'Sedang Berjalan') newVariant = 'info';
    else if (newStatus === 'Perencanaan') newVariant = 'warning';
    else newVariant = 'neutral';

    setProkerData(prev => {
      const exists = prev.some(p => p.id === prokerId);
      if (exists) {
        return prev.map(p => {
          if (p.id === prokerId) {
            return { ...p, status: newStatus, statusVariant: newVariant };
          }
          return p;
        });
      } else {
        const targetProkerObj = combinedProkers.find(p => p.id === prokerId);
        if (targetProkerObj) {
          return [{ ...targetProkerObj, status: newStatus, statusVariant: newVariant }, ...prev];
        }
        return prev;
      }
    });
    setActiveStatusDropdownId(null);
  };

  // Tambah Transaksi ke Proker Terpilih
  const handleAddTransaction = (e) => {
    e.preventDefault();
    const rawNominal = parseCurrencyInput(formTx.nominal);
    if (!rawNominal || !formTx.description.trim()) return;

    const formattedTxDate = formTx.date
      ? formatDateIndo(formTx.date, { day: '2-digit', month: 'short', year: 'numeric' })
      : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

    const newTxItem = {
      id: `tx-${Date.now()}`,
      date: formattedTxDate,
      type: formTx.type,
      category: formTx.category,
      nominal: rawNominal,
      receiptNumber: formTx.receiptNumber.trim() || `KW-${Date.now().toString().slice(-6)}`,
      receiptPhoto: formTx.receiptPhoto || null,
      receiptPhotoName: formTx.receiptPhotoName || '',
      description: formTx.description.trim(),
      recordedBy: currentUser?.name ? `${currentUser.name} (Bendahara)` : 'Bendahara DPM'
    };

    setProkerData(prev => {
      const exists = prev.some(p => p.id === formTx.targetProkerId);
      if (exists) {
        return prev.map(p => {
          if (p.id === formTx.targetProkerId) {
            return {
              ...p,
              transactions: [newTxItem, ...(p.transactions || [])]
            };
          }
          return p;
        });
      } else {
        const targetProkerObj = combinedProkers.find(p => p.id === formTx.targetProkerId);
        if (targetProkerObj) {
          const newEntry = {
            ...targetProkerObj,
            transactions: [newTxItem]
          };
          return [newEntry, ...prev];
        }
        return prev;
      }
    });

    setFormTx({
      targetProkerId: formTx.targetProkerId,
      type: 'pengeluaran',
      category: 'Konsumsi & Logistik Makanan',
      nominal: '',
      receiptNumber: '',
      date: new Date().toISOString().split('T')[0],
      description: '',
      receiptPhoto: null,
      receiptPhotoName: '',
      receiptPhotoSize: ''
    });
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsTxModalOpen(false);
  };

  // Hapus Transaksi
  const handleDeleteTransaction = (prokerId, txId) => {
    setProkerData(prev => prev.map(p => {
      if (p.id === prokerId) {
        return {
          ...p,
          transactions: (p.transactions || []).filter(t => t.id !== txId)
        };
      }
      return p;
    }));
    if (selectedDetailTx && selectedDetailTx.id === txId) {
      setSelectedDetailTx(null);
    }
  };

  // Impor Massal Transaksi dari Excel / CSV / Google Sheets
  const handleImportTransactions = (targetProkerId, rows) => {
    if (!targetProkerId || !Array.isArray(rows) || rows.length === 0) return;

    setProkerData((prev) => {
      const exists = prev.some((p) => p.id === targetProkerId);
      if (exists) {
        return prev.map((p) => {
          if (p.id === targetProkerId) {
            return { ...p, transactions: [...rows, ...(p.transactions || [])] };
          }
          return p;
        });
      }
      const targetProkerObj = combinedProkers.find((p) => p.id === targetProkerId);
      if (targetProkerObj) {
        return [{ ...targetProkerObj, transactions: [...rows] }, ...prev];
      }
      return prev;
    });

    setSelectedProkerId(targetProkerId);
    setSheetNotice(`${rows.length} transaksi berhasil diimpor dari spreadsheet.`);
    setTimeout(() => setSheetNotice(''), 5000);
  };

  // Ekspor Buku Kas ke Excel (.xlsx)
  const handleExportExcel = async (scope = 'all') => {
    try {
      setIsExportingXlsx(true);
      await exportBendaharaWorkbook({
        prokers: calculatedProkers,
        activeProker,
        scope
      });
      setSheetNotice(
        scope === 'active' && activeProker
          ? `File Excel "${activeProker.title}" berhasil diunduh.`
          : 'Rekap Excel seluruh buku kas berhasil diunduh.'
      );
      setTimeout(() => setSheetNotice(''), 4000);
    } catch (err) {
      console.error('Gagal mengekspor Excel bendahara:', err);
      setSheetNotice('Gagal membuat file Excel. Silakan coba lagi.');
    } finally {
      setIsExportingXlsx(false);
    }
  };

  // Tambah Proker Baru
  const handleAddProker = (e) => {
    e.preventDefault();
    if (!formNewProker.title.trim()) return;

    const rawRabTarget = parseCurrencyInput(formNewProker.rabTarget);
    const newProkerId = `proker-${Date.now()}`;

    // Hitung periode pelaksanaan otomatis dari tanggal yang dipilih via kalender
    let calculatedPeriod = 'Periode 2026/2027';
    if (formNewProker.startDate && formNewProker.endDate) {
      calculatedPeriod = formatDateRange(formNewProker.startDate, formNewProker.endDate);
    } else if (formNewProker.startDate) {
      calculatedPeriod = formatDateIndo(formNewProker.startDate);
    }

    const newProkerItem = {
      id: newProkerId,
      title: formNewProker.title.trim(),
      period: calculatedPeriod,
      startDate: formNewProker.startDate || '',
      endDate: formNewProker.endDate || formNewProker.startDate || '',
      pic: formNewProker.pic.trim() || (currentUser?.name ? `${currentUser.name} (Bendahara)` : 'Bendahara DPM'),
      rabTarget: rawRabTarget,
      status: 'Sedang Berjalan',
      statusVariant: 'info',
      description: formNewProker.description.trim() || 'Pos kegiatan dan alokasi kas terencana parlemen dewan.',
      transactions: []
    };

    setProkerData(prev => [newProkerItem, ...prev]);
    setSelectedProkerId(newProkerId);
    setFormNewProker({ title: '', startDate: '', endDate: '', pic: '', rabTarget: '', description: '' });
    setIsAddProkerModalOpen(false);
  };

  const prokerDropdownOptions = useMemo(() => {
    return calculatedProkers.map(p => ({
      value: p.id,
      label: p.title,
      badge: p.isBphProker ? `${p.ormawaName || 'BPH'} • ${p.status}` : p.status
    }));
  }, [calculatedProkers]);

  const bphProkerSelectOptions = useMemo(() => {
    return [
      { value: '', label: '-- Ketik Manual Proker Baru --', badge: 'Manual' },
      ...prokers.map(p => {
        const ormawaObj = ormawas.find(o => o.id === p.ormawaId);
        return {
          value: p.id,
          label: p.title,
          badge: ormawaObj?.shortName || (p.ormawaId === 'dpm' ? 'DPM' : 'BPH')
        };
      })
    ];
  }, [prokers, ormawas]);

  const prokerStatusOptions = [
    'Sedang Berjalan',
    'Selesai LPJ',
    'Perencanaan',
    'Rutin Berjalan'
  ];

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* 1. Header Utama Tenang & Bersih */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-6 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-0.5 sm:space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-slate-900" />
              <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
                Pembukuan Kas &amp; Bendahara DPM
              </p>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-snug">
              Bendahara Internal DPM
            </h1>
            <p className="text-[11px] sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
              Pencatatan mutasi kas internal, realisasi anggaran per kegiatan, dan arsip bukti kuitansi nota fisik.
            </p>
          </div>

          {canManage && (
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-2.5 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={() => setIsAddProkerModalOpen(true)}
                className="min-h-[40px] px-3 sm:px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold rounded-xl transition cursor-pointer active:scale-95 flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Input Proker</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormTx(prev => ({
                    ...prev,
                    targetProkerId: activeProker?.id || calculatedProkers[0]?.id
                  }));
                  setIsTxModalOpen(true);
                }}
                className="min-h-[40px] px-3 sm:px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold rounded-xl shadow-2xs transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">Mutasi Kas</span>
              </button>
            </div>
          )}
        </div>

        {/* Bar Integrasi Excel & Google Sheets (Kompak di Mobile) */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-[11px] text-slate-600 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold truncate">
              Integrasi Excel &amp; Google Sheets
            </span>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            {canManage && (
              <button
                type="button"
                onClick={() => setIsSpreadsheetModalOpen(true)}
                className="min-h-[38px] px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/90 text-emerald-800 text-[11px] sm:text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Import / Sheets</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleExportExcel(activeProker ? 'active' : 'all')}
              disabled={isExportingXlsx}
              className="min-h-[38px] px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] sm:text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              title="Unduh Rekap Excel (.xlsx)"
            >
              {isExportingXlsx ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 shrink-0" />
              ) : (
                <Download className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
              <span className="truncate">{isExportingXlsx ? 'Menyiapkan...' : 'Export Excel'}</span>
            </button>

            {sheetUrl && (
              <a
                href={sheetUrl}
                target="_blank"
                rel="noreferrer"
                className="col-span-2 sm:col-span-1 min-h-[38px] px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>Buka Sheet</span>
              </a>
            )}
          </div>
        </div>

        {sheetNotice && (
          <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{sheetNotice}</span>
          </div>
        )}
      </div>

      {/* 2. Global Metric Cards (Gapless Bento: Saldo Penuh + 2 Kolom Pemasukan/Pengeluaran di Mobile) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 grid-flow-dense gap-2 sm:gap-4">
        <div className="col-span-2 sm:col-span-1 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-500">
            <span>Saldo Kas Bersih</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center shrink-0">
              <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <p className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight tabular-nums">
              {formatRupiah(globalStats.saldoBersih)}
            </p>
            <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 sm:mt-1 tabular-nums">
              Dari {globalStats.totalProker} agenda dewan
            </p>
          </div>
        </div>

        <div className="col-span-1 bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-semibold text-slate-500">
            <span className="truncate">Pemasukan</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <ArrowDownLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <p className="text-sm sm:text-2xl lg:text-3xl font-black text-emerald-600 tracking-tight tabular-nums whitespace-nowrap">
              {formatRupiah(globalStats.totalPemasukan)}
            </p>
            <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 sm:mt-1 truncate">
              Pagu &amp; iuran
            </p>
          </div>
        </div>

        <div className="col-span-1 bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs font-semibold text-slate-500">
            <span className="truncate">Pengeluaran</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <p className="text-sm sm:text-2xl lg:text-3xl font-black text-rose-600 tracking-tight tabular-nums whitespace-nowrap">
              {formatRupiah(globalStats.totalPengeluaran)}
            </p>
            <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 sm:mt-1 truncate">
              Belanja kegiatan
            </p>
          </div>
        </div>
      </div>

      {/* 3. SISTEM TAHAP 1: PILIH / INPUT PROKER TERLEBIH DAHULU */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4 sm:space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 border-b border-slate-100 pb-3 sm:pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <div>
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Tahap 1: Pilih Program Kerja
              </span>
              <h2 className="text-sm sm:text-lg font-bold text-slate-900 tracking-tight">
                Pilih Proker untuk Mengelola Buku Kas
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0">
            <div className="flex-1 min-w-0 w-full sm:w-80">
              <DropdownSelect
                value={currentSelectedId}
                onChange={(val) => {
                  setSelectedProkerId(val);
                  setSelectedTxCategory('all');
                }}
                options={prokerDropdownOptions}
                placeholder={prokerDropdownOptions.length > 0 ? "Pilih Program Kerja" : "Belum ada proker terdaftar"}
                triggerClassName="min-h-[40px] h-10 py-2 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full font-bold text-slate-800 hover:bg-white transition"
                contentClassName="w-[calc(100vw-2rem)] sm:w-96 z-50 shadow-xl max-h-72"
              />
            </div>

            {canManage && (
              <button
                type="button"
                onClick={() => setIsAddProkerModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition active:scale-95 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-600" />
                <span>Input Proker</span>
              </button>
            )}
          </div>
        </div>

        {/* Ringkasan Finansial Spesifik Proker Terpilih */}
        {activeProker ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs mb-1">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getProkerStatusStyle(activeProker.status).bg}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${getProkerStatusStyle(activeProker.status).dot}`} />
                    <span>{activeProker.status}</span>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-500 font-medium">{activeProker.period}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  {activeProker.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 max-w-2xl leading-relaxed">
                  {activeProker.description}
                </p>
              </div>

              {/* Status Switcher & PIC */}
              <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>PIC: <strong className="text-slate-800">{activeProker.pic}</strong></span>
                </div>

                {canManage && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setActiveStatusDropdownId(prev => (prev === activeProker.id ? null : activeProker.id))}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${getProkerStatusStyle(activeProker.status).bg} cursor-pointer active:scale-95`}
                    >
                      <span>Ubah Status Proker</span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                    </button>

                    {activeStatusDropdownId === activeProker.id && (
                      <div 
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-0 top-full mt-1.5 w-52 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-1.5 z-40 animate-in fade-in zoom-in-95 duration-150"
                      >
                        <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                          Pilih Status Kegiatan
                        </div>
                        <div className="p-1 space-y-0.5">
                          {prokerStatusOptions.map((st) => {
                            const isCurrent = activeProker.status === st;
                            const optStyle = getProkerStatusStyle(st);
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleUpdateProkerStatus(activeProker.id, st)}
                                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition text-left cursor-pointer ${
                                  isCurrent ? 'bg-slate-100 text-slate-900 font-extrabold' : 'text-slate-600 hover:bg-slate-50'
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
                )}
              </div>
            </div>

            {/* 4 Kotak Metrik Kas Proker Terpilih */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-1">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-medium text-slate-400 block mb-0.5">Target Anggaran (RAB)</span>
                <p className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  {formatRupiah(activeProker.rabTarget)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <span className="text-[11px] font-medium text-emerald-700 block mb-0.5">Total Uang Masuk</span>
                <p className="text-base sm:text-lg font-black text-emerald-700 tracking-tight">
                  {formatRupiah(activeProker.totalPemasukan)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-100">
                <span className="text-[11px] font-medium text-rose-700 block mb-0.5">Total Uang Keluar (Belanja)</span>
                <p className="text-base sm:text-lg font-black text-rose-700 tracking-tight">
                  {formatRupiah(activeProker.totalPengeluaran)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[11px] font-medium text-slate-400 block mb-0.5">Sisa Kas Proker</span>
                <p className={`text-base sm:text-lg font-black tracking-tight ${activeProker.saldo >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
                  {formatRupiah(activeProker.saldo)}
                </p>
              </div>
            </div>

            {/* Progress Bar Serapan */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/60 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Realisasi Serapan Anggaran Proker</span>
                <span className="font-bold text-slate-900">{activeProker.serapanPersen}% terserap</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-300 ${
                    activeProker.serapanPersen > 85 ? 'bg-rose-500' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${Math.min(100, activeProker.serapanPersen)}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-slate-400 text-sm">
            Belum ada Program Kerja. Silakan klik tombol "Input Proker Baru" di atas.
          </div>
        )}
      </div>

      {/* 4. SISTEM TAHAP 2: EVERDO CARDS MUTASI KAS UNTUK PROKER TERPILIH */}
      {activeProker && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 sm:p-6 space-y-6">
          {/* Header Row dengan Filter Kategori di Kanan */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Tahap 2: Catatan Mutasi Kas Proker
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-0.5">
                Uang Masuk &amp; Pengeluaran: {activeProker.title}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Mencatat uang masuk, belanja barang, kuitansi nota, dan peruntukan dana
              </p>
            </div>

            {/* Category Dropdown Filter */}
            <div className="w-full sm:w-64 md:w-72 shrink-0 self-start sm:self-center">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Filter Kategori
              </span>
              <DropdownSelect
                value={selectedTxCategory}
                onChange={setSelectedTxCategory}
                options={categoryFilterOptions}
                placeholder="Semua Kategori"
                align="right"
                triggerClassName="min-h-[38px] h-9.5 py-1.5 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full font-bold text-slate-800 hover:bg-white transition"
                contentClassName="w-64 sm:w-72 z-50 shadow-xl"
              />
            </div>
          </div>

          {/* Sub-navigation Tabs: Semua Mutasi, Uang Keluar (Belanja), Uang Masuk */}
          <div className="flex items-center gap-4 sm:gap-6 border-b border-slate-100 overflow-x-auto pb-px">
            {txTypeTabs.map(tab => {
              const isActive = selectedTxType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedTxType(tab.id)}
                  className={`flex items-center gap-2 pb-3 text-xs sm:text-sm font-bold transition-all relative cursor-pointer whitespace-nowrap ${
                    isActive ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    isActive ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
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

          {/* Section Heading: Pencarian & Tombol Catat Mutasi Kas */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <h4 className="text-sm sm:text-base font-bold text-slate-900">
                Rincian Pembukuan Kas
              </h4>
              <span className="text-xs text-slate-400 font-medium">
                ({filteredTransactions.length} mutasi dicatat)
              </span>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              {/* Search Box */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari transaksi / nota..."
                  value={searchTxQuery}
                  onChange={(e) => setSearchTxQuery(e.target.value)}
                  className="min-h-[34px] h-8.5 pl-8 pr-3 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 w-40 sm:w-48 transition"
                />
              </div>

              {canManage && (
                <button
                  type="button"
                  onClick={() => {
                    setFormTx(prev => ({ ...prev, targetProkerId: activeProker.id }));
                    setIsTxModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold transition active:scale-95 cursor-pointer shadow-2xs shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>+ Catat Mutasi Kas</span>
                </button>
              )}
            </div>
          </div>

          {/* 3-Column Card Grid (Konsep EverDo untuk Mutasi Kas & Belanja) */}
          {filteredTransactions.length === 0 ? (
            <div className="bg-slate-50/70 rounded-2xl border border-slate-200/80 p-8 text-center space-y-3">
              <p className="text-sm font-bold text-slate-700">Belum ada catatan mutasi kas untuk kriteria ini</p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Silakan catat uang masuk (termin fakultas, sponsor, iuran) atau uang keluar belanja logistik proker.
              </p>
              {canManage && (
                <button
                  type="button"
                  onClick={() => {
                    setFormTx(prev => ({ ...prev, targetProkerId: activeProker.id }));
                    setIsTxModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold transition active:scale-95 cursor-pointer shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Mulai Catat Mutasi Kas</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredTransactions.map((tx) => {
                const isIncome = tx.type === 'pemasukan';
                // Highlight jika pemasukan atau transaksi yang dipilih
                const isHighlighted = isIncome || selectedDetailTx?.id === tx.id;

                return (
                  <div
                    key={tx.id}
                    onClick={() => setSelectedDetailTx(tx)}
                    className={`rounded-2xl p-5 sm:p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between group text-left relative ${
                      isHighlighted
                        ? 'bg-emerald-50/50 border border-emerald-200/90 shadow-2xs hover:shadow-xs hover:border-emerald-300'
                        : 'bg-[#F8FAFC] border border-slate-200/70 hover:bg-white hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div>
                      {/* Baris Atas: Tanggal di kiri, Badge Jenis Mutasi di kanan */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Calendar className={`w-3.5 h-3.5 ${isHighlighted ? 'text-emerald-700' : 'text-slate-400'}`} />
                          <span className={`text-xs font-medium ${isHighlighted ? 'text-emerald-800' : 'text-slate-500'}`}>
                            {tx.date}
                          </span>
                        </div>

                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isIncome
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-50 text-rose-700 border border-rose-200/70'
                        }`}>
                          {isIncome ? 'Uang Masuk' : 'Uang Keluar'}
                        </span>
                      </div>

                      {/* Judul: Untuk Apa Dibelinya / Uraian Transaksi */}
                      <h4 className={`text-base font-bold leading-snug line-clamp-2 mt-3 mb-1.5 transition-colors ${
                        isHighlighted ? 'text-emerald-950' : 'text-slate-900 group-hover:text-emerald-700'
                      }`}>
                        {tx.description}
                      </h4>

                      {/* Kategori & Nomor Nota */}
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-4 flex-wrap">
                        <span className="font-semibold text-slate-700">{tx.category}</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-mono text-slate-400 text-[11px]">{tx.receiptNumber}</span>
                      </div>

                      {/* Metrik Nominal Transaksi */}
                      <div className={`pt-3.5 border-t flex items-end justify-between gap-3 ${
                        isHighlighted ? 'border-emerald-200/60' : 'border-slate-100'
                      }`}>
                        <div>
                          <span className="text-xs font-medium text-slate-400 block mb-0.5">
                            {isIncome ? 'Jumlah Dana Diterima' : 'Jumlah Belanja Keluar'}
                          </span>
                          <p className={`text-lg sm:text-xl font-black tracking-tight ${
                            isIncome ? 'text-emerald-600' : 'text-rose-600'
                          }`}>
                            {isIncome ? '+' : '-'} {formatRupiah(tx.nominal)}
                          </p>
                        </div>

                        {tx.receiptPhoto && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPreviewImage({
                                url: tx.receiptPhoto,
                                title: tx.category,
                                nota: tx.receiptNumber,
                                desc: tx.description
                              });
                            }}
                            className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1"
                          >
                            <Receipt className="w-3.5 h-3.5 text-slate-500" />
                            <span>Lihat Nota</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Footer Kartu: PIC Pencatat & Tombol Hapus */}
                    <div className={`mt-5 pt-3.5 border-t flex items-center justify-between gap-3 text-xs ${
                      isHighlighted ? 'border-emerald-200/70' : 'border-slate-200/70'
                    }`}>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <UserCheck className={`w-3.5 h-3.5 shrink-0 ${isHighlighted ? 'text-emerald-700' : 'text-slate-400'}`} />
                        <span className={`truncate text-xs font-medium ${isHighlighted ? 'text-emerald-800' : 'text-slate-500'}`}>
                          Oleh: <strong className={isHighlighted ? 'text-emerald-950' : 'text-slate-700'}>{tx.recordedBy || 'Bendahara'}</strong>
                        </span>
                      </div>

                      {canManage && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTransaction(activeProker.id, tx.id);
                          }}
                          className="text-slate-400 hover:text-rose-600 transition cursor-pointer p-1 rounded-lg hover:bg-rose-50"
                          title="Hapus catatan mutasi ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: CATAT TRANSAKSI MUTASI KAS (Uang Masuk / Keluar & Untuk Apa Dibelinya) */}
      {isTxModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/60 shrink-0">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">Catat Mutasi Kas Proker</h3>
                <p className="text-[11px] text-slate-500">
                  Untuk program kerja: <strong>{activeProker?.title || 'Program Kerja'}</strong>
                </p>
              </div>
              <button 
                type="button"
                onClick={() => {
                  setUploadError('');
                  setIsTxModalOpen(false);
                }} 
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddTransaction} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs sm:text-sm flex-1">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-800">Target Program Kerja</label>
                    <span className="text-[11px] text-slate-400">Pilih proker BPH / internal</span>
                  </div>
                  <DropdownSelect
                    value={formTx.targetProkerId}
                    onChange={(val) => setFormTx(prev => ({ ...prev, targetProkerId: val }))}
                    options={prokerDropdownOptions}
                    placeholder="Pilih Program Kerja"
                    triggerClassName="min-h-[42px] h-10 py-2 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full font-medium"
                    contentClassName="w-full z-50 shadow-xl max-h-60"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Jenis Mutasi</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormTx(prev => ({ 
                        ...prev, 
                        type: 'pengeluaran',
                        category: 'Konsumsi & Logistik Makanan'
                      }))}
                      className={`min-h-[40px] py-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        formTx.type === 'pengeluaran'
                          ? 'bg-rose-50 border-rose-300 text-rose-800 font-bold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <ArrowUpRight className="w-4 h-4 text-rose-600" />
                      <span>Uang Keluar (Belanja)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormTx(prev => ({ 
                        ...prev, 
                        type: 'pemasukan',
                        category: 'Dana Kemahasiswaan Fakultas'
                      }))}
                      className={`min-h-[40px] py-1.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        formTx.type === 'pemasukan'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                      <span>Uang Masuk (Penerimaan)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Kategori</label>
                    <DropdownSelect
                      value={formTx.category}
                      onChange={(val) => setFormTx(prev => ({ ...prev, category: val }))}
                      options={formTx.type === 'pemasukan' ? [
                        { value: 'Dana Kemahasiswaan Fakultas', label: 'Dana Kemahasiswaan' },
                        { value: 'Sponsorship Mitra', label: 'Sponsorship Mitra' },
                        { value: 'Iuran Pimpinan Parlemen', label: 'Iuran Pimpinan' },
                        { value: 'Iuran Wajib Anggota DPM', label: 'Iuran Wajib Anggota' },
                        { value: 'Kas Operasional Parlemen', label: 'Kas Operasional' },
                        { value: 'Hibah & Donatur Lainnya', label: 'Hibah / Donatur' }
                      ] : [
                        { value: 'Konsumsi & Logistik Makanan', label: 'Konsumsi & Logistik' },
                        { value: 'Percetakan & Palu Sidang', label: 'Percetakan & Dokumen' },
                        { value: 'Sewa Sound & Mic Delegate', label: 'Sewa Peralatan' },
                        { value: 'Publikasi & Banner Panggung', label: 'Publikasi & Banner' },
                        { value: 'ATK & Kesekretariatan', label: 'ATK' },
                        { value: 'Honorarium Pemateri', label: 'Honorarium Pemateri' },
                        { value: 'Biaya Tak Terduga', label: 'Biaya Tak Terduga' }
                      ]}
                      placeholder="Pilih Kategori"
                      triggerClassName="min-h-[42px] h-10 py-2 px-3 rounded-xl text-xs sm:text-sm bg-slate-50 border-slate-200 w-full"
                      contentClassName="w-full z-50 shadow-xl"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Nominal (Rp)</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs pointer-events-none">
                        Rp
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        placeholder="0"
                        value={formTx.nominal ? formatCurrencyInput(formTx.nominal) : ''}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '');
                          setFormTx(prev => ({
                            ...prev,
                            nominal: digits ? Number(digits).toLocaleString('id-ID') : ''
                          }));
                        }}
                        className="w-full min-h-[42px] h-10 pl-10 pr-3.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">
                    {formTx.type === 'pengeluaran' ? 'Untuk Apa Dibelinya / Uraian Belanja' : 'Keterangan Sumber Dana'}
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder={formTx.type === 'pengeluaran' ? "Contoh: Konsumsi 40 nasi kotak rapat presidium sidang..." : "Contoh: Pencairan termin 1 dari fakultas..."}
                    value={formTx.description}
                    onChange={(e) => setFormTx({ ...formTx, description: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Nomor Nota / Kwitansi (Opsional)</label>
                    <input
                      type="text"
                      placeholder="Contoh: NOTA-KTR-442"
                      value={formTx.receiptNumber}
                      onChange={(e) => setFormTx({ ...formTx, receiptNumber: e.target.value })}
                      className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Tanggal Transaksi</label>
                    <DatePickerDropdown
                      value={formTx.date}
                      onChange={(val) => setFormTx(prev => ({ ...prev, date: val }))}
                      placeholder="Pilih Tanggal Mutasi"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Foto Bukti Nota (Opsional)</label>
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleTxFileChange}
                    accept="image/*"
                    className="hidden" 
                  />

                  {uploadError && (
                    <p className="text-xs text-rose-600 font-bold mb-1.5">{uploadError}</p>
                  )}

                  {!formTx.receiptPhoto ? (
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border border-dashed border-slate-300 hover:border-slate-400 bg-slate-50 rounded-xl p-3 text-center cursor-pointer transition flex items-center justify-center gap-2"
                    >
                      <Camera className="w-4 h-4 text-slate-500" />
                      <span className="text-xs font-bold text-slate-700">Unggah foto nota (Maks. 5 MB)</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                      <div className="flex items-center gap-2 min-w-0">
                        <ImageIcon className="w-4 h-4 text-slate-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-800 truncate max-w-[200px]">
                          {formTx.receiptPhotoName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveTxPhoto}
                        className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setUploadError('');
                    setIsTxModalOpen(false);
                  }}
                  className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer active:scale-95 text-xs sm:text-sm transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer active:scale-95 text-xs sm:text-sm transition shadow-2xs"
                >
                  Simpan Mutasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: INPUT PROKER BARU */}
      {isAddProkerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/60 shrink-0">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">Input Program Kerja Baru</h3>
              </div>
              <button 
                type="button"
                onClick={() => setIsAddProkerModalOpen(false)} 
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddProker} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs sm:text-sm flex-1">
                {/* Opsi Pilih Cepat dari Proker BPH */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800 text-xs">Pilih dari Proker BPH (Otomatis Isi)</label>
                    <span className="text-[11px] text-slate-400">
                      {prokers.length > 0 ? `${prokers.length} proker terdaftar` : 'Belum ada proker BPH'}
                    </span>
                  </div>
                  <DropdownSelect
                    value={selectedBphImportId}
                    onChange={(val) => {
                      setSelectedBphImportId(val);
                      if (val) {
                        const target = prokers.find(p => p.id === val);
                        if (target) {
                          setFormNewProker({
                            title: target.title || '',
                            startDate: target.startDate || '',
                            endDate: target.endDate || target.startDate || '',
                            pic: target.pic || '',
                            rabTarget: target.rab ? Number(target.rab).toLocaleString('id-ID') : '',
                            description: target.description || ''
                          });
                        }
                      }
                    }}
                    options={bphProkerSelectOptions}
                    placeholder="Pilih Proker BPH untuk Auto-fill Form"
                    triggerClassName="min-h-[40px] h-10 py-1.5 px-3 rounded-xl text-xs bg-white border-slate-200 w-full font-medium"
                    contentClassName="w-full z-50 shadow-xl max-h-56"
                  />
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Pilih program kerja yang sudah dibuat BPH untuk mengisi formulir pembukuan kas secara otomatis.
                  </p>
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Nama Program Kerja</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Sidang Pleno Evaluasi Tengah Periode"
                    value={formNewProker.title}
                    onChange={(e) => setFormNewProker({ ...formNewProker, title: e.target.value })}
                    className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Tanggal Mulai Acara</label>
                    <DatePickerDropdown
                      value={formNewProker.startDate}
                      onChange={(val) => setFormNewProker(prev => ({ ...prev, startDate: val }))}
                      placeholder="Pilih Tanggal Mulai"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Tanggal Selesai (Opsional)</label>
                    <DatePickerDropdown
                      value={formNewProker.endDate}
                      onChange={(val) => setFormNewProker(prev => ({ ...prev, endDate: val }))}
                      placeholder="Pilih Tanggal Selesai"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-800 block mb-1">Target Anggaran (RAB Rp)</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs pointer-events-none">
                        Rp
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={formNewProker.rabTarget ? formatCurrencyInput(formNewProker.rabTarget) : ''}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '');
                          setFormNewProker(prev => ({
                            ...prev,
                            rabTarget: digits ? Number(digits).toLocaleString('id-ID') : ''
                          }));
                        }}
                        className="w-full min-h-[42px] h-10 pl-10 pr-3.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-slate-800 block mb-1">PIC / Penanggung Jawab</label>
                    <input
                      type="text"
                      placeholder="Nama bendahara proker"
                      value={formNewProker.pic}
                      onChange={(e) => setFormNewProker({ ...formNewProker, pic: e.target.value })}
                      className="w-full min-h-[42px] h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-800 block mb-1">Deskripsi Ringkas Kegiatan</label>
                  <textarea
                    rows={2}
                    placeholder="Gambaran umum pos kegiatan dan peruntukan dana..."
                    value={formNewProker.description}
                    onChange={(e) => setFormNewProker({ ...formNewProker, description: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 font-medium text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition resize-none"
                  />
                </div>
              </div>

              <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddProkerModalOpen(false)}
                  className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer active:scale-95 text-xs sm:text-sm transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer active:scale-95 text-xs sm:text-sm transition shadow-2xs"
                >
                  Buat Proker &amp; Lanjut Catat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PREVIEW FOTO BUKTI / KWITANSI */}
      {selectedPreviewImage && (
        <div 
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
          onClick={() => setSelectedPreviewImage(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-5 shadow-2xl border border-slate-100 space-y-3 animate-in zoom-in-95"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm sm:text-base">Foto Bukti Nota / Kwitansi</h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  {selectedPreviewImage.nota ? `Nomor: ${selectedPreviewImage.nota}` : selectedPreviewImage.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPreviewImage(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900/5 flex items-center justify-center p-2 max-h-[70vh]">
              <img 
                src={selectedPreviewImage.url} 
                alt="Bukti Foto Nota" 
                className="w-full h-auto max-h-[65vh] object-contain rounded-lg shadow-xs" 
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
              <span className="text-slate-500 font-medium truncate max-w-xs">{selectedPreviewImage.desc}</span>
              <button
                type="button"
                onClick={() => setSelectedPreviewImage(null)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: DETAIL LENGKAP MUTASI KAS */}
      {selectedDetailTx && (
        <div 
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
          onClick={() => setSelectedDetailTx(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-100 space-y-4 animate-in zoom-in-95"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  selectedDetailTx.type === 'pemasukan' 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                  {selectedDetailTx.type === 'pemasukan' ? 'Uang Masuk' : 'Uang Keluar'}
                </span>
                <p className="text-xs text-slate-400 mt-1">{selectedDetailTx.date} • {selectedDetailTx.receiptNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailTx(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Untuk Apa Dibelinya / Uraian
                </span>
                <p className="text-sm sm:text-base font-bold text-slate-900 mt-0.5 leading-relaxed">
                  {selectedDetailTx.description}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Nominal Transaksi</span>
                <span className={`text-lg font-black ${
                  selectedDetailTx.type === 'pemasukan' ? 'text-emerald-600' : 'text-rose-600'
                }`}>
                  {selectedDetailTx.type === 'pemasukan' ? '+' : '-'} {formatRupiah(selectedDetailTx.nominal)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>Kategori: <strong className="text-slate-700">{selectedDetailTx.category}</strong></span>
                <span>Oleh: <strong className="text-slate-700">{selectedDetailTx.recordedBy || 'Bendahara'}</strong></span>
              </div>

              {selectedDetailTx.receiptPhoto && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Foto Bukti Nota Fisik
                  </span>
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 max-h-48 flex items-center justify-center">
                    <img 
                      src={selectedDetailTx.receiptPhoto} 
                      alt="Nota" 
                      className="max-h-48 object-contain"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDetailTx(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition cursor-pointer"
              >
                Tutup Rincian
              </button>
            </div>
          </div>
        </div>
      )}

      {canManage && (
        <BendaharaSpreadsheetModal
          isOpen={isSpreadsheetModalOpen}
          onClose={() => setIsSpreadsheetModalOpen(false)}
          prokers={calculatedProkers}
          activeProkerId={currentSelectedId}
          currentUserName={currentUser?.name || 'Bendahara DPM'}
          sheetUrl={sheetUrl}
          onSaveSheetUrl={handleSaveSheetUrl}
          onImportTransactions={handleImportTransactions}
        />
      )}
    </div>
  );
}
