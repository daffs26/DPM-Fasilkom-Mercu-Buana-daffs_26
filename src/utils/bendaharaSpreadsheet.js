// Utilitas integrasi Excel (.xlsx), CSV/TSV, Paste Spreadsheet, dan Google Sheets
// khusus ruang kerja Bendahara Internal DPM FASILKOM UMB.

const TYPE_IN_WORDS = new Set(['pemasukan', 'masuk', 'kredit', 'in', 'income', 'debit_in', 'dana masuk']);
const TYPE_OUT_WORDS = new Set(['pengeluaran', 'keluar', 'belanja', 'out', 'expense', 'kredit_out', 'dana keluar']);
const DEFAULT_HEADERS = ['Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Nominal', 'No Kuitansi', 'Dicatat Oleh'];
const SHORT_DATE_OPTS = { day: '2-digit', month: 'short', year: 'numeric' };

const HEADER_STYLE = {
  fontWeight: 'bold',
  backgroundColor: '#0F172A',
  color: '#FFFFFF',
  align: 'center',
};

const COL_KEYWORDS = {
  date: ['tanggal', 'tgl', 'date'],
  type: ['jenis', 'tipe', 'type', 'arus'],
  category: ['kategori', 'pos', 'category'],
  description: ['keterangan', 'uraian', 'deskripsi', 'description'],
  nominal: ['nominal', 'jumlah', 'nilai', 'biaya', 'harga', 'amount'],
  receiptNumber: ['kuitansi', 'kwitansi', 'nota', 'bukti', 'receipt'],
  recordedBy: ['dicatat', 'pic', 'petugas', 'oleh', 'author'],
};

const DELIMITER_LABELS = { '\t': 'TAB (Excel/Sheets)', ';': 'Titik Koma (;)', ',': 'Koma (,)' };

const formatShortIndoDate = (date) => date.toLocaleDateString('id-ID', SHORT_DATE_OPTS);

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
  return { valid: true, url: parsed.toString(), isGoogleSheets };
}

export function toGoogleSheetsCsvUrl(rawUrl) {
  const check = validateSpreadsheetUrl(rawUrl);
  if (!check.valid || !check.isGoogleSheets) return null;

  const url = new URL(check.url);
  if (url.pathname.endsWith('/pub') && url.searchParams.get('output') === 'csv') return url.toString();

  const match = url.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (!match) return null;
  const gid = url.searchParams.get('gid') || url.hash.match(/gid=(\d+)/)?.[1] || '';
  return `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv${gid ? `&gid=${encodeURIComponent(gid)}` : ''}`;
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
  const count = (re) => (sample.match(re) || []).length;
  const tabs = count(/\t/g);
  const semis = count(/;/g);
  const commas = count(/,/g);
  if (tabs >= semis && tabs >= commas && tabs > 0) return '\t';
  if (semis >= commas && semis > 0) return ';';
  return ',';
}

function parseNominal(raw) {
  const text = String(raw || '').trim();
  if (!text) return 0;
  const cleaned = text.replace(/rp\.?/gi, '').replace(/\s+/g, '').replace(/[.,]\d{2}$/, '');
  const digits = cleaned.replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

function normalizeDate(raw) {
  const text = String(raw || '').trim();
  if (!text) return formatShortIndoDate(new Date());

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const d = new Date(`${text}T00:00:00`);
    if (!Number.isNaN(d.getTime())) return formatShortIndoDate(d);
  }
  const dmy = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const d = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    if (!Number.isNaN(d.getTime())) return formatShortIndoDate(d);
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
  const lines = String(rawText || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return { rows: [], skipped: 0, errors: ['Tidak ada baris data yang ditemukan.'], delimiter: ',' };
  }

  const delimiter = detectDelimiter(lines);
  const parsedLines = lines.map((line) => parseDelimiterLine(line, delimiter));
  const hasHeader = isHeaderRow(parsedLines[0]);
  const colMap = hasHeader
    ? Object.fromEntries(
        Object.entries(COL_KEYWORDS).map(([key, words]) => [
          key,
          parsedLines[0].findIndex((cell) => words.some((k) => cell.toLowerCase().includes(k))),
        ])
      )
    : null;

  const rows = [];
  const errors = [];
  let skipped = 0;
  const nowStamp = Date.now();
  const stampSuffix = String(nowStamp).slice(-4);

  for (let i = hasHeader ? 1 : 0; i < parsedLines.length; i += 1) {
    const cells = parsedLines[i];
    if (cells.every((c) => !c)) {
      skipped += 1;
      continue;
    }

    const pick = (key, defaultIdx) =>
      colMap ? (colMap[key] >= 0 ? (cells[colMap[key]] ?? '') : '') : (cells[defaultIdx] ?? '');

    const nominal = parseNominal(pick('nominal', 4));
    const description = pick('description', 3).trim();
    if (!nominal || !description) {
      skipped += 1;
      errors.push(`Baris ${i + 1}: keterangan atau nominal kosong/tidak valid.`);
      continue;
    }

    rows.push({
      id: `tx-imp-${nowStamp}-${i}`,
      date: normalizeDate(pick('date', 0)),
      type: normalizeType(pick('type', 1)),
      category: pick('category', 2).trim() || 'Operasional & Kesekretariatan',
      nominal,
      receiptNumber: pick('receiptNumber', 5).trim() || `IMP-${stampSuffix}-${i}`,
      receiptPhoto: null,
      receiptPhotoName: '',
      description,
      recordedBy: pick('recordedBy', 6).trim() || fallbackAuthor,
    });
  }

  return {
    rows,
    skipped,
    errors: errors.slice(0, 6),
    totalErrors: errors.length,
    delimiter: DELIMITER_LABELS[delimiter],
  };
}

export function downloadBendaharaCsvTemplate() {
  const sampleRows = [
    DEFAULT_HEADERS,
    ['2026-12-22', 'pemasukan', 'Alokasi Dana Fakultas', 'Pencairan dana operasional termin 1', '1000000', 'KW-001', 'Bendahara DPM'],
    ['2026-12-23', 'pengeluaran', 'Konsumsi & Logistik Makanan', 'Konsumsi rapat pleno anggota', '250000', 'KW-002', 'Bendahara DPM'],
  ];
  const csv = sampleRows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Template_Buku_Kas_Bendahara_DPM.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const makeHeaderRow = (labels) => labels.map((value) => ({ value, ...HEADER_STYLE }));
const numCell = (value, format = '#,##0') => ({ type: Number, value: Number(value) || 0, format });
const strCell = (value) => ({ value: String(value || '-') });

export async function exportBendaharaWorkbook({ prokers = [], activeProker = null, scope = 'all' }) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const list = scope === 'active' && activeProker ? [activeProker] : prokers;

  const summarySheet = [
    makeHeaderRow(['Program Kerja', 'Periode', 'PIC', 'Status', 'Target RAB', 'Total Pemasukan', 'Total Pengeluaran', 'Sisa Kas', 'Serapan (%)']),
    ...list.map((p) => [
      strCell(p.title),
      strCell(p.period),
      strCell(p.pic),
      strCell(p.status),
      numCell(p.rabTarget),
      numCell(p.totalPemasukan),
      numCell(p.totalPengeluaran),
      numCell(p.saldo),
      numCell((Number(p.serapanPersen) || 0) / 100, '0%'),
    ]),
  ];

  const txRows = list.flatMap((p) =>
    (p.transactions || []).map((tx) => [
      strCell(p.title),
      strCell(tx.date),
      { value: tx.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran' },
      strCell(tx.category),
      strCell(tx.description),
      numCell(tx.nominal),
      strCell(tx.receiptNumber),
      strCell(tx.recordedBy),
    ])
  );

  const mutasiSheet = [
    makeHeaderRow(['Program Kerja', 'Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Nominal (Rp)', 'No Kuitansi', 'Dicatat Oleh']),
    ...(txRows.length > 0
      ? txRows
      : [[{ value: 'Belum ada transaksi mutasi kas.' }, { value: '' }, { value: '' }, { value: '' }, { value: '' }, { type: Number, value: 0 }, { value: '' }, { value: '' }]]),
  ];

  const safeName =
    scope === 'active' && activeProker?.title
      ? activeProker.title.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 32)
      : 'Semua_Proker';

  await writeXlsxFile([summarySheet, mutasiSheet], {
    sheets: ['Ringkasan Proker', 'Mutasi Kas'],
    columns: [
      [32, 20, 22, 16, 16, 18, 18, 16, 12].map((width) => ({ width })),
      [28, 16, 14, 26, 34, 16, 16, 22].map((width) => ({ width })),
    ],
    fileName: `Buku_Kas_Bendahara_${safeName}_${new Date().toISOString().split('T')[0]}.xlsx`,
  });
}
