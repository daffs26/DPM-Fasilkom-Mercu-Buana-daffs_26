/**
 * Parser dokumen Proposal & LPJ sesuai Ketetapan KBM FASILKOM UMB
 * (No. CA/057/Skep/XI/2026) serta variasi dokumen nyata (Proposal & LPJ Sidang Umum).
 *
 * 100% client-side (gratis, tanpa API key, tanpa data dummy).
 * - DOCX: baca word/document.xml via jszip (presisi untuk tabel & baris baru dalam sel).
 * - PDF : ekstrak teks + koordinat X/Y via pdfjs-dist (lazy loaded).
 */

const ORDINAL_DAY_MAP = {
  pertama: 1, kesatu: 1, kedua: 2, ketiga: 3, keempat: 4,
  kelima: 5, keenam: 6, ketujuh: 7, kedelapan: 8, kesembilan: 9, kesepuluh: 10,
};

const ID_MONTHS = {
  januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6,
  juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12,
};

const MONTH_NAME_RE = 'januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember';
const SECTION_BOUNDARY_RE = /^(SUSUNAN\s+(?:JADWAL\s+)?ACARA|SUSUNAN\s+KEPANITIAAN|SUSUNAN\s+PANITIA|ANGGARAN\s+(?:BIAYA|DANA)|LAPORAN\s+KEUANGAN|LEMBAR\s+PENGESAHAN|DOKUMENTASI|BUKTI\s*-\s*BUKTI|DETAIL\s+PRODUK|CAPTURE\s+JARAK|SERTIFIKAT|LAMPIRAN\s+[IVX\d]+)/;
const RUNDOWN_STOP_RE = /^(SUSUNAN\s+KEPANITIAAN|SUSUNAN\s+PANITIA|ANGGARAN\s+(?:BIAYA|DANA)|LAPORAN\s+KEUANGAN|LEMBAR\s+PENGESAHAN|DOKUMENTASI|BUKTI\s*-\s*BUKTI|DETAIL\s+PRODUK|CAPTURE\s+JARAK|SERTIFIKAT|LAMPIRAN\s+[IVX\d]+)/i;
const FINANCE_STOP_RE = /^(MENGETAHUI|LAMPIRAN\s+[IVX\d]+|DOKUMENTASI|BUKTI\s*-\s*BUKTI|DETAIL\s+PRODUK|CAPTURE\s+JARAK|SERTIFIKAT|BAB\s+[IVX]+)/i;
const FINANCE_HEADING_RE = /^(ANGGARAN\s+(?:BIAYA|DANA)|LAPORAN\s+KEUANGAN)\b/i;
const PEMASUKAN_HEADING_RE = /^(?:[AB]\.\s*)?(PEMASUKAN|PENERIMAAN)\b/i;
const PENGELUARAN_HEADING_RE = /^(?:[AB]\.\s*)?PENGELUARAN\b/i;
const ROLE_CONTINUATION_RE = /^(jawab|fakultas|dpm|humas|prasarana|sarana|acara|dokumentasi|publikasi|konsumsi|logistik|dekorasi|perlengkapan|keamanan|dan\b)/i;
const TRAILING_ID_RE = /\(\s*(?:NIP\s*:\s*|NIM\s*:\s*)?(\d{6,15})\s*\)\s*$/i;
const DATE_TOKEN_RE = /^\d{1,2}(?:\s*-\s*\d{1,2})?[\/.-]\d{1,2}[\/.-]\d{2,4}$/;
const LEADING_DATE_RE = /^(\d{1,2}(?:\s*-\s*\d{1,2})?[\/.-]\d{1,2}[\/.-]\d{2,4})\s+(.+)$/;
const KETUA_PELAKSANA_RE = /^ketua\s+pelaksana$/i;
const PANITIA_HEADER_TOKENS = new Set(['NO', 'NO.', 'N', 'O', 'JABATAN', 'NAMA', 'DIVISI']);

const NOISE_PATTERNS = [
  /072\.423\.4\.03\.01/i,
  /UMB\s+TERAKREDITASI/i,
  /BAN[\s-]*PT/i,
  /KAMPUS\s+MENARA\s+BHAKTI/i,
  /Jl\.?\s*Raya\s+Meruya\s+Selatan/i,
  /Sekretariat\s*:?\s*Gedung\s+[A-Z]\s+[Ll]antai\s*\d+/i,
  /mercubuana\.ac\.id/i,
  /umb@mercubuana\.ac\.id/i,
  /himsisfo\.mercubuana@gmail\.com/i,
  /Telp\.?\s*021\s*584/i,
  /Fax\.?\s*021\s*584/i,
  /\b0899\s*8675\s*881\b/i,
  /\(Bagus\s+Budi\s+Darmawan\)/i,
];

export function isNoiseLine(text) {
  const clean = String(text || '').trim();
  return !clean || NOISE_PATTERNS.some((re) => re.test(clean));
}

export function normalizeWhitespace(text) {
  return String(text || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function parseRupiahValue(raw) {
  if (raw == null) return null;
  let cleaned = String(raw)
    .replace(/[\r\n]+/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/Rp\.?\s*/gi, 'Rp ')
    .replace(/[,-]+\s*$/g, '')
    .trim();
  if (!cleaned) return null;

  // Satukan spasi akibat pemecahan text-run PDF di dalam nominal Rupiah:
  // "Rp3 .900.000" -> "Rp3.900.000", "Rp6 30.000" -> "Rp630.000", "Rp75 .000" -> "Rp75.000"
  let prevCleaned = '';
  while (cleaned !== prevCleaned) {
    prevCleaned = cleaned;
    cleaned = cleaned.replace(/(Rp\s*[\d.,]+)\s*([.,]\s*\d+)/gi, (m, p1, p2) => {
      const compact = `${p1}${p2.replace(/\s+/g, '')}`;
      return compact === m ? m : compact;
    });
    cleaned = cleaned.replace(/(Rp\s*[\d.,]+)\s+(\d{1,3}(?:\.\d{3})+)/gi, '$1$2');
    cleaned = cleaned.replace(/(Rp\s*[\d.]+)\s+(\d{2,3})(?=[.,\s)]|$)/gi, (m, p1, p2) => {
      // Hindari menggabung tahun 4 digit; gabung hanya jika membentuk grup ribuan valid
      const digitsOnly = p1.replace(/[^\d]/g, '');
      return p2.length === 3 && digitsOnly.length <= 3 ? `${p1}${p2}` : m;
    });
  }

  if (/^[\d\s.,]+$/.test(cleaned)) cleaned = cleaned.replace(/\s+/g, '');

  const rpMatch = cleaned.match(/Rp\s*([\d.,]+)/i);
  const numCandidate = rpMatch
    ? rpMatch[1]
    : cleaned.match(/^([\d]{1,3}(?:\.\d{3})+|\d{4,})(?:,\d{1,2})?$/)?.[1];
  if (!numCandidate) return null;

  const val = Number(numCandidate.replace(/\./g, '').replace(/,\d+$/, ''));
  return Number.isFinite(val) && val >= 0 ? val : null;
}

export function parseDayHeader(line) {
  const clean = normalizeWhitespace(line);
  if (!clean) return null;

  const wordMatch = clean.match(
    /^Hari\s+(?:ke[\s-]*)?(pertama|kesatu|kedua|ketiga|keempat|kelima|keenam|ketujuh|kedelapan|kesembilan|kesepuluh|\d+)\b(?:\s*\(([^)]+)\))?/i
  );
  if (wordMatch) {
    const rawNum = wordMatch[1].toLowerCase();
    const day = ORDINAL_DAY_MAP[rawNum] || Number(rawNum) || null;
    if (day) return { day, dateLabel: wordMatch[2] ? wordMatch[2].trim() : '' };
  }

  const dayEngMatch = clean.match(/^Day\s+(\d+)\b(?:\s*\(([^)]+)\))?/i);
  if (dayEngMatch) return { day: Number(dayEngMatch[1]), dateLabel: dayEngMatch[2] ? dayEngMatch[2].trim() : '' };

  // Format HIMSISFO/umum: "Rabu, 16 Desember 2026" atau "16 Desember 2026"
  const idDateRe = new RegExp(`^(?:(?:Senin|Selasa|Rabu|Kamis|Jum'?at|Sabtu|Minggu),?\\s+)?(\\d{1,2}\\s+(?:${MONTH_NAME_RE})\\s+\\d{4})$`, 'i');
  if (idDateRe.test(clean)) return { day: null, dateLabel: clean };

  return null;
}

const fmtTime = (h1, m1, h2, m2) => `${h1.padStart(2, '0')}:${m1} - ${h2.padStart(2, '0')}:${m2}`;

export function parseTimeRange(text) {
  const match = normalizeWhitespace(text).match(/^(\d{1,2})[.:](\d{2})\s*(?:-|s\/?d\.?|sampai)\s*(\d{1,2})[.:](\d{2})(?:\s*WIB)?$/i);
  return match ? fmtTime(match[1], match[2], match[3], match[4]) : null;
}

function extractLeadingTimeRange(line) {
  const match = normalizeWhitespace(line).match(/^(\d{1,2})[.:](\d{2})\s*(?:-|s\/?d\.?|sampai)\s*(\d{1,2})[.:](\d{2})(?:\s*WIB)?\s+(.+)$/i);
  return match ? { time: fmtTime(match[1], match[2], match[3], match[4]), rest: match[5].trim() } : null;
}

export function detectDocumentType(fullText) {
  const head = String(fullText || '').slice(0, 6000);
  if (
    /LEMBAR\s+PEMERIKSAAN\s+DAN\s+PERSETUJUAN\s+LAPORAN\s+PERTANGGUNG\s*JAWABAN/i.test(head) ||
    /LAPORAN\s+PERTANGGUNG\s*JAWABAN\s+KEGIATAN/i.test(head) ||
    /PERIHAL\s*:?\s*LAPORAN\s+PERTANGGUNG\s*JAWABAN/i.test(head)
  ) return 'lpj';
  if (
    /HALAMAN\s+KONFIRMASI\s+KONSULTASI/i.test(head) ||
    /USULAN\s+KEGIATAN/i.test(head) ||
    /PERIHAL\s*:?\s*PERMOHONAN\s+DANA/i.test(head)
  ) return 'proposal';
  return 'unknown';
}

export function parseHeaderSummaryTotals(fullText) {
  const text = String(fullText || '').replace(/[\r\n]+/g, '\n');
  const findAmount = (re) => {
    const m = text.match(re);
    return m ? parseRupiahValue(m[1]) : null;
  };
  return {
    biayaDiajukan: findAmount(/Biaya\s+yang\s+diajukan\s*:?\s*(Rp\.?\s*[\d.]+)/i),
    totalBiayaKegiatan: findAmount(/Total\s+Biaya\s+Kegiatan\s*:?\s*(Rp\.?\s*[\d.]+)/i),
    totalPenerimaanDana: findAmount(/Total\s+Penerimaan\s+Dana\s*:?\s*(Rp\.?\s*[\d.]+)/i),
    totalPengeluaranDana: findAmount(/Total\s+Pengeluaran\s+Dana\s*:?\s*(Rp\.?\s*[\d.]+)/i),
  };
}

const isSectionBoundaryHeading = (line) => {
  const clean = normalizeWhitespace(line).toUpperCase();
  return Boolean(clean) && SECTION_BOUNDARY_RE.test(clean);
};

const isGrandTotalRowLabel = (text) =>
  /^(TOTAL\s+(?:BIAYA|PENGELUARAN|PEMASUKAN|PENERIMAAN|ANGGARAN|KESELURUHAN|AKHIR)|JUMLAH\s+TOTAL|GRAND\s+TOTAL)\b/i.test(
    normalizeWhitespace(text)
  );

const isTotalRowLabel = (text) =>
  /^(?:SUB\s*TOTAL|TOTAL|GRAND\s+TOTAL|JUMLAH\s+TOTAL)(?:\s+(?:BIAYA|PENGELUARAN|PEMASUKAN|PENERIMAAN|ANGGARAN|KESELURUHAN|AKHIR|DANA))?(?:\s*[:|-]?\s*Rp\.?|\s*$|\s+[\d.]+)/i.test(
    normalizeWhitespace(text)
  );

function isRabJunkFragment(text) {
  const clean = normalizeWhitespace(text);
  return (
    !clean ||
    clean.length < 3 ||
    /^[-–—.,:/()]+$/.test(clean) ||
    /^Rp\.?$/i.test(clean) ||
    /^(?:\(?\s*pajak\b|\d{1,2}\s*%\s*\)?$)/i.test(clean) ||
    /^[\d.,]+\s*(?:%|persen)?\)?$/i.test(clean)
  );
}

function isRabCategoryCandidate(text) {
  const clean = normalizeWhitespace(text);
  if (isRabJunkFragment(clean) || isTotalRowLabel(clean) || /^Terbilang\s*:/i.test(clean)) return false;
  if (parseRupiahValue(clean) !== null || /^Rp\.?\s*\d/i.test(clean) || /\bpajak\b/i.test(clean)) return false;
  if (clean.length > 80 || /^\d+\.?$/.test(clean) || !/^[A-Z]/.test(clean)) return false;
  if (/^(mengetahui|kepala|bendahara|dewan|himpunan|fakultas|universitas|ketua|sekretaris|wakil|nim\.?|nip\.?|jakarta\b)/i.test(clean)) return false;
  if (/[.:;]\s*$/.test(clean) && clean.split(/\s+/).length > 5) return false;
  return true;
}

function isTableHeaderRow(cells) {
  const joined = cells.map((c) => normalizeWhitespace(c).toUpperCase()).join(' | ');
  return /^(N\s*O|NO\.?|NO\.\s*BUKTI)\b/.test(joined) && /(ITEM|KETERANGAN|SUMBER|JABATAN|URAIAN|POS|HARGA|JUMLAH|DANA|TANGGAL|NAMA)/i.test(joined);
}

const isDateToken = (text) => DATE_TOKEN_RE.test(normalizeWhitespace(text));

const extractTrailingId = (text) => {
  const match = text.match(TRAILING_ID_RE);
  return match ? { id: match[1], rest: text.slice(0, match.index).trim() } : { id: '', rest: text };
};

/** Parse Susunan Acara (Rundown) dari array blocks terurut. */
export function parseRundownFromBlocks(blocks) {
  const items = [];
  let inSection = false;
  let skipPreEventDay = false;
  let currentDay = 1;
  let currentDateLabel = '';
  const seenDateLabels = [];

  const applyDayHeader = (dayHeader) => {
    skipPreEventDay = false;
    const key = (dayHeader.dateLabel || '').toLowerCase();
    if (dayHeader.day) {
      currentDay = dayHeader.day;
      if (key && !seenDateLabels.includes(key)) seenDateLabels.push(key);
    } else {
      const existingIdx = seenDateLabels.indexOf(key);
      currentDay = existingIdx !== -1 ? existingIdx + 1 : seenDateLabels.push(key);
    }
    currentDateLabel = dayHeader.dateLabel;
  };

  const pushInline = (text) => {
    const inline = extractLeadingTimeRange(text);
    if (!inline) return false;
    items.push({ day: currentDay, dateLabel: currentDateLabel, time: inline.time, session: inline.rest, pic: '', note: '' });
    return true;
  };

  const appendContinuation = (text) => {
    if (items.length === 0) return;
    const clean = normalizeWhitespace(text);
    if (!clean || clean.length < 2 || clean.length > 180) return;
    if (isNoiseLine(clean) || isSectionBoundaryHeading(clean) || parseDayHeader(clean) !== null) return;
    if (/^\d{1,3}\.?$/.test(clean) || /^(NO\.?|WAKTU|JAM|PUKUL|KEGIATAN|AGENDA|ACARA|PIC|SUSUNAN|LAMPIRAN|HALAMAN|MENGETAHUI|TABEL)\b/i.test(clean)) return;
    items[items.length - 1].session = `${items[items.length - 1].session} ${clean}`.trim();
  };

  const processRow = (cells) => {
    const cleanCells = cells.map(normalizeWhitespace).filter(Boolean);
    if (cleanCells.length === 0) return;
    const joined = cleanCells.join(' ');

    if (/^Hari\s+(?:Keberangkatan|Persiapan)\b/i.test(joined) && cleanCells.length <= 2) {
      skipPreEventDay = true;
      return;
    }
    const dayHeader = parseDayHeader(joined);
    if (dayHeader && cleanCells.length <= 2) {
      applyDayHeader(dayHeader);
      return;
    }
    if (skipPreEventDay) return;
    if (/^(NO\.?|WAKTU|JAM|PUKUL|KEGIATAN|AGENDA|ACARA|PIC)\b/i.test(cleanCells[0]) && !parseTimeRange(cleanCells[0])) return;

    const timeIdx = cleanCells.findIndex((c) => parseTimeRange(c) !== null);
    if (timeIdx !== -1) {
      const session = cleanCells[timeIdx + 1] || '';
      if (session) {
        items.push({
          day: currentDay,
          dateLabel: currentDateLabel,
          time: parseTimeRange(cleanCells[timeIdx]),
          session,
          pic: cleanCells[timeIdx + 2] || '',
          note: cleanCells[timeIdx + 3] || '',
        });
      }
      return;
    }

    if (!pushInline(joined) && cleanCells.length === 1) appendContinuation(cleanCells[0]);
  };

  for (const block of blocks) {
    if (block.type === 'paragraph') {
      const text = normalizeWhitespace(block.text);
      if (isNoiseLine(text)) continue;

      if (/^SUSUNAN\s+(?:JADWAL\s+)?ACARA\b/i.test(text)) {
        inSection = true;
        continue;
      }
      if (!inSection) continue;

      if (/^Hari\s+(?:Keberangkatan|Persiapan)\b/i.test(text)) {
        skipPreEventDay = true;
        continue;
      }
      const dayHeader = parseDayHeader(text);
      if (dayHeader) {
        applyDayHeader(dayHeader);
        continue;
      }
      if (RUNDOWN_STOP_RE.test(text)) {
        inSection = false;
        skipPreEventDay = false;
        continue;
      }
      if (!skipPreEventDay && !pushInline(text)) appendContinuation(text);
    } else if (block.type === 'table' && inSection) {
      for (const row of block.rows) processRow(row);
    }
  }

  return items;
}

function collectRowLabel(cells, stopIdx, trackDate = false) {
  let date = '';
  const parts = [];
  for (let i = 0; i < stopIdx; i++) {
    const cell = cells[i];
    if (!cell || (i === 0 && /^\d{1,4}\.?$/.test(cell)) || /^Rp\.?$/i.test(cell)) continue;
    if (isDateToken(cell)) {
      if (trackDate && !date) date = cell;
      continue;
    }
    parts.push(cell);
  }
  return { label: parts.join(' ').replace(/\s+Rp\.?$/i, '').trim(), date };
}

function findNumericColsRightToLeft(cells) {
  const cols = [];
  for (let i = cells.length - 1; i >= 0; i--) {
    const val = parseRupiahValue(cells[i]);
    if (val !== null) cols.push({ idx: i, val });
  }
  return cols;
}

/** Parse RAB / Laporan Keuangan (PEMASUKAN & PENGELUARAN) dari array blocks terurut. */
export function parseRabFromBlocks(blocks) {
  const pemasukan = [];
  const pengeluaran = [];
  const categorySubtotals = [];
  let totalPemasukanDetected = null;
  let totalPengeluaranDetected = null;

  let inFinanceSection = false;
  let mode = null; // 'pemasukan' | 'pengeluaran' | null
  let currentCategory = '';
  let currentCategoryStartIdx = 0;

  const recordCategorySubtotal = (expectedAmount) => {
    if (!currentCategory || expectedAmount === null) return;
    const catItems = pengeluaran.slice(currentCategoryStartIdx);
    if (catItems.length === 0) return;
    const actual = catItems.reduce((acc, it) => acc + (Number(it.subtotal) || 0), 0);
    categorySubtotals.push({ category: currentCategory, expected: expectedAmount, actual, diff: actual - expectedAmount, ok: actual === expectedAmount });
  };

  const handleTotal = (text, val) => {
    if (val === null) return;
    if (mode === 'pemasukan') {
      if (isGrandTotalRowLabel(text) || totalPemasukanDetected === null) totalPemasukanDetected = val;
    } else if (mode === 'pengeluaran') {
      if (isGrandTotalRowLabel(text)) totalPengeluaranDetected = val;
      else recordCategorySubtotal(val);
    }
  };

  const processPemasukanRow = (rawCells) => {
    const cells = rawCells.map(normalizeWhitespace);
    const nonEmpty = cells.filter(Boolean);
    if (nonEmpty.length === 0) return;
    const joined = nonEmpty.join(' ');
    if (isTableHeaderRow(nonEmpty) || /^Terbilang\s*:/i.test(joined)) return;

    if (isTotalRowLabel(joined)) {
      const amounts = nonEmpty.map(parseRupiahValue).filter((v) => v !== null);
      if (amounts.length > 0) handleTotal(joined, amounts[amounts.length - 1]);
      return;
    }

    const numericCols = findNumericColsRightToLeft(cells);
    if (numericCols.length === 0) return;

    const { label } = collectRowLabel(cells, numericCols[0].idx, false);
    if (!label || isTotalRowLabel(label) || /^sub\s*total$/i.test(label)) return;
    pemasukan.push({ source: label, amount: numericCols[0].val });
  };

  const processPengeluaranRow = (rawCells) => {
    const cells = rawCells.map(normalizeWhitespace);
    const nonEmpty = cells.filter(Boolean);
    if (nonEmpty.length === 0) return;
    const joined = nonEmpty.join(' ');
    if (isTableHeaderRow(nonEmpty) || /^Terbilang\s*:/i.test(joined) || isRabJunkFragment(joined)) return;

    if (nonEmpty.length === 1 && PEMASUKAN_HEADING_RE.test(nonEmpty[0])) {
      mode = 'pemasukan';
      return;
    }
    if (nonEmpty.length === 1 && PENGELUARAN_HEADING_RE.test(nonEmpty[0])) {
      mode = 'pengeluaran';
      currentCategory = '';
      return;
    }

    if (isTotalRowLabel(joined)) {
      const amounts = nonEmpty.map(parseRupiahValue).filter((v) => v !== null);
      if (amounts.length > 0) handleTotal(joined, amounts[amounts.length - 1]);
      return;
    }

    const numericCols = findNumericColsRightToLeft(cells);
    if (numericCols.length === 0) {
      const catText = nonEmpty.length === 1 ? nonEmpty[0] : (nonEmpty.length === 2 && /^\d{1,3}\.?$/.test(nonEmpty[0]) ? nonEmpty[1] : '');
      if (catText && isRabCategoryCandidate(catText)) {
        currentCategory = catText;
        currentCategoryStartIdx = pengeluaran.length;
      }
      return;
    }

    const subtotal = numericCols[0].val;
    const unitPrice = numericCols.length >= 2 && numericCols[1].idx < numericCols[0].idx ? numericCols[1].val : null;
    const stopIdx = unitPrice !== null ? numericCols[1].idx : numericCols[0].idx;
    let { label: itemName, date } = collectRowLabel(cells, stopIdx, true);

    if (!date) {
      const leadingDate = itemName.match(LEADING_DATE_RE);
      if (leadingDate) {
        date = leadingDate[1];
        itemName = leadingDate[2].trim();
      }
    }
    if (!itemName || isTotalRowLabel(itemName) || /^sub\s*total$/i.test(itemName)) return;

    pengeluaran.push({
      pos: itemName,
      category: currentCategory || 'Umum',
      date,
      unitPrice,
      subtotal,
      desc: [currentCategory ? `Kategori: ${currentCategory}` : '', date ? `Tanggal: ${date}` : ''].filter(Boolean).join(' | '),
    });
  };

  for (const block of blocks) {
    if (block.type === 'paragraph') {
      const text = normalizeWhitespace(block.text);
      if (isNoiseLine(text)) continue;

      if (FINANCE_HEADING_RE.test(text)) {
        inFinanceSection = true;
        mode = null;
        currentCategory = '';
        continue;
      }
      if (!inFinanceSection) continue;

      if (PEMASUKAN_HEADING_RE.test(text)) { mode = 'pemasukan'; continue; }
      if (PENGELUARAN_HEADING_RE.test(text)) { mode = 'pengeluaran'; currentCategory = ''; continue; }
      if (FINANCE_STOP_RE.test(text)) { inFinanceSection = false; mode = null; continue; }

      if ((mode === 'pemasukan' || mode === 'pengeluaran') && isTotalRowLabel(text)) {
        handleTotal(text, parseRupiahValue(text));
        continue;
      }
      if (mode === 'pengeluaran' && isRabCategoryCandidate(text)) {
        currentCategory = text;
        currentCategoryStartIdx = pengeluaran.length;
      }
    } else if (block.type === 'table' && inFinanceSection) {
      // Auto-detect mode HANYA dari header kolom / judul sub-seksi eksplisit (\bSUMBER\b agar "Narasumber" aman)
      const firstRowCells = block.rows[0] || [];
      const firstRowJoined = firstRowCells.map(normalizeWhitespace).join(' ');
      if (PEMASUKAN_HEADING_RE.test(firstRowJoined) && firstRowCells.length <= 2) {
        mode = 'pemasukan';
      } else if (PENGELUARAN_HEADING_RE.test(firstRowJoined) && firstRowCells.length <= 2) {
        mode = 'pengeluaran';
      } else if (isTableHeaderRow(firstRowCells)) {
        if (/\b(SUMBER|PENERIMAAN|PEMASUKAN)\b/i.test(firstRowJoined) && !/\b(PENGELUARAN|ITEM)\b/i.test(firstRowJoined)) {
          mode = 'pemasukan';
        } else if (/\b(ITEM|PENGELUARAN)\b/i.test(firstRowJoined)) {
          mode = 'pengeluaran';
        }
      }

      for (const row of block.rows) {
        if (mode === 'pemasukan') processPemasukanRow(row);
        else if (mode === 'pengeluaran') processPengeluaranRow(row);
      }
    }
  }

  return { pemasukan, pengeluaran, categorySubtotals, totalPemasukanDetected, totalPengeluaranDetected };
}

function splitNameLines(nameBlock) {
  const splitNames = String(nameBlock || '')
    .split(/\r?\n+/)
    .map((line) => normalizeWhitespace(line).replace(/^\d+[.)]\s*/, '').trim())
    .filter((line) => line.length >= 2 && !/^NIM\.?/i.test(line));

  if (splitNames.length === 1 && /\b2\.\s+[A-Z]/.test(splitNames[0])) {
    return splitNames[0].split(/\s*(?=\d+\.\s+)/).map((s) => s.replace(/^\d+\.\s*/, '').trim()).filter((s) => s.length >= 2);
  }
  return splitNames;
}

function makePanitiaEntry(role, name, { nim = '', division = '' } = {}) {
  const cleanRole = normalizeWhitespace(role).replace(/^\d{1,3}\.\s*/, '').trim();
  const normalizedName = normalizeWhitespace(name);
  const extracted = nim ? { id: normalizeWhitespace(nim), rest: normalizedName } : extractTrailingId(normalizedName);
  return {
    role: cleanRole,
    name: extracted.rest,
    division: division || (/^(?:Sie\.?|DIVISI)\b/i.test(cleanRole) ? cleanRole : 'Panitia Pelaksana'),
    contact: '-',
    nim: extracted.id,
  };
}

/**
 * Parse Susunan Kepanitiaan dari array blocks terurut (DOCX maupun PDF).
 * Mendukung format DPM ("[No, Jabatan, Nama]"), HIMSISFO ("Jabatan : Nama (NIM)" & "DIVISI ..."),
 * serta tabel BEM ("Organizing of Committee\nKetua Pelaksana" & "Sie Acara\nKoordinator").
 */
export function parsePanitiaFromBlocks(blocks) {
  const items = [];
  let inSection = false;
  let pendingSusunan = false;
  let lastRole = '';
  let currentDivision = '';

  const isPanitiaHeaderToken = (text) => PANITIA_HEADER_TOKENS.has(normalizeWhitespace(text).replace(/\s+/g, '').toUpperCase());
  const isIgnorable = (text) =>
    !text ||
    isNoiseLine(text) ||
    /^(SIDANG|KELUARGA\s+BESAR|UNIVERSITAS\s+MERCU|FAKULTAS\s+ILMU|PERIODE|\(?SU\)?$|ORGANIZING\s+(?:OF\s+)?COMMITTEE)/i.test(text) ||
    isPanitiaHeaderToken(text);

  const resetSection = (active) => {
    inSection = active;
    pendingSusunan = false;
    lastRole = '';
    currentDivision = '';
  };

  const parseKeyValuePanitia = (roleRaw, valRaw) => {
    const role = normalizeWhitespace(roleRaw).replace(/:\s*$/, '').trim();
    const rawVal = normalizeWhitespace(valRaw).replace(/^:\s*/, '').trim();
    if (!role || !rawVal || isIgnorable(role)) return false;
    if (!/^(Pelindung|Penasehat|Penasihat|Pembina|Penanggung\s+Jawab|Ketua\s+Pelaksana|Wakil\s+Ketua(?:\s+Pelaksana)?|Sekretaris|Bendahara|Koordinator\b|Anggota\b|Sie\.?\b)/i.test(role)) return false;

    const { id: nim, rest } = extractTrailingId(rawVal);
    const parenNameMatch = rest.match(/\(([^()]{4,})\)\s*$/);
    const val = parenNameMatch && /(Dekan|Pembina|Kepala|Ketua\s+Divisi|Wakil\s+Dekan)/i.test(rest) ? parenNameMatch[1].trim() : rest;
    if (val.length < 2) return false;

    lastRole = role;
    items.push(makePanitiaEntry(role, val, { nim, division: currentDivision }));
    return true;
  };

  for (const block of blocks) {
    if (block.type === 'paragraph') {
      const text = normalizeWhitespace(block.text);
      if (isNoiseLine(text)) continue;

      if (/^SUSUNAN\s+(?:KE)?PANITIA(?:AN)?\b/i.test(text)) { resetSection(true); continue; }
      if (/^SUSUNAN$/i.test(text)) { pendingSusunan = true; continue; }
      if (pendingSusunan) {
        pendingSusunan = false;
        if (/^(?:KE)?PANITIA(?:AN)?\b/i.test(text)) { resetSection(true); continue; }
      }
      if (!inSection) continue;

      if (isSectionBoundaryHeading(text) && !/^SUSUNAN\s+(?:KE)?PANITIA/i.test(text)) { resetSection(false); continue; }
      if (isIgnorable(text) || /^NIM\.?/i.test(text)) continue;

      if (/^DIVISI\s+[A-Z]/i.test(text) && text.length <= 60 && !text.includes(':')) {
        currentDivision = text;
        lastRole = `Anggota ${text}`;
        continue;
      }

      const kvMatch = text.match(/^([^:]{2,40})\s*:\s*(.+)$/);
      if (kvMatch && parseKeyValuePanitia(kvMatch[1], kvMatch[2])) continue;

      // Baris pejabat multi-baris HIMSISFO: "(Dr. Bambang...)" lalu "(NIP : 105700268)" atau "(41824010060)"
      if (items.length > 0 && /^\([^()]+\)$/.test(text)) {
        const inner = text.slice(1, -1).trim();
        const lastItem = items[items.length - 1];
        const idOnlyMatch = inner.match(/^(?:NIP|NIM)\s*:\s*(\d{6,15})$|^(\d{6,15})$/i);
        if (idOnlyMatch) {
          if (!lastItem.nim) lastItem.nim = idOnlyMatch[1] || idOnlyMatch[2];
          continue;
        }
        if (/^(Pelindung|Penasehat|Penasihat|Pembina|Penanggung\s+Jawab)/i.test(lastItem.role) && /(Dekan|Pembina|Kepala|Ketua\s+Divisi|Wakil\s+Dekan)/i.test(lastItem.name) && inner.length >= 4) {
          lastItem.name = inner;
          continue;
        }
      }

      // Baris 1-baris bernomor tergabung di PDF
      const mergedNumRoleMatch = text.match(/^\d{1,2}\.\s*(Pelindung|Penasihat|Penasehat|Pembina|Penanggung\s+Jawab(?:\s+(?:Fakultas|DPM|BEM|HIMSISFO|HiMTI|Ormawa))?|Ketua\s+Pelaksana|Ketua\s+Sidang|Wakil\s+Ketua(?:\s+Pelaksana)?|Sekretaris|Bendahara|Dewan\s+Presidium|Notulensi|Sie\.\s+\S+)\s+(.+)$/i);
      if (mergedNumRoleMatch) {
        const r = normalizeWhitespace(mergedNumRoleMatch[1]);
        const n = normalizeWhitespace(mergedNumRoleMatch[2]);
        if (n.length >= 2) {
          lastRole = r;
          items.push(makePanitiaEntry(r, n, { division: currentDivision }));
          continue;
        }
      }

      if (lastRole && (items.length > 0 || currentDivision)) {
        const numberedMatch = text.match(/^\d+[.)]\s*(.+)$/);
        if (numberedMatch) {
          if (numberedMatch[1].trim().length >= 2) items.push(makePanitiaEntry(lastRole, numberedMatch[1].trim(), { division: currentDivision }));
          continue;
        }

        if (items.length > 0 && ROLE_CONTINUATION_RE.test(text) && text.split(/\s+/).length <= 3) {
          const updatedRole = `${lastRole} ${text}`.trim();
          const prevRole = items[items.length - 1].role;
          lastRole = updatedRole;
          for (let i = items.length - 1; i >= 0 && items[i].role === prevRole; i--) {
            items[i].role = updatedRole;
            items[i].division = currentDivision || (/^(?:Sie\.?|DIVISI)\b/i.test(updatedRole) ? updatedRole : 'Panitia Pelaksana');
          }
          continue;
        }

        const wordCount = text.split(/\s+/).filter(Boolean).length;
        if (items.length > 0 && wordCount === 1 && /^[A-Z][a-zA-Z.'-]+$/.test(text)) {
          items[items.length - 1].name = `${items[items.length - 1].name} ${text}`.trim();
          continue;
        }
        if (wordCount >= 2 && wordCount <= 5 && /^[A-Za-z.,'\s-]+$/.test(text) && !/\d{5,}/.test(text)) {
          items.push(makePanitiaEntry(lastRole, text, { division: currentDivision }));
        }
      }
    } else if (block.type === 'table' && inSection) {
      for (const rawCells of block.rows) {
        const nonEmpty = rawCells.map((c) => String(c || '').trim()).filter(Boolean);
        if (nonEmpty.length === 0) continue;
        if (nonEmpty.length <= 3 && isPanitiaHeaderToken(nonEmpty[0]) && nonEmpty.every(isPanitiaHeaderToken)) continue;

        // Format tabel BEM: ["Organizing of Committee\nKetua Pelaksana", ":", "Nama", "(NIM)"]
        const roleLines = nonEmpty[0].split(/\r?\n+/).map(normalizeWhitespace).filter((l) => l && !/^ORGANIZING\s+(?:OF\s+)?COMMITTEE$/i.test(l));
        const cleanedRoleHead = roleLines.join(' ').trim();
        const isSieKoordinator = /^(?:Sie\.?|DIVISI)\s+[A-Za-z]/i.test(roleLines[0] || '') && roleLines.some((l) => /^Koordinator$/i.test(l));

        if (nonEmpty.length >= 3 && nonEmpty[1] === ':' && cleanedRoleHead) {
          const roleToUse = isSieKoordinator ? roleLines[0] : cleanedRoleHead;
          if (isSieKoordinator) currentDivision = roleLines[0];
          const cleanNameVal = nonEmpty.slice(2).join(' ').trim().replace(/^\d+[.)]\s*/, '').trim();
          if (cleanNameVal.length >= 2) {
            lastRole = roleToUse;
            items.push(makePanitiaEntry(roleToUse, cleanNameVal, { division: currentDivision }));
            continue;
          }
        }

        // Lanjutan anggota bernomor gaya BEM (wajib diikuti huruf agar baris DPM ["2.", "Penasihat", "Nama"] aman)
        if (lastRole && /^\d+[.)]\s+[A-Za-z]/.test(nonEmpty[0])) {
          const joinedMember = nonEmpty.join(' ').replace(/^\d+[.)]\s*/, '').trim();
          if (joinedMember.length >= 2) {
            items.push(makePanitiaEntry(lastRole, joinedMember, { division: currentDivision }));
            continue;
          }
        }

        if (nonEmpty.length >= 2 && (nonEmpty[1].startsWith(':') || nonEmpty[0].endsWith(':')) && parseKeyValuePanitia(cleanedRoleHead || nonEmpty[0], nonEmpty.slice(1).join(' '))) continue;

        if (currentDivision && /^\d{1,3}\.?$/.test(nonEmpty[0]) && nonEmpty.length >= 2) {
          const joinedRest = nonEmpty.slice(1).join(' ').trim();
          if (joinedRest.length >= 2) {
            items.push(makePanitiaEntry(lastRole || `Anggota ${currentDivision}`, joinedRest, { division: currentDivision }));
            continue;
          }
        }

        if (nonEmpty.length < 2) {
          const solo = normalizeWhitespace(nonEmpty[0]);
          if (!solo || isIgnorable(solo) || !lastRole) continue;
          const numbered = solo.match(/^\d+[.)]\s*(.+)$/);
          if (numbered) items.push(makePanitiaEntry(lastRole, numbered[1], { division: currentDivision }));
          else if (solo.split(/\s+/).length >= 2) items.push(makePanitiaEntry(lastRole, solo, { division: currentDivision }));
          continue;
        }

        const roleIdx = /^\d{1,3}\.?$/.test(nonEmpty[0]) && nonEmpty.length >= 3 ? 1 : 0;
        const role = normalizeWhitespace(nonEmpty[roleIdx]);
        const nameBlock = nonEmpty[roleIdx + 1];
        if (!role || !nameBlock || isPanitiaHeaderToken(role)) continue;

        lastRole = role;
        for (const name of splitNameLines(nameBlock)) items.push(makePanitiaEntry(role, name, { division: currentDivision }));
      }
    }
  }

  return items;
}

export function buildCrossValidation(rabResult, summaryTotals) {
  const sumPengeluaran = rabResult.pengeluaran.reduce((acc, item) => acc + (Number(item.subtotal) || 0), 0);
  const sumPemasukan = rabResult.pemasukan.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
  const checks = [];
  const addCheck = (label, expected) => {
    if (sumPengeluaran > 0 && expected !== null) {
      checks.push({ label, expected, actual: sumPengeluaran, diff: sumPengeluaran - expected, ok: sumPengeluaran === expected });
    }
  };

  addCheck('Jumlah Item Pengeluaran vs Total Biaya Tabel', rabResult.totalPengeluaranDetected);
  addCheck('Total Pengeluaran vs Total Pemasukan', rabResult.totalPemasukanDetected);
  addCheck('Total Item Pengeluaran vs Konfirmasi Konsultasi', summaryTotals.biayaDiajukan);
  addCheck('Total Item Pengeluaran vs Lembar Pemeriksaan LPJ', summaryTotals.totalPengeluaranDana);

  const categorySubtotals = rabResult.categorySubtotals || [];
  for (const cat of categorySubtotals.filter((c) => !c.ok)) {
    checks.push({ label: `Subtotal Kategori ${cat.category}`, expected: cat.expected, actual: cat.actual, diff: cat.diff, ok: false });
  }

  const status = checks.length > 0 ? (checks.every((c) => c.ok) ? 'match' : 'mismatch') : (sumPengeluaran > 0 ? 'partial' : 'none');
  return { status, sumPengeluaran, sumPemasukan, categorySubtotals, checks };
}

function toYmd(year, month, day) {
  const [y, m, d] = [Number(year), Number(month), Number(day)];
  if (!Number.isInteger(y) || y < 2000 || y > 2100 || !Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > 31) return '';
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseIndonesianDateToYmd(text) {
  const match = normalizeWhitespace(text).match(new RegExp(`\\b(\\d{1,2})\\s+(${MONTH_NAME_RE})\\s+(\\d{4})\\b`, 'i'));
  return match ? toYmd(match[3], ID_MONTHS[match[2].toLowerCase()], match[1]) : '';
}

function isContiguousDates(sortedDates) {
  for (let i = 1; i < sortedDates.length; i++) {
    const diffDays = Math.round((new Date(`${sortedDates[i]}T00:00:00Z`) - new Date(`${sortedDates[i - 1]}T00:00:00Z`)) / 86400000);
    if (diffDays !== 1) return false;
  }
  return true;
}

const stripOuterQuotes = (text) => String(text || '').trim().replace(/^["'\u201c\u201d]+|["'\u201c\u201d]+$/g, '').trim();
const isTemplatePlaceholder = (text) => /\.{4,}|di\s*isi\s+|berisi\s+penjelasan/i.test(text);

function parseMultiDateExpr(dayExpr, month, year, dateSet) {
  let remainder = dayExpr;
  for (const rm of dayExpr.matchAll(/(\d{1,2})\s*(?:s\/?d\.?|-)\s*(\d{1,2})/gi)) {
    const [d1, d2] = [Number(rm[1]), Number(rm[2])];
    if (d2 >= d1 && d2 - d1 <= 14) {
      for (let d = d1; d <= d2; d++) {
        const ymd = toYmd(year, month, d);
        if (ymd) dateSet.add(ymd);
      }
    }
    remainder = remainder.replace(rm[0], ' ');
  }
  for (const sd of remainder.match(/\b(\d{1,2})\b/g) || []) {
    const ymd = toYmd(year, month, Number(sd));
    if (ymd) dateSet.add(ymd);
  }
}

/**
 * Ekstraksi metadata utama Proposal/LPJ.
 * Catatan: Publikasi & Dokumentasi sengaja TIDAK di-auto-detect (isi manual oleh pengurus).
 */
export function parseMetadataFromBlocks(blocks, { rundown = [], rab = null, kepanitiaan = [] } = {}) {
  const lines = [];
  const kvLines = [];
  for (const b of blocks) {
    if (b.type === 'paragraph') {
      const clean = normalizeWhitespace(b.text);
      if (clean && !isNoiseLine(clean)) { lines.push(clean); kvLines.push(clean); }
    } else if (b.type === 'table') {
      for (const row of b.rows) {
        const joined = normalizeWhitespace(row.filter(Boolean).join(' ')).replace(/\s+:\s*/g, ' : ');
        if (joined && !isNoiseLine(joined)) kvLines.push(joined);
      }
    }
  }
  const fullText = kvLines.join('\n');

  // 1. Judul Kegiatan
  let title = '';
  const namaInlineMatch = fullText.match(/Kegiatan\s+ini\s+memiliki\s+nama\s*["'\u201c]([^"'\u201d\n]+)["'\u201d]/i);
  const namaKegiatanMatch = fullText.match(/Nama\s+(?:Usulan\s+)?Kegiatan\s*:\s*([^\n]+)/i);
  if (namaKegiatanMatch && !isTemplatePlaceholder(namaKegiatanMatch[1])) {
    const rawTitle = stripOuterQuotes(namaKegiatanMatch[1]);
    title = /:\s*$/.test(rawTitle) && namaInlineMatch && !isTemplatePlaceholder(namaInlineMatch[1])
      ? stripOuterQuotes(namaInlineMatch[1])
      : rawTitle.replace(/\s*[:|-]\s*$/, '').trim();
  }
  if (!title && namaInlineMatch && !isTemplatePlaceholder(namaInlineMatch[1])) title = stripOuterQuotes(namaInlineMatch[1]);
  if (!title) {
    const namaIniIdx = lines.findIndex((l) => /Nama\s+Kegiatan\s+ini\s+adalah/i.test(l));
    const candidate = namaIniIdx !== -1 && lines[namaIniIdx + 1] ? stripOuterQuotes(lines[namaIniIdx + 1]) : '';
    if (candidate && !isTemplatePlaceholder(candidate) && candidate.length <= 140) title = candidate;
  }

  // 2. Lokasi / Tempat & 3. PIC
  const tempatMatch = fullText.match(/\bTempat(?:\s+Kegiatan)?\s*:\s*([^\n]+)/i);
  const location = tempatMatch && !isTemplatePlaceholder(tempatMatch[1]) ? tempatMatch[1].trim() : '';

  const ketuaRow = kepanitiaan.find((p) => KETUA_PELAKSANA_RE.test((p.role || '').trim()));
  const pjMatch = !ketuaRow?.name ? fullText.match(/Nama\s+Penanggung\s+Jawab\s*:\s*([^\n]+)/i) : null;
  const pic = ketuaRow?.name || (pjMatch && !isTemplatePlaceholder(pjMatch[1]) ? pjMatch[1].replace(/\s*\(\s*\d{6,}\s*\)\s*$/, '').trim() : '');

  // 4. Latar Belakang (Deskripsi) & 5. Tujuan Kegiatan / Output
  const descriptionParts = [];
  const tujuan = [];
  let section = null; // 'latar' | 'tujuan' | null
  for (const line of lines) {
    if (/^(?:[A-Z]\.\s*)?(?:\d+\.\s*)?Latar\s+Belakang\b/i.test(line)) { section = 'latar'; continue; }
    if (/^(?:[A-Z]\.\s*)?(?:\d+\.\s*)?Tujuan(?:\s+Kegiatan)?\b/i.test(line)) { section = 'tujuan'; continue; }
    if (section === 'latar') {
      if (/^(?:[A-Z]\.\s*)?(?:\d+\.\s*)?(Nama\s+dan\s+Tema|Tujuan|Target|Waktu\s+dan\s+Tempat|Parameter|Pelaksanaan|Susunan|Pengesahan|Bentuk\s+Rencana|Rencana\s+Anggaran|Laporan\s+Keuangan|Evaluasi|Saran|Penutup)/i.test(line)) { section = null; continue; }
      if (!isTemplatePlaceholder(line) && line.length >= 20) descriptionParts.push(line);
    } else if (section === 'tujuan') {
      if (/^(?:[A-Z]\.\s*)?(?:\d+\.\s*)?(Target|Waktu|Parameter|Pelaksanaan|Susunan|Pengesahan|Bentuk\s+Rencana|Rencana\s+Anggaran|Laporan\s+Keuangan|Evaluasi|Saran|Penutup)/i.test(line)) { section = null; continue; }
      if (isTemplatePlaceholder(line) || /^(?:Adapun\s+)?Tujuan\s+.*:\s*$/i.test(line)) continue;
      const cleaned = line.replace(/^(?:\d+[.)]|[a-z][.)]|[-•*])\s*/i, '').trim();
      if (cleaned.length >= 5) tujuan.push(cleaned);
    }
  }

  // 6. Target Peserta (angka & teks asli via kvLines)
  const targetLines = [];
  const targetCounts = [];
  let inTarget = false;
  for (const line of kvLines) {
    if (/^(?:[A-Z]\.\s*)?Target\s+(?:Kegiatan|Peserta)\b/i.test(line)) { inTarget = true; continue; }
    if (!inTarget) continue;
    if (/^(?:[A-Z]\.\s*)?(Waktu|Susunan|Pengesahan|Bentuk|Rencana|Penutup)/i.test(line)) break;
    if (!isTemplatePlaceholder(line)) targetLines.push(line);
    for (const cm of line.matchAll(/\b(\d{1,5})\s*(?:orang|org|peserta|mahasiswa|siswa(?:\/i)?|siswi|pelajar)\b/gi)) {
      const val = Number(cm[1]);
      if (val > 0) targetCounts.push(val);
    }
  }
  let targetPeserta = targetCounts.length > 0 ? targetCounts.reduce((acc, n) => acc + n, 0) : null;
  if (!targetPeserta && rab?.pengeluaran?.length > 0) {
    for (const item of rab.pengeluaran) {
      const catMatch = String(item.category || '').match(/\((\d{1,5})\s*(?:org|orang|peserta)\)/i);
      if (catMatch) { targetPeserta = Number(catMatch[1]); break; }
    }
  }

  // 7. Tanggal Pelaksanaan (prioritas: header tabel Rundown -> rentang/daftar teks)
  const dateSet = new Set();
  for (const item of rundown) {
    const ymd = item.dateLabel ? parseIndonesianDateToYmd(item.dateLabel) : '';
    if (ymd) dateSet.add(ymd);
  }
  if (dateSet.size === 0) {
    const multiMatch = fullText.match(new RegExp(`(?:Tanggal|Waktu\\s+Pelaksanaan|Waktu)\\s*:\\s*([^\\n]+?)\\s+(${MONTH_NAME_RE})\\s+(\\d{4})`, 'i'));
    if (multiMatch) parseMultiDateExpr(multiMatch[1], ID_MONTHS[multiMatch[2].toLowerCase()], Number(multiMatch[3]), dateSet);
    if (dateSet.size === 0) {
      const singleMatch = fullText.match(new RegExp(`(?:Tanggal|Waktu\\s+Pelaksanaan)\\s*:[^\\n]*?(\\d{1,2}\\s+(?:${MONTH_NAME_RE})\\s+\\d{4})`, 'i'));
      const ymd = singleMatch ? parseIndonesianDateToYmd(singleMatch[1]) : '';
      if (ymd) dateSet.add(ymd);
    }
  }

  const eventDates = Array.from(dateSet).sort();
  const scheduleMode = eventDates.length > 1 ? (isContiguousDates(eventDates) ? 'range' : 'custom') : 'single';

  return {
    title,
    description: descriptionParts.join('\n\n'),
    tujuan,
    location,
    pic,
    targetPeserta,
    targetAudience: targetLines.join(' ').trim(),
    startDate: eventDates[0] || '',
    endDate: eventDates[eventDates.length - 1] || '',
    eventDates,
    scheduleMode,
  };
}

/** Pipeline utama dari blocks terurut -> hasil terstruktur. */
export function parseDocumentBlocks(blocks, meta = {}) {
  const summaryFullText = blocks
    .map((b) => (b.type === 'paragraph' ? b.text : b.rows.map((r) => r.filter(Boolean).join(' ')).join('\n')))
    .join('\n')
    .replace(/\s+:\s*/g, ' : ');

  const docType = detectDocumentType(summaryFullText);
  const summaryTotals = parseHeaderSummaryTotals(summaryFullText);
  const rundown = parseRundownFromBlocks(blocks);
  const rab = parseRabFromBlocks(blocks);
  const kepanitiaan = parsePanitiaFromBlocks(blocks);
  const metadata = parseMetadataFromBlocks(blocks, { rundown, rab, kepanitiaan });
  const validation = buildCrossValidation(rab, summaryTotals);

  const categorySubtotals = validation.categorySubtotals || [];
  const rabStatus = rab.pengeluaran.length === 0 ? 'empty' : validation.status === 'match' ? 'verified' : 'review';
  const missingTimeCount = rundown.filter((r) => !r.time || !r.session).length;
  const rundownStatus = rundown.length === 0 ? 'empty' : missingTimeCount === 0 ? 'verified' : 'review';
  const hasKetuaPelaksana = kepanitiaan.some((p) => KETUA_PELAKSANA_RE.test((p.role || '').trim()));
  const panitiaStatus = kepanitiaan.length === 0 ? 'empty' : kepanitiaan.every((p) => p.name && p.role) ? 'verified' : 'review';

  return {
    docType,
    isScanned: false,
    metadata,
    rundown,
    pemasukan: rab.pemasukan,
    pengeluaran: rab.pengeluaran,
    totalPemasukanDetected: rab.totalPemasukanDetected,
    totalPengeluaranDetected: rab.totalPengeluaranDetected,
    totalAnggaran: validation.sumPengeluaran || rab.totalPengeluaranDetected || summaryTotals.totalPengeluaranDana || summaryTotals.biayaDiajukan || 0,
    kepanitiaan,
    summaryTotals,
    validation,
    quality: {
      rab: {
        status: rabStatus,
        count: rab.pengeluaran.length,
        total: validation.sumPengeluaran,
        categoryChecksPassed: categorySubtotals.filter((c) => c.ok).length,
        categoryChecksTotal: categorySubtotals.length,
      },
      rundown: { status: rundownStatus, count: rundown.length, daysCount: new Set(rundown.map((r) => r.day)).size, missingTimeCount },
      kepanitiaan: { status: panitiaStatus, count: kepanitiaan.length, hasKetuaPelaksana },
      readyWithoutManualCheck: rabStatus === 'verified' && rundownStatus === 'verified' && panitiaStatus !== 'review',
    },
    fileName: meta.fileName || '',
    warnings: [],
  };
}

function getDocxParagraphText(pNode) {
  const pieces = [];
  const walk = (node) => {
    if (node.localName === 't') pieces.push(node.textContent || '');
    else if (node.localName === 'br' || node.localName === 'cr') pieces.push('\n');
    else if (node.localName === 'tab') pieces.push(' ');
    else if (node.childNodes) for (const child of node.childNodes) walk(child);
  };
  walk(pNode);
  return pieces.join('').trim();
}

/** Ekstraksi blocks dari file DOCX (word/document.xml) menggunakan jszip. */
async function extractBlocksFromDocx(file) {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const xmlFile = zip.file('word/document.xml');
  if (!xmlFile) throw new Error('Isi dokumen DOCX tidak valid (word/document.xml tidak ditemukan).');

  const xmlDoc = new DOMParser().parseFromString(await xmlFile.async('text'), 'application/xml');
  const body = xmlDoc.getElementsByTagNameNS('*', 'body')[0];
  if (!body) return [];

  const blocks = [];
  for (const child of body.childNodes) {
    if (child.localName === 'p') {
      const text = getDocxParagraphText(child);
      if (text && !isNoiseLine(text)) blocks.push({ type: 'paragraph', text });
    } else if (child.localName === 'tbl') {
      const rows = [];
      for (const tr of child.childNodes) {
        if (tr.localName !== 'tr') continue;
        const cells = [];
        for (const tc of tr.childNodes) {
          if (tc.localName !== 'tc') continue;
          const cellLines = [];
          for (const tcChild of tc.childNodes) {
            if (tcChild.localName === 'p') {
              const pText = getDocxParagraphText(tcChild);
              if (pText) cellLines.push(pText);
            }
          }
          cells.push(cellLines.join('\n').trim());
        }
        if (cells.some(Boolean)) rows.push(cells);
      }
      if (rows.length > 0) blocks.push({ type: 'table', rows });
    }
  }
  return blocks;
}

/** Ekstraksi blocks dari objek PDFDocumentProxy (browser maupun pengujian Node). */
export async function extractBlocksFromPdfDocument(pdf) {
  const blocks = [];
  let totalMeaningfulChars = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const content = await (await pdf.getPage(pageNum)).getTextContent();

    // Kelompokkan text-run berdasarkan koordinat Y (toleransi 3.5pt)
    const rowBuckets = [];
    for (const item of content.items) {
      const str = String(item.str || '');
      if (!str.trim()) continue;
      const x = item.transform?.[4] ?? 0;
      const y = item.transform?.[5] ?? 0;
      let bucket = rowBuckets.find((b) => Math.abs(b.y - y) <= 3.5);
      if (!bucket) { bucket = { y, items: [] }; rowBuckets.push(bucket); }
      bucket.items.push({ x, w: item.width || 0, h: item.height || 10, str });
    }
    rowBuckets.sort((a, b) => b.y - a.y);

    const pageLines = [];
    for (const bucket of rowBuckets) {
      bucket.items.sort((a, b) => a.x - b.x);
      const cells = [];
      let current = '';
      let lastEnd = null;
      for (const it of bucket.items) {
        const gap = lastEnd !== null ? it.x - lastEnd : 0;
        if (lastEnd !== null && gap >= 16) {
          if (current.trim()) cells.push(current.trim());
          current = it.str;
        } else {
          // Tambah spasi hanya bila gap >= ambang spasi font (hindari "Rp3 .900.000")
          const needsSpace = current && !current.endsWith(' ') && !it.str.startsWith(' ') && gap >= Math.max(1.0, (it.h || 10) * 0.14);
          current += (needsSpace ? ' ' : '') + it.str;
        }
        lastEnd = it.x + it.w;
      }
      if (current.trim()) cells.push(current.trim());

      const joinedLine = normalizeWhitespace(cells.join(' '));
      if (!joinedLine || isNoiseLine(joinedLine)) continue;
      totalMeaningfulChars += joinedLine.length;

      // Gabungkan cell nominal Rupiah yang terpisah jarak >= 16pt
      const compactCells = [];
      for (let cIdx = 0; cIdx < cells.length; cIdx++) {
        let cur = cells[cIdx].trim();
        while (cIdx + 1 < cells.length) {
          const next = (cells[cIdx + 1] || '').trim();
          const isRpPrefix = /^Rp\.?\s*[\d.,]*$/i.test(cur);
          const isNumTail = /^(?:[.,]\d{3})+$/.test(next) || /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(next) || (/^Rp\.?$/i.test(cur) && /^\d[\d.,]*$/.test(next));
          if (isRpPrefix && isNumTail) {
            cur = /^Rp\.?$/i.test(cur) ? `${cur} ${next}` : `${cur}${next}`;
            cIdx++;
          } else {
            break;
          }
        }
        compactCells.push(cur);
      }
      pageLines.push(compactCells);
    }

    // Satukan baris "Rp." yang terpotong ke baris berikutnya
    const mergedLines = [];
    for (const row of pageLines) {
      const prevRow = mergedLines[mergedLines.length - 1];
      if (row.length === 1 && /^\d{1,3}(?:\.\d{3})+$/.test(row[0].trim()) && prevRow && /Rp\.?$/i.test(prevRow[prevRow.length - 1])) {
        prevRow[prevRow.length - 1] = `${prevRow[prevRow.length - 1]} ${row[0].trim()}`;
      } else {
        mergedLines.push(row);
      }
    }

    let currentTableRows = [];
    const flushTable = () => {
      if (currentTableRows.length > 0) {
        blocks.push({ type: 'table', rows: currentTableRows });
        currentTableRows = [];
      }
    };

    for (const cells of mergedLines) {
      const joined = normalizeWhitespace(cells.join(' '));
      const isHeadingLike = isSectionBoundaryHeading(joined) || /^(PEMASUKAN|PENERIMAAN|PENGELUARAN|TERBILANG|MENGETAHUI)/i.test(joined);
      if (!isHeadingLike && cells.length >= 2) {
        currentTableRows.push(cells);
      } else {
        flushTable();
        blocks.push({ type: 'paragraph', text: joined });
      }
    }
    flushTable();
  }

  return pdf.numPages >= 1 && totalMeaningfulChars < 80 ? { isScanned: true, blocks: [] } : { isScanned: false, blocks };
}

async function extractBlocksFromPdf(file) {
  const pdfjsLib = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  return extractBlocksFromPdfDocument(pdf);
}

const buildEmptyParseResult = (fileName, extra, warning) => ({
  docType: 'unknown',
  isScanned: false,
  ...extra,
  rundown: [],
  pemasukan: [],
  pengeluaran: [],
  kepanitiaan: [],
  totalAnggaran: 0,
  totalPemasukanDetected: null,
  totalPengeluaranDetected: null,
  summaryTotals: {},
  validation: { status: 'none', sumPengeluaran: 0, sumPemasukan: 0, checks: [] },
  fileName,
  warnings: [warning],
});

/** Fungsi utama saat user mengunggah Proposal/LPJ (.docx / .pdf). */
export async function parseProposalOrLpjFile(file) {
  if (!file) throw new Error('Berkas tidak ditemukan.');

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (ext === 'doc') {
    return buildEmptyParseResult(
      file.name,
      { unsupportedFormat: true },
      'Format .doc lama tidak dapat dibaca otomatis di browser. Simpan sebagai .docx atau .pdf teks asli untuk auto-detect.'
    );
  }
  if (ext === 'docx') {
    return parseDocumentBlocks(await extractBlocksFromDocx(file), { fileName: file.name });
  }
  if (ext === 'pdf') {
    const { isScanned, blocks } = await extractBlocksFromPdf(file);
    if (isScanned) {
      return buildEmptyParseResult(
        file.name,
        { isScanned: true },
        'PDF ini berupa hasil scan gambar tanpa teks asli. Silakan isi Rundown & RAB secara manual atau unggah versi DOCX / PDF teks asli.'
      );
    }
    return parseDocumentBlocks(blocks, { fileName: file.name });
  }
  throw new Error('Format file belum didukung. Gunakan .pdf atau .docx.');
}
