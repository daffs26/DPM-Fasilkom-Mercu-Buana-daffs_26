// Utilitas integrasi Excel (.xlsx), CSV/TSV, Paste Spreadsheet, dan Google Sheets
// khusus ruang kerja Bendahara Internal DPM FASILKOM UMB.

const TYPE_IN_WORDS = new Set(['pemasukan', 'masuk', 'kredit', 'in', 'income', 'debit_in', 'dana masuk']);
const TYPE_OUT_WORDS = new Set(['pengeluaran', 'keluar', 'belanja', 'out', 'expense', 'kredit_out', 'dana keluar']);

const DEFAULT_HEADERS = [
  'Tanggal',
  'Jenis',
  'Kategori',
  'Keterangan',
  'Nominal',
  'No Kuitansi',
  'Dicatat Oleh'
];

export function validateSpreadsheetUrl(rawUrl) {
  const clean = (rawUrl || '').trim();
  if (!clean) return { valid: false, message: 'Masukkan tautan Google Sheets terlebih dahulu.' };
  let parsed;
  try {
    parsed = new URL(clean);
  } catch {
    return { valid: false, message: 'Format URL tidak valid. Contoh: https://docs.google.com/spreadsheets/d/...' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, message: 'Gunakan tautan aman dengan awalan https://.' };
  }
  const isGoogleSheets = parsed.hostname === 'docs.google.com' && parsed.pathname.includes('/spreadsheets/');
  return {
    valid: true,
    url: parsed.toString(),
    isGoogleSheets
  };
}

export function toGoogleSheetsCsvUrl(rawUrl) {
  const check = validateSpreadsheetUrl(rawUrl);
  if (!check.valid || !check.isGoogleSheets) return null;

  const url = new URL(check.url);
  if (url.pathname.endsWith('/pub') && url.searchParams.get('output') === 'csv') {
    return url.toString();
  }
  const match = url.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (!match) return null;
  const sheetId = match[1];
  const gid = url.searchParams.get('gid') || (url.hash.match(/gid=(\d+)/)?.[1] || '');
  const gidPart = gid ? `&gid=${encodeURIComponent(gid)}` : '';
  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gidPart}`;
}

function parseDelimiterLine(line, delimiter) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function detectDelimiter(lines) {
  const sample = lines.slice(0, 5).join('\n');
  const tabs = (sample.match(/\t/g) || []).length;
  const semis = (sample.match(/;/g) || []).length;
  const commas = (sample.match(/,/g) || []).length;
  if (tabs >= semis && tabs >= commas && tabs > 0) return '\t';
  if (semis >= commas && semis > 0) return ';';
  return ',';
}

function parseNominal(raw) {
  const text = String(raw || '').trim();
  if (!text) return 0;
  // Hapus simbol mata uang & spasi
  let cleaned = text.replace(/rp\.?/gi, '').replace(/\s+/g, '');
  // Tangani desimal .00 atau ,00 di akhir
  cleaned = cleaned.replace(/[.,]\d{2}$/, '');
  const digits = cleaned.replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

function normalizeDate(raw) {
  const text = String(raw || '').trim();
  if (!text) {
    return new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  // Format ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const d = new Date(`${text}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    }
  }
  // Format DD/MM/YYYY atau DD-MM-YYYY
  const dmy = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const d = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    }
  }
  return text;
}

function normalizeType(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (TYPE_IN_WORDS.has(val) || val.includes('masuk') || val.includes('income')) return 'pemasukan';
  if (TYPE_OUT_WORDS.has(val) || val.includes('keluar') || val.includes('belanja') || val.includes('expense')) return 'pengeluaran';
  return 'pengeluaran';
}

function isHeaderRow(cells) {
  const joined = cells.join(' ').toLowerCase();
  return (
    (joined.includes('tanggal') || joined.includes('date')) &&
    (joined.includes('nominal') || joined.includes('jumlah') || joined.includes('keterangan') || joined.includes('jenis'))
  );
}

export function parseSpreadsheetText(rawText, fallbackAuthor = 'Bendahara DPM') {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { rows: [], skipped: 0, errors: ['Tidak ada baris data yang ditemukan.'], delimiter: ',' };
  }

  const delimiter = detectDelimiter(lines);
  const parsedLines = lines.map((line) => parseDelimiterLine(line, delimiter));

  let startIndex = 0;
  let colMap = null;
  if (isHeaderRow(parsedLines[0])) {
    const h = parsedLines[0].map((c) => c.toLowerCase());
    const find = (...keywords) => h.findIndex((cell) => keywords.some((k) => cell.includes(k)));
    colMap = {
      date: find('tanggal', 'tgl', 'date'),
      type: find('jenis', 'tipe', 'type', 'arus'),
      category: find('kategori', 'pos', 'category'),
      description: find('keterangan', 'uraian', 'deskripsi', 'description'),
      nominal: find('nominal', 'jumlah', 'nilai', 'biaya', 'harga', 'amount'),
      receiptNumber: find('kuitansi', 'kwitansi', 'nota', 'bukti', 'receipt'),
      recordedBy: find('dicatat', 'pic', 'petugas', 'oleh', 'author')
    };
    startIndex = 1;
  }

  const rows = [];
  const errors = [];
  let skipped = 0;
  const nowStamp = Date.now();

  for (let i = startIndex; i < parsedLines.length; i += 1) {
    const cells = parsedLines[i];
    if (cells.every((c) => !c)) {
      skipped += 1;
      continue;
    }

    const pick = (key, defaultIdx) => {
      if (colMap) {
        const idx = colMap[key];
        return idx >= 0 ? (cells[idx] ?? '') : '';
      }
      return cells[defaultIdx] ?? '';
    };

    const rawDate = pick('date', 0);
    const rawType = pick('type', 1);
    const rawCategory = pick('category', 2);
    const rawDesc = pick('description', 3);
    const rawNominal = pick('nominal', 4);
    const rawReceipt = pick('receiptNumber', 5);
    const rawAuthor = pick('recordedBy', 6);

    const nominal = parseNominal(rawNominal);
    const description = rawDesc.trim();

    if (!nominal || !description) {
      skipped += 1;
      errors.push(`Baris ${i + 1}: keterangan atau nominal kosong/tidak valid.`);
      continue;
    }

    rows.push({
      id: `tx-imp-${nowStamp}-${i}`,
      date: normalizeDate(rawDate),
      type: normalizeType(rawType),
      category: rawCategory.trim() || 'Operasional & Kesekretariatan',
      nominal,
      receiptNumber: rawReceipt.trim() || `IMP-${String(nowStamp).slice(-4)}-${i}`,
      receiptPhoto: null,
      receiptPhotoName: '',
      description,
      recordedBy: rawAuthor.trim() || fallbackAuthor
    });
  }

  return {
    rows,
    skipped,
    errors: errors.slice(0, 6),
    totalErrors: errors.length,
    delimiter: delimiter === '\t' ? 'TAB (Excel/Sheets)' : delimiter === ';' ? 'Titik Koma (;)' : 'Koma (,)'
  };
}

export function downloadBendaharaCsvTemplate() {
  const sampleRows = [
    DEFAULT_HEADERS,
    ['2026-12-22', 'pemasukan', 'Alokasi Dana Fakultas', 'Pencairan dana operasional termin 1', '1000000', 'KW-001', 'Bendahara DPM'],
    ['2026-12-23', 'pengeluaran', 'Konsumsi & Logistik Makanan', 'Konsumsi rapat pleno anggota', '250000', 'KW-002', 'Bendahara DPM']
  ];
  const csv = sampleRows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Template_Buku_Kas_Bendahara_DPM.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportBendaharaWorkbook({ prokers = [], activeProker = null, scope = 'all' }) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const list = scope === 'active' && activeProker ? [activeProker] : prokers;

  const headerStyle = {
    fontWeight: 'bold',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    align: 'center'
  };

  const summarySheet = [
    [
      { value: 'Program Kerja', ...headerStyle },
      { value: 'Periode', ...headerStyle },
      { value: 'PIC', ...headerStyle },
      { value: 'Status', ...headerStyle },
      { value: 'Target RAB', ...headerStyle },
      { value: 'Total Pemasukan', ...headerStyle },
      { value: 'Total Pengeluaran', ...headerStyle },
      { value: 'Sisa Kas', ...headerStyle },
      { value: 'Serapan (%)', ...headerStyle }
    ],
    ...list.map((p) => [
      { value: String(p.title || '-') },
      { value: String(p.period || '-') },
      { value: String(p.pic || '-') },
      { value: String(p.status || '-') },
      { type: Number, value: Number(p.rabTarget) || 0, format: '#,##0' },
      { type: Number, value: Number(p.totalPemasukan) || 0, format: '#,##0' },
      { type: Number, value: Number(p.totalPengeluaran) || 0, format: '#,##0' },
      { type: Number, value: Number(p.saldo) || 0, format: '#,##0' },
      { type: Number, value: (Number(p.serapanPersen) || 0) / 100, format: '0%' }
    ])
  ];

  const txRows = [];
  list.forEach((p) => {
    (p.transactions || []).forEach((tx) => {
      txRows.push([
        { value: String(p.title || '-') },
        { value: String(tx.date || '-') },
        { value: tx.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran' },
        { value: String(tx.category || '-') },
        { value: String(tx.description || '-') },
        { type: Number, value: Number(tx.nominal) || 0, format: '#,##0' },
        { value: String(tx.receiptNumber || '-') },
        { value: String(tx.recordedBy || '-') }
      ]);
    });
  });

  const mutasiSheet = [
    [
      { value: 'Program Kerja', ...headerStyle },
      { value: 'Tanggal', ...headerStyle },
      { value: 'Jenis', ...headerStyle },
      { value: 'Kategori', ...headerStyle },
      { value: 'Keterangan', ...headerStyle },
      { value: 'Nominal (Rp)', ...headerStyle },
      { value: 'No Kuitansi', ...headerStyle },
      { value: 'Dicatat Oleh', ...headerStyle }
    ],
    ...(txRows.length > 0
      ? txRows
      : [[
          { value: 'Belum ada transaksi mutasi kas.' },
          { value: '' }, { value: '' }, { value: '' }, { value: '' },
          { type: Number, value: 0 }, { value: '' }, { value: '' }
        ]])
  ];

  const safeName = (scope === 'active' && activeProker?.title
    ? activeProker.title.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 32)
    : 'Semua_Proker');

  await writeXlsxFile([summarySheet, mutasiSheet], {
    sheets: ['Ringkasan Proker', 'Mutasi Kas'],
    columns: [
      [{ width: 32 }, { width: 20 }, { width: 22 }, { width: 16 }, { width: 16 }, { width: 18 }, { width: 18 }, { width: 16 }, { width: 12 }],
      [{ width: 28 }, { width: 16 }, { width: 14 }, { width: 26 }, { width: 34 }, { width: 16 }, { width: 16 }, { width: 22 }]
    ],
    fileName: `Buku_Kas_Bendahara_${safeName}_${new Date().toISOString().split('T')[0]}.xlsx`
  });
}
