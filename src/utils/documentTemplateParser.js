/**
 * Parser dokumen Proposal & LPJ sesuai Ketetapan KBM FASILKOM UMB
 * (No. CA/057/Skep/XI/2026) serta variasi dokumen nyata (Proposal & LPJ Sidang Umum).
 *
 * 100% client-side (gratis, tanpa API key, tanpa data dummy).
 * - DOCX: baca word/document.xml via jszip (presisi untuk tabel & baris baru dalam sel).
 * - PDF : ekstrak teks + koordinat X/Y via pdfjs-dist (lazy loaded).
 */

const ORDINAL_DAY_MAP = {
  pertama: 1,
  kesatu: 1,
  kedua: 2,
  ketiga: 3,
  keempat: 4,
  kelima: 5,
  keenam: 6,
  ketujuh: 7,
  kedelapan: 8,
  kesembilan: 9,
  kesepuluh: 10,
};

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
  if (!clean) return true;
  return NOISE_PATTERNS.some((re) => re.test(clean));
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
  if (raw === null || raw === undefined) return null;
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
      if (p2.length === 3 && digitsOnly.length <= 3) return `${p1}${p2}`;
      return m;
    });
  }

  // Jika seluruh sel hanya berisi angka + titik/koma + spasi (tanpa Rp), rapatkan spasinya
  if (/^[\d\s.,]+$/.test(cleaned)) {
    cleaned = cleaned.replace(/\s+/g, '');
  }

  const rpMatch = cleaned.match(/Rp\s*([\d.,]+)/i);
  const numCandidate = rpMatch ? rpMatch[1] : cleaned.match(/^([\d]{1,3}(?:\.\d{3})+|\d{4,})(?:,\d{1,2})?$/)?.[1];
  if (!numCandidate) return null;

  // Format Indonesia: titik sebagai pemisah ribuan, koma sebagai desimal
  const normalized = numCandidate.replace(/\./g, '').replace(/,\d+$/, '');
  const val = Number(normalized);
  if (!Number.isFinite(val) || val < 0) return null;
  return val;
}

export function parseDayHeader(line) {
  const clean = normalizeWhitespace(line);
  if (!clean) return null;

  // Contoh: "Hari Pertama (Senin, 9 November 2026)" atau "Hari Ketiga (Jum'at 14 November 2025)"
  const wordMatch = clean.match(
    /^Hari\s+(?:ke[\s-]*)?(pertama|kesatu|kedua|ketiga|keempat|kelima|keenam|ketujuh|kedelapan|kesembilan|kesepuluh|\d+)\b(?:\s*\(([^)]+)\))?/i
  );
  if (wordMatch) {
    const rawNum = wordMatch[1].toLowerCase();
    const day = ORDINAL_DAY_MAP[rawNum] || Number(rawNum) || null;
    if (day) {
      return { day, dateLabel: wordMatch[2] ? wordMatch[2].trim() : '' };
    }
  }

  const dayEngMatch = clean.match(/^Day\s+(\d+)\b(?:\s*\(([^)]+)\))?/i);
  if (dayEngMatch) {
    return { day: Number(dayEngMatch[1]), dateLabel: dayEngMatch[2] ? dayEngMatch[2].trim() : '' };
  }

  // Contoh format HIMSISFO/umum: "Rabu, 16 Desember 2026" atau "16 Desember 2026"
  const idDateHeaderMatch = clean.match(
    /^(?:(?:Senin|Selasa|Rabu|Kamis|Jum'?at|Sabtu|Minggu),?\s+)?(\d{1,2}\s+(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+\d{4})$/i
  );
  if (idDateHeaderMatch) {
    return { day: null, dateLabel: clean };
  }

  return null;
}

export function parseTimeRange(text) {
  const clean = normalizeWhitespace(text);
  const match = clean.match(
    /^(\d{1,2})[.:](\d{2})\s*(?:-|s\/?d\.?|sampai)\s*(\d{1,2})[.:](\d{2})(?:\s*WIB)?$/i
  );
  if (!match) return null;
  const h1 = match[1].padStart(2, '0');
  const m1 = match[2];
  const h2 = match[3].padStart(2, '0');
  const m2 = match[4];
  return `${h1}:${m1} - ${h2}:${m2}`;
}

function extractLeadingTimeRange(line) {
  const clean = normalizeWhitespace(line);
  const match = clean.match(
    /^(\d{1,2})[.:](\d{2})\s*(?:-|s\/?d\.?|sampai)\s*(\d{1,2})[.:](\d{2})(?:\s*WIB)?\s+(.+)$/i
  );
  if (!match) return null;
  return {
    time: `${match[1].padStart(2, '0')}:${match[2]} - ${match[3].padStart(2, '0')}:${match[4]}`,
    rest: match[5].trim(),
  };
}

export function detectDocumentType(fullText) {
  const head = String(fullText || '').slice(0, 6000);
  if (
    /LEMBAR\s+PEMERIKSAAN\s+DAN\s+PERSETUJUAN\s+LAPORAN\s+PERTANGGUNG\s*JAWABAN/i.test(head) ||
    /LAPORAN\s+PERTANGGUNG\s*JAWABAN\s+KEGIATAN/i.test(head) ||
    /PERIHAL\s*:?\s*LAPORAN\s+PERTANGGUNG\s*JAWABAN/i.test(head)
  ) {
    return 'lpj';
  }
  if (
    /HALAMAN\s+KONFIRMASI\s+KONSULTASI/i.test(head) ||
    /USULAN\s+KEGIATAN/i.test(head) ||
    /PERIHAL\s*:?\s*PERMOHONAN\s+DANA/i.test(head)
  ) {
    return 'proposal';
  }
  return 'unknown';
}

export function parseHeaderSummaryTotals(fullText) {
  const text = String(fullText || '').replace(/[\r\n]+/g, '\n');
  const findAmount = (regex) => {
    const m = text.match(regex);
    if (!m) return null;
    return parseRupiahValue(m[1]);
  };

  return {
    biayaDiajukan: findAmount(/Biaya\s+yang\s+diajukan\s*:?\s*(Rp\.?\s*[\d.]+)/i),
    totalBiayaKegiatan: findAmount(/Total\s+Biaya\s+Kegiatan\s*:?\s*(Rp\.?\s*[\d.]+)/i),
    totalPenerimaanDana: findAmount(/Total\s+Penerimaan\s+Dana\s*:?\s*(Rp\.?\s*[\d.]+)/i),
    totalPengeluaranDana: findAmount(/Total\s+Pengeluaran\s+Dana\s*:?\s*(Rp\.?\s*[\d.]+)/i),
  };
}

function isSectionBoundaryHeading(line) {
  const clean = normalizeWhitespace(line).toUpperCase();
  if (!clean) return false;
  return /^(SUSUNAN\s+(?:JADWAL\s+)?ACARA|SUSUNAN\s+KEPANITIAAN|SUSUNAN\s+PANITIA|ANGGARAN\s+(?:BIAYA|DANA)|LAPORAN\s+KEUANGAN|LEMBAR\s+PENGESAHAN|DOKUMENTASI|BUKTI\s*-\s*BUKTI|DETAIL\s+PRODUK|CAPTURE\s+JARAK|SERTIFIKAT|LAMPIRAN\s+[IVX\d]+)/.test(
    clean
  );
}

function isGrandTotalRowLabel(text) {
  return /^(TOTAL\s+(?:BIAYA|PENGELUARAN|PEMASUKAN|PENERIMAAN|ANGGARAN|KESELURUHAN|AKHIR)|JUMLAH\s+TOTAL|GRAND\s+TOTAL)\b/i.test(
    normalizeWhitespace(text)
  );
}

function isTotalRowLabel(text) {
  const clean = normalizeWhitespace(text);
  return /^(?:SUB\s*TOTAL|TOTAL|GRAND\s+TOTAL|JUMLAH\s+TOTAL)(?:\s+(?:BIAYA|PENGELUARAN|PEMASUKAN|PENERIMAAN|ANGGARAN|KESELURUHAN|AKHIR|DANA))?(?:\s*[:|-]?\s*Rp\.?|\s*$|\s+[\d.]+)/i.test(
    clean
  );
}

function isRabJunkFragment(text) {
  const clean = normalizeWhitespace(text);
  if (!clean || clean.length < 3) return true;
  if (/^[-–—.,:/()]+$/.test(clean)) return true;
  if (/^Rp\.?$/i.test(clean)) return true;
  if (/^(?:\(?\s*pajak\b|\d{1,2}\s*%\s*\)?$)/i.test(clean)) return true;
  if (/^[\d.,]+\s*(?:%|persen)?\)?$/i.test(clean)) return true;
  return false;
}

function isRabCategoryCandidate(text) {
  const clean = normalizeWhitespace(text);
  if (isRabJunkFragment(clean)) return false;
  if (isTotalRowLabel(clean) || /^Terbilang\s*:/i.test(clean)) return false;
  if (parseRupiahValue(clean) !== null || /^Rp\.?\s*\d/i.test(clean) || /\bpajak\b/i.test(clean)) {
    return false;
  }
  if (clean.length > 80) return false;
  if (/^\d+\.?$/.test(clean)) return false;
  if (!/^[A-Z]/.test(clean)) return false;
  if (/^(mengetahui|kepala|bendahara|dewan|himpunan|fakultas|universitas|ketua|sekretaris|wakil|nim\.?|nip\.?|jakarta\b)/i.test(clean)) {
    return false;
  }
  if (/[.:;]\s*$/.test(clean) && clean.split(/\s+/).length > 5) return false;
  return true;
}

function isTableHeaderRow(cells) {
  const joined = cells.map((c) => normalizeWhitespace(c).toUpperCase()).join(' | ');
  if (/^(N\s*O|NO\.?|NO\.\s*BUKTI)\b/.test(joined)) {
    return /(ITEM|KETERANGAN|SUMBER|JABATAN|URAIAN|POS|HARGA|JUMLAH|DANA|TANGGAL|NAMA)/i.test(joined);
  }
  return false;
}

function isDateToken(text) {
  const clean = normalizeWhitespace(text);
  return /^\d{1,2}(?:\s*-\s*\d{1,2})?[\/.-]\d{1,2}[\/.-]\d{2,4}$/.test(clean);
}

/**
 * Parse Susunan Acara (Rundown) dari array blocks terurut.
 */
export function parseRundownFromBlocks(blocks) {
  const items = [];
  let inSection = false;
  let skipPreEventDay = false;
  let currentDay = 1;
  let currentDateLabel = '';
  const seenDateLabels = [];

  const applyDayHeader = (dayHeader) => {
    skipPreEventDay = false;
    if (dayHeader.day) {
      currentDay = dayHeader.day;
      currentDateLabel = dayHeader.dateLabel;
      const key = (dayHeader.dateLabel || '').toLowerCase();
      if (key && !seenDateLabels.includes(key)) seenDateLabels.push(key);
      return;
    }
    const key = (dayHeader.dateLabel || '').toLowerCase();
    const existingIdx = seenDateLabels.indexOf(key);
    if (existingIdx !== -1) {
      currentDay = existingIdx + 1;
    } else {
      seenDateLabels.push(key);
      currentDay = seenDateLabels.length;
    }
    currentDateLabel = dayHeader.dateLabel;
  };

  const isRundownContinuation = (text) => {
    const clean = normalizeWhitespace(text);
    if (!clean || clean.length < 2 || clean.length > 180) return false;
    if (isNoiseLine(clean) || isSectionBoundaryHeading(clean)) return false;
    if (parseDayHeader(clean) !== null) return false;
    if (/^\d{1,3}\.?$/.test(clean)) return false;
    if (/^(NO\.?|WAKTU|JAM|PUKUL|KEGIATAN|AGENDA|ACARA|PIC|SUSUNAN|LAMPIRAN|HALAMAN|MENGETAHUI|TABEL)\b/i.test(clean)) {
      return false;
    }
    return true;
  };

  const appendContinuation = (text) => {
    if (items.length === 0) return;
    if (!isRundownContinuation(text)) return;
    items[items.length - 1].session = `${items[items.length - 1].session} ${normalizeWhitespace(text)}`.trim();
  };

  const processRow = (cells) => {
    const cleanCells = cells.map((c) => normalizeWhitespace(c)).filter(Boolean);
    if (cleanCells.length === 0) return;

    // Lewati blok pra-acara seperti "Hari Keberangkatan & Persiapan Kegiatan (...)"
    const joined = cleanCells.join(' ');
    if (/^Hari\s+(?:Keberangkatan|Persiapan)\b/i.test(joined) && cleanCells.length <= 2) {
      skipPreEventDay = true;
      return;
    }

    // Baris header hari tergabung (misal: "Hari Pertama (Senin, 9 November 2026)" atau "Hari ke - 1 (Rabu, 20 Januari 2027)")
    const dayHeader = parseDayHeader(joined);
    if (dayHeader && cleanCells.length <= 2) {
      applyDayHeader(dayHeader);
      return;
    }

    if (skipPreEventDay) return;

    // Lewati header kolom tabel jika ada
    if (/^(NO\.?|WAKTU|JAM|PUKUL|KEGIATAN|AGENDA|ACARA|PIC)\b/i.test(cleanCells[0]) && !parseTimeRange(cleanCells[0])) {
      return;
    }

    // Format 2 kolom: [Waktu, Kegiatan] atau 3+ kolom: [No?, Waktu, Kegiatan, PIC?, Note?]
    let timeIdx = cleanCells.findIndex((c) => parseTimeRange(c) !== null);
    if (timeIdx !== -1) {
      const time = parseTimeRange(cleanCells[timeIdx]);
      const session = cleanCells[timeIdx + 1] || '';
      const pic = cleanCells[timeIdx + 2] || '';
      const note = cleanCells[timeIdx + 3] || '';
      if (session) {
        items.push({
          day: currentDay,
          dateLabel: currentDateLabel,
          time,
          session,
          pic,
          note,
        });
      }
      return;
    }

    // Fallback baris teks menyatu: "08.00 – 10.00 Pembukaan Sidang Umum"
    const inline = extractLeadingTimeRange(joined);
    if (inline) {
      items.push({
        day: currentDay,
        dateLabel: currentDateLabel,
        time: inline.time,
        session: inline.rest,
        pic: '',
        note: '',
      });
      return;
    }

    // Baris lanjutan nama sesi yang terpotong ke baris berikutnya di PDF
    if (cleanCells.length === 1) {
      appendContinuation(cleanCells[0]);
    }
  };

  for (const block of blocks) {
    if (block.type === 'paragraph') {
      const text = normalizeWhitespace(block.text);
      if (isNoiseLine(text)) continue;

      if (/^SUSUNAN\s+(?:JADWAL\s+)?ACARA\b/i.test(text)) {
        inSection = true;
        continue;
      }

      if (inSection) {
        if (/^Hari\s+(?:Keberangkatan|Persiapan)\b/i.test(text)) {
          skipPreEventDay = true;
          continue;
        }

        // Berhenti saat masuk seksi besar lain (bukan judul hari)
        const dayHeader = parseDayHeader(text);
        if (dayHeader) {
          applyDayHeader(dayHeader);
          continue;
        }

        if (
          /^(SUSUNAN\s+KEPANITIAAN|SUSUNAN\s+PANITIA|ANGGARAN\s+(?:BIAYA|DANA)|LAPORAN\s+KEUANGAN|LEMBAR\s+PENGESAHAN|DOKUMENTASI|BUKTI\s*-\s*BUKTI|DETAIL\s+PRODUK|CAPTURE\s+JARAK|SERTIFIKAT|LAMPIRAN\s+[IVX\d]+)/i.test(
            text
          )
        ) {
          inSection = false;
          skipPreEventDay = false;
          continue;
        }

        if (skipPreEventDay) continue;

        const inline = extractLeadingTimeRange(text);
        if (inline) {
          items.push({
            day: currentDay,
            dateLabel: currentDateLabel,
            time: inline.time,
            session: inline.rest,
            pic: '',
            note: '',
          });
        } else {
          appendContinuation(text);
        }
      }
    } else if (block.type === 'table' && inSection) {
      for (const row of block.rows) {
        processRow(row);
      }
    }
  }

  return items;
}

/**
 * Parse RAB / Laporan Keuangan (PEMASUKAN & PENGELUARAN) dari array blocks terurut.
 */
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
    categorySubtotals.push({
      category: currentCategory,
      expected: expectedAmount,
      actual,
      diff: actual - expectedAmount,
      ok: actual === expectedAmount,
    });
  };

  const processPemasukanRow = (rawCells) => {
    const cells = rawCells.map((c) => normalizeWhitespace(c));
    const nonEmpty = cells.filter(Boolean);
    if (nonEmpty.length === 0) return;

    const joined = nonEmpty.join(' ');
    if (isTableHeaderRow(nonEmpty)) return;
    if (/^Terbilang\s*:/i.test(joined)) return;

    if (isTotalRowLabel(joined)) {
      const amounts = nonEmpty.map((c) => parseRupiahValue(c)).filter((v) => v !== null);
      if (amounts.length > 0 && (isGrandTotalRowLabel(joined) || totalPemasukanDetected === null)) {
        totalPemasukanDetected = amounts[amounts.length - 1];
      }
      return;
    }

    // Cari nominal Rupiah dari kolom terakhir
    let amount = null;
    let amountIdx = -1;
    for (let i = cells.length - 1; i >= 0; i--) {
      const val = parseRupiahValue(cells[i]);
      if (val !== null) {
        amount = val;
        amountIdx = i;
        break;
      }
    }

    if (amount === null) return;

    const textParts = [];
    for (let i = 0; i < amountIdx; i++) {
      const cell = cells[i];
      if (!cell) continue;
      if (i === 0 && /^\d{1,4}\.?$/.test(cell)) continue; // Lewati kolom No
      if (isDateToken(cell)) continue;
      if (/^Rp\.?$/i.test(cell)) continue;
      textParts.push(cell);
    }
    const label = textParts.join(' ').replace(/\s+Rp\.?$/i, '').trim();
    if (!label || isTotalRowLabel(label) || /^sub\s*total$/i.test(label)) return;

    pemasukan.push({
      source: label,
      amount,
    });
  };

  const processPengeluaranRow = (rawCells) => {
    const cells = rawCells.map((c) => normalizeWhitespace(c));
    const nonEmpty = cells.filter(Boolean);
    if (nonEmpty.length === 0) return;

    const joined = nonEmpty.join(' ');
    if (isTableHeaderRow(nonEmpty)) return;
    if (/^Terbilang\s*:/i.test(joined)) return;
    if (isRabJunkFragment(joined)) return;

    // Baris judul sub-seksi bila menempel di dalam tabel
    if (nonEmpty.length === 1 && /^(?:[AB]\.\s*)?(PEMASUKAN|PENERIMAAN)\b/i.test(nonEmpty[0])) {
      mode = 'pemasukan';
      return;
    }
    if (nonEmpty.length === 1 && /^(?:[AB]\.\s*)?PENGELUARAN\b/i.test(nonEmpty[0])) {
      mode = 'pengeluaran';
      currentCategory = '';
      return;
    }

    if (isTotalRowLabel(joined)) {
      const amounts = nonEmpty.map((c) => parseRupiahValue(c)).filter((v) => v !== null);
      if (amounts.length > 0) {
        if (isGrandTotalRowLabel(joined)) {
          totalPengeluaranDetected = amounts[amounts.length - 1];
        } else {
          recordCategorySubtotal(amounts[amounts.length - 1]);
        }
      }
      return;
    }

    // Deteksi baris jumlah/nominal (dari kanan ke kiri)
    const numericCols = [];
    for (let i = cells.length - 1; i >= 0; i--) {
      const val = parseRupiahValue(cells[i]);
      if (val !== null) numericCols.push({ idx: i, val });
    }

    // Baris sub-kategori (misal: ["PERLENGKAPAN"] atau ["1.", "KESEKRETARIATAN"])
    if (numericCols.length === 0) {
      const catText =
        nonEmpty.length === 1
          ? nonEmpty[0]
          : nonEmpty.length === 2 && /^\d{1,3}\.?$/.test(nonEmpty[0])
            ? nonEmpty[1]
            : '';
      if (catText && isRabCategoryCandidate(catText)) {
        currentCategory = catText;
        currentCategoryStartIdx = pengeluaran.length;
      }
      return;
    }

    const subtotal = numericCols[0].val;
    const subtotalIdx = numericCols[0].idx;
    const unitPrice = numericCols.length >= 2 && numericCols[1].idx < subtotalIdx ? numericCols[1].val : null;
    const stopIdx = unitPrice !== null ? numericCols[1].idx : subtotalIdx;

    let date = '';
    const textParts = [];
    for (let i = 0; i < stopIdx; i++) {
      const cell = cells[i];
      if (!cell) continue;
      if (i === 0 && /^\d{1,4}\.?$/.test(cell)) continue; // Abaikan nomor (boleh duplikat)
      if (!date && isDateToken(cell)) {
        date = cell;
        continue;
      }
      if (/^Rp\.?$/i.test(cell)) continue;
      textParts.push(cell);
    }

    let itemName = textParts.join(' ').replace(/\s+Rp\.?$/i, '').trim();
    if (!date) {
      const leadingDate = itemName.match(/^(\d{1,2}(?:\s*-\s*\d{1,2})?[\/.-]\d{1,2}[\/.-]\d{2,4})\s+(.+)$/);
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
      desc: [currentCategory ? `Kategori: ${currentCategory}` : '', date ? `Tanggal: ${date}` : '']
        .filter(Boolean)
        .join(' | '),
    });
  };

  for (const block of blocks) {
    if (block.type === 'paragraph') {
      const text = normalizeWhitespace(block.text);
      if (isNoiseLine(text)) continue;

      if (/^(ANGGARAN\s+(?:BIAYA|DANA)|LAPORAN\s+KEUANGAN)\b/i.test(text)) {
        inFinanceSection = true;
        mode = null;
        currentCategory = '';
        continue;
      }

      if (inFinanceSection) {
        if (/^(?:[AB]\.\s*)?(PEMASUKAN|PENERIMAAN)\b/i.test(text)) {
          mode = 'pemasukan';
          continue;
        }
        if (/^(?:[AB]\.\s*)?PENGELUARAN\b/i.test(text)) {
          mode = 'pengeluaran';
          currentCategory = '';
          continue;
        }
        if (/^(MENGETAHUI|LAMPIRAN\s+[IVX\d]+|DOKUMENTASI|BUKTI\s*-\s*BUKTI|DETAIL\s+PRODUK|CAPTURE\s+JARAK|SERTIFIKAT|BAB\s+[IVX]+)/i.test(text)) {
          inFinanceSection = false;
          mode = null;
          continue;
        }
        if (mode === 'pemasukan' && isTotalRowLabel(text)) {
          const val = parseRupiahValue(text);
          if (val !== null && (isGrandTotalRowLabel(text) || totalPemasukanDetected === null)) {
            totalPemasukanDetected = val;
          }
          continue;
        }
        if (mode === 'pengeluaran' && isTotalRowLabel(text)) {
          const val = parseRupiahValue(text);
          if (val !== null) {
            if (isGrandTotalRowLabel(text)) {
              totalPengeluaranDetected = val;
            } else {
              recordCategorySubtotal(val);
            }
          }
          continue;
        }
        // Tangkap sub-kategori yang dipisahkan sebagai paragraf oleh ekstraksi PDF
        if (mode === 'pengeluaran' && isRabCategoryCandidate(text)) {
          currentCategory = text;
          currentCategoryStartIdx = pengeluaran.length;
        }
      }
    } else if (block.type === 'table' && inFinanceSection) {
      // Auto-detect mode HANYA dari baris header kolom / judul sub-seksi eksplisit (gunakan \bSUMBER\b agar "Narasumber" tidak salah terdeteksi!)
      const firstRowCells = block.rows[0] || [];
      const firstRowJoined = firstRowCells.map((c) => normalizeWhitespace(c)).join(' ');
      if (/^(?:[AB]\.\s*)?(PEMASUKAN|PENERIMAAN)\b/i.test(firstRowJoined) && firstRowCells.length <= 2) {
        mode = 'pemasukan';
      } else if (/^(?:[AB]\.\s*)?PENGELUARAN\b/i.test(firstRowJoined) && firstRowCells.length <= 2) {
        mode = 'pengeluaran';
      } else if (isTableHeaderRow(firstRowCells)) {
        if (/\b(SUMBER|PENERIMAAN|PEMASUKAN)\b/i.test(firstRowJoined) && !/\b(PENGELUARAN|ITEM)\b/i.test(firstRowJoined)) {
          mode = 'pemasukan';
        } else if (/\b(ITEM|PENGELUARAN)\b/i.test(firstRowJoined)) {
          mode = 'pengeluaran';
        }
      }

      for (const row of block.rows) {
        if (mode === 'pemasukan') {
          processPemasukanRow(row);
        } else if (mode === 'pengeluaran') {
          processPengeluaranRow(row);
        }
      }
    }
  }

  return {
    pemasukan,
    pengeluaran,
    categorySubtotals,
    totalPemasukanDetected,
    totalPengeluaranDetected,
  };
}

const ROLE_CONTINUATION_RE = /^(jawab|fakultas|dpm|humas|prasarana|sarana|acara|dokumentasi|publikasi|konsumsi|logistik|dekorasi|perlengkapan|keamanan|dan\b)/i;

function splitNameLines(nameBlock) {
  const splitNames = String(nameBlock || '')
    .split(/\r?\n+/)
    .map((line) => normalizeWhitespace(line).replace(/^\d+[.)]\s*/, '').trim())
    .filter((line) => line.length >= 2 && !/^NIM\.?/i.test(line));

  if (splitNames.length === 1 && /\b2\.\s+[A-Z]/.test(splitNames[0])) {
    return splitNames[0]
      .split(/\s*(?=\d+\.\s+)/)
      .map((s) => s.replace(/^\d+\.\s*/, '').trim())
      .filter((s) => s.length >= 2);
  }
  return splitNames;
}

function makePanitiaEntry(role, name, { nim = '', division = '' } = {}) {
  const cleanRole = normalizeWhitespace(role).replace(/^\d{1,3}\.\s*/, '').trim();
  let cleanName = normalizeWhitespace(name);
  let extractedNim = normalizeWhitespace(nim);

  if (!extractedNim) {
    const nimMatch = cleanName.match(/\(\s*(?:NIP\s*:\s*|NIM\s*:\s*)?(\d{6,15})\s*\)\s*$/i);
    if (nimMatch) {
      extractedNim = nimMatch[1];
      cleanName = cleanName.slice(0, nimMatch.index).trim();
    }
  }

  return {
    role: cleanRole,
    name: cleanName,
    division: division || (/^(?:Sie\.?|DIVISI)\b/i.test(cleanRole) ? cleanRole : 'Panitia Pelaksana'),
    contact: '-',
    nim: extractedNim,
  };
}

/**
 * Parse Susunan Kepanitiaan dari array blocks terurut (DOCX maupun PDF).
 * Mendukung format tabel 3 kolom DPM ("[No, Jabatan, Nama]") dan format HIMSISFO
 * ("Jabatan : Nama (NIM)" serta heading "DIVISI ..." diikuti "1. Nama (NIM)").
 */
export function parsePanitiaFromBlocks(blocks) {
  const items = [];
  let inSection = false;
  let pendingSusunan = false;
  let lastRole = '';
  let currentDivision = '';

  const isPanitiaHeaderToken = (text) => {
    const compact = normalizeWhitespace(text).replace(/\s+/g, '').toUpperCase();
    return ['NO', 'NO.', 'N', 'O', 'JABATAN', 'NAMA', 'DIVISI'].includes(compact);
  };

  const isIgnorablePanitiaLine = (text) => {
    if (!text) return true;
    if (isNoiseLine(text)) return true;
    if (/^(SIDANG|KELUARGA\s+BESAR|UNIVERSITAS\s+MERCU|FAKULTAS\s+ILMU|PERIODE|\(?SU\)?$|ORGANIZING\s+(?:OF\s+)?COMMITTEE)/i.test(text)) {
      return true;
    }
    return isPanitiaHeaderToken(text);
  };

  const parseKeyValuePanitia = (roleRaw, valRaw) => {
    const role = normalizeWhitespace(roleRaw).replace(/:\s*$/, '').trim();
    let val = normalizeWhitespace(valRaw).replace(/^:\s*/, '').trim();
    if (!role || !val || isIgnorablePanitiaLine(role)) return false;
    if (!/^(Pelindung|Penasehat|Penasihat|Pembina|Penanggung\s+Jawab|Ketua\s+Pelaksana|Wakil\s+Ketua(?:\s+Pelaksana)?|Sekretaris|Bendahara|Koordinator\b|Anggota\b|Sie\.?\b)/i.test(role)) {
      return false;
    }
    let nim = '';
    const idMatch = val.match(/\(\s*(?:NIP\s*:\s*|NIM\s*:\s*)?(\d{6,15})\s*\)\s*$/i);
    if (idMatch) {
      nim = idMatch[1];
      val = val.slice(0, idMatch.index).trim();
    }
    const parenNameMatch = val.match(/\(([^()]{4,})\)\s*$/);
    if (parenNameMatch && /(Dekan|Pembina|Kepala|Ketua\s+Divisi|Wakil\s+Dekan)/i.test(val)) {
      val = parenNameMatch[1].trim();
    }
    if (val.length >= 2) {
      lastRole = role;
      items.push(makePanitiaEntry(role, val, { nim, division: currentDivision }));
      return true;
    }
    return false;
  };

  for (const block of blocks) {
    if (block.type === 'paragraph') {
      const text = normalizeWhitespace(block.text);
      if (isNoiseLine(text)) continue;

      if (/^SUSUNAN\s+(?:KE)?PANITIA(?:AN)?\b/i.test(text)) {
        inSection = true;
        pendingSusunan = false;
        lastRole = '';
        currentDivision = '';
        continue;
      }

      if (/^SUSUNAN$/i.test(text)) {
        pendingSusunan = true;
        continue;
      }

      if (pendingSusunan) {
        pendingSusunan = false;
        if (/^(?:KE)?PANITIA(?:AN)?\b/i.test(text)) {
          inSection = true;
          lastRole = '';
          currentDivision = '';
          continue;
        }
      }

      if (inSection) {
        if (
          isSectionBoundaryHeading(text) &&
          !/^SUSUNAN\s+(?:KE)?PANITIA/i.test(text)
        ) {
          inSection = false;
          lastRole = '';
          currentDivision = '';
          continue;
        }

        if (isIgnorablePanitiaLine(text) || /^NIM\.?/i.test(text)) continue;

        if (/^DIVISI\s+[A-Z]/i.test(text) && text.length <= 60 && !text.includes(':')) {
          currentDivision = text;
          lastRole = `Anggota ${text}`;
          continue;
        }

        const kvMatch = text.match(/^([^:]{2,40})\s*:\s*(.+)$/);
        if (kvMatch && parseKeyValuePanitia(kvMatch[1], kvMatch[2])) {
          continue;
        }

        // Baris pejabat multi-baris HIMSISFO: "(Dr. Bambang Jokonowo, S.Si., MTI)" lalu "(NIP : 105700268)" atau "(41824010060)"
        if (items.length > 0 && /^\([^()]+\)$/.test(text)) {
          const inner = text.slice(1, -1).trim();
          const lastItem = items[items.length - 1];
          const idOnlyMatch = inner.match(/^(?:NIP|NIM)\s*:\s*(\d{6,15})$|^(\d{6,15})$/i);
          if (idOnlyMatch) {
            if (!lastItem.nim) lastItem.nim = idOnlyMatch[1] || idOnlyMatch[2];
            continue;
          }
          if (
            /^(Pelindung|Penasehat|Penasihat|Pembina|Penanggung\s+Jawab)/i.test(lastItem.role) &&
            /(Dekan|Pembina|Kepala|Ketua\s+Divisi|Wakil\s+Dekan)/i.test(lastItem.name) &&
            inner.length >= 4
          ) {
            lastItem.name = inner;
            continue;
          }
        }

        // Baris 1-baris bernomor yang tergabung di PDF: "3. Penanggung Jawab Fakultas Saruni Dwiasnati, ST,MM.,M.Kom"
        const mergedNumRoleMatch = text.match(
          /^\d{1,2}\.\s*(Pelindung|Penasihat|Penasehat|Pembina|Penanggung\s+Jawab(?:\s+(?:Fakultas|DPM|BEM|HIMSISFO|HiMTI|Ormawa))?|Ketua\s+Pelaksana|Ketua\s+Sidang|Wakil\s+Ketua(?:\s+Pelaksana)?|Sekretaris|Bendahara|Dewan\s+Presidium|Notulensi|Sie\.\s+\S+)\s+(.+)$/i
        );
        if (mergedNumRoleMatch) {
          const r = normalizeWhitespace(mergedNumRoleMatch[1]);
          const n = normalizeWhitespace(mergedNumRoleMatch[2]);
          if (n.length >= 2) {
            lastRole = r;
            items.push(makePanitiaEntry(r, n, { division: currentDivision }));
            continue;
          }
        }

        // Baris lanjutan dari sel PDF atau daftar bernomor di bawah heading DIVISI
        if (lastRole && (items.length > 0 || currentDivision)) {
          const numberedMatch = text.match(/^\d+[.)]\s*(.+)$/);
          if (numberedMatch) {
            const candidateName = numberedMatch[1].trim();
            if (candidateName.length >= 2) {
              items.push(makePanitiaEntry(lastRole, candidateName, { division: currentDivision }));
            }
            continue;
          }

          if (items.length > 0 && ROLE_CONTINUATION_RE.test(text) && text.split(/\s+/).length <= 3) {
            const updatedRole = `${lastRole} ${text}`.trim();
            lastRole = updatedRole;
            const prevRole = items[items.length - 1].role;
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
      }
    } else if (block.type === 'table' && inSection) {
      for (const rawCells of block.rows) {
        const cleanRaw = rawCells.map((c) => String(c || '').trim());
        const nonEmpty = cleanRaw.filter(Boolean);
        if (nonEmpty.length === 0) continue;

        const firstNoSpaces = nonEmpty[0].replace(/\s+/g, '').toUpperCase();
        if (firstNoSpaces === 'NO' || firstNoSpaces === 'NO.' || isPanitiaHeaderToken(nonEmpty[0])) {
          if (nonEmpty.length <= 3 && nonEmpty.every((c) => isPanitiaHeaderToken(c))) {
            continue;
          }
        }

        // Format baris tabel BEM: ["Organizing of Committee\nKetua Pelaksana", ":", "Theo Melvin Timothy", "(41824010083)"]
        // atau ["Sie Acara\nKoordinator", ":", "1. Andrew Anthony Weterveld", "(41824010052)"]
        const roleLines = nonEmpty[0]
          .split(/\r?\n+/)
          .map((l) => normalizeWhitespace(l))
          .filter((l) => l && !/^ORGANIZING\s+(?:OF\s+)?COMMITTEE$/i.test(l));
        const cleanedRoleHead = roleLines.join(' ').trim();
        const isSieKoordinator = /^(?:Sie\.?|DIVISI)\s+[A-Za-z]/i.test(roleLines[0] || '') &&
          roleLines.some((l) => /^Koordinator$/i.test(l));

        if (
          nonEmpty.length >= 3 &&
          nonEmpty[1] === ':' &&
          cleanedRoleHead
        ) {
          const valRaw = nonEmpty.slice(2).join(' ').trim();
          const roleToUse = isSieKoordinator ? roleLines[0] : cleanedRoleHead;
          if (isSieKoordinator) {
            currentDivision = roleLines[0];
          }
          const cleanNameVal = valRaw.replace(/^\d+[.)]\s*/, '').trim();
          if (cleanNameVal.length >= 2) {
            lastRole = roleToUse;
            items.push(makePanitiaEntry(roleToUse, cleanNameVal, { division: currentDivision }));
            continue;
          }
        }

        // Baris lanjutan anggota bernomor gaya BEM: ["", "", "2. Desnita Nurfida", "(41824010070)"]
        // Wajib ada huruf setelah nomor agar baris tabel DPM ["2.", "Penasihat", "Nama"] tidak salah tertangkap!
        if (lastRole && /^\d+[.)]\s+[A-Za-z]/.test(nonEmpty[0])) {
          const joinedMember = nonEmpty.join(' ').replace(/^\d+[.)]\s*/, '').trim();
          if (joinedMember.length >= 2) {
            items.push(makePanitiaEntry(lastRole, joinedMember, { division: currentDivision }));
            continue;
          }
        }

        if (
          nonEmpty.length >= 2 &&
          (nonEmpty[1].startsWith(':') || nonEmpty[0].endsWith(':')) &&
          parseKeyValuePanitia(cleanedRoleHead || nonEmpty[0], nonEmpty.slice(1).join(' '))
        ) {
          continue;
        }

        if (currentDivision && /^\d{1,3}\.?$/.test(nonEmpty[0]) && nonEmpty.length >= 2) {
          const joinedRest = nonEmpty.slice(1).join(' ').trim();
          if (joinedRest.length >= 2) {
            items.push(makePanitiaEntry(lastRole || `Anggota ${currentDivision}`, joinedRest, { division: currentDivision }));
            continue;
          }
        }

        if (nonEmpty.length < 2) {
          const solo = normalizeWhitespace(nonEmpty[0]);
          if (!solo || isIgnorablePanitiaLine(solo) || !lastRole) continue;
          const numbered = solo.match(/^\d+[.)]\s*(.+)$/);
          if (numbered) {
            items.push(makePanitiaEntry(lastRole, numbered[1], { division: currentDivision }));
          } else if (solo.split(/\s+/).length >= 2) {
            items.push(makePanitiaEntry(lastRole, solo, { division: currentDivision }));
          }
          continue;
        }

        let roleIdx = 0;
        if (/^\d{1,3}\.?$/.test(nonEmpty[0]) && nonEmpty.length >= 3) {
          roleIdx = 1;
        }
        const role = normalizeWhitespace(nonEmpty[roleIdx]);
        const nameBlock = nonEmpty[roleIdx + 1];
        if (!role || !nameBlock || isPanitiaHeaderToken(role)) continue;

        lastRole = role;
        const finalNames = splitNameLines(nameBlock);
        for (const name of finalNames) {
          items.push(makePanitiaEntry(role, name, { division: currentDivision }));
        }
      }
    }
  }

  return items;
}

export function buildCrossValidation(rabResult, summaryTotals) {
  const sumPengeluaran = rabResult.pengeluaran.reduce((acc, item) => acc + (Number(item.subtotal) || 0), 0);
  const sumPemasukan = rabResult.pemasukan.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);

  const checks = [];
  if (sumPengeluaran > 0 && rabResult.totalPengeluaranDetected !== null) {
    checks.push({
      label: 'Jumlah Item Pengeluaran vs Total Biaya Tabel',
      expected: rabResult.totalPengeluaranDetected,
      actual: sumPengeluaran,
      diff: sumPengeluaran - rabResult.totalPengeluaranDetected,
      ok: sumPengeluaran === rabResult.totalPengeluaranDetected,
    });
  }
  if (sumPengeluaran > 0 && rabResult.totalPemasukanDetected !== null) {
    checks.push({
      label: 'Total Pengeluaran vs Total Pemasukan',
      expected: rabResult.totalPemasukanDetected,
      actual: sumPengeluaran,
      diff: sumPengeluaran - rabResult.totalPemasukanDetected,
      ok: sumPengeluaran === rabResult.totalPemasukanDetected,
    });
  }
  if (sumPengeluaran > 0 && summaryTotals.biayaDiajukan !== null) {
    checks.push({
      label: 'Total Item Pengeluaran vs Konfirmasi Konsultasi',
      expected: summaryTotals.biayaDiajukan,
      actual: sumPengeluaran,
      diff: sumPengeluaran - summaryTotals.biayaDiajukan,
      ok: sumPengeluaran === summaryTotals.biayaDiajukan,
    });
  }
  if (sumPengeluaran > 0 && summaryTotals.totalPengeluaranDana !== null) {
    checks.push({
      label: 'Total Item Pengeluaran vs Lembar Pemeriksaan LPJ',
      expected: summaryTotals.totalPengeluaranDana,
      actual: sumPengeluaran,
      diff: sumPengeluaran - summaryTotals.totalPengeluaranDana,
      ok: sumPengeluaran === summaryTotals.totalPengeluaranDana,
    });
  }

  const categorySubtotals = rabResult.categorySubtotals || [];
  const failedCategoryChecks = categorySubtotals.filter((c) => !c.ok);
  for (const cat of failedCategoryChecks) {
    checks.push({
      label: `Subtotal Kategori ${cat.category}`,
      expected: cat.expected,
      actual: cat.actual,
      diff: cat.diff,
      ok: false,
    });
  }

  let status = 'none';
  if (checks.length > 0) {
    status = checks.every((c) => c.ok) ? 'match' : 'mismatch';
  } else if (sumPengeluaran > 0) {
    status = 'partial';
  }

  return {
    status,
    sumPengeluaran,
    sumPemasukan,
    categorySubtotals,
    checks,
  };
}

const ID_MONTHS = {
  januari: 1,
  februari: 2,
  maret: 3,
  april: 4,
  mei: 5,
  juni: 6,
  juli: 7,
  agustus: 8,
  september: 9,
  oktober: 10,
  november: 11,
  desember: 12,
};

function toYmd(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!Number.isInteger(y) || y < 2000 || y > 2100) return '';
  if (!Number.isInteger(m) || m < 1 || m > 12) return '';
  if (!Number.isInteger(d) || d < 1 || d > 31) return '';
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseIndonesianDateToYmd(text) {
  const clean = normalizeWhitespace(text);
  const match = clean.match(
    /\b(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+(\d{4})\b/i
  );
  if (!match) return '';
  return toYmd(match[3], ID_MONTHS[match[2].toLowerCase()], match[1]);
}

function isContiguousDates(sortedDates) {
  if (sortedDates.length <= 1) return true;
  for (let i = 1; i < sortedDates.length; i++) {
    const prev = new Date(`${sortedDates[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${sortedDates[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (diffDays !== 1) return false;
  }
  return true;
}

function stripOuterQuotes(text) {
  return String(text || '')
    .trim()
    .replace(/^["'\u201c\u201d]+|["'\u201c\u201d]+$/g, '')
    .trim();
}

function isTemplatePlaceholder(text) {
  return /\.{4,}|di\s*isi\s+|berisi\s+penjelasan/i.test(text);
}

/**
 * Ekstraksi metadata utama Proposal/LPJ:
 * - title, description (Latar Belakang), tujuan (Tujuan Kegiatan), location,
 *   targetPeserta, pic, startDate, endDate, eventDates, scheduleMode.
 * Catatan: Publikasi & Dokumentasi sengaja TIDAK di-auto-detect (isi manual oleh pengurus).
 */
export function parseMetadataFromBlocks(blocks, { rundown = [], rab = null, kepanitiaan = [] } = {}) {
  const lines = [];
  const kvLines = [];
  for (const b of blocks) {
    if (b.type === 'paragraph') {
      const clean = normalizeWhitespace(b.text);
      if (clean && !isNoiseLine(clean)) {
        lines.push(clean);
        kvLines.push(clean);
      }
    } else if (b.type === 'table') {
      for (const row of b.rows) {
        const joined = normalizeWhitespace(row.filter(Boolean).join(' ')).replace(/\s+:\s*/g, ' : ');
        if (joined && !isNoiseLine(joined)) {
          kvLines.push(joined);
        }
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
    // Jika Nama Usulan Kegiatan terpotong di titik dua (misal "... Smart AI:"), pakai nama resmi dari B. Nama dan Tema bila tersedia
    if (/:\s*$/.test(rawTitle) && namaInlineMatch && !isTemplatePlaceholder(namaInlineMatch[1])) {
      title = stripOuterQuotes(namaInlineMatch[1]);
    } else {
      title = rawTitle.replace(/\s*[:|-]\s*$/, '').trim();
    }
  }
  if (!title && namaInlineMatch && !isTemplatePlaceholder(namaInlineMatch[1])) {
    title = stripOuterQuotes(namaInlineMatch[1]);
  }
  if (!title) {
    const namaIniIdx = lines.findIndex((l) => /Nama\s+Kegiatan\s+ini\s+adalah/i.test(l));
    if (namaIniIdx !== -1 && lines[namaIniIdx + 1]) {
      const candidate = stripOuterQuotes(lines[namaIniIdx + 1]);
      if (candidate && !isTemplatePlaceholder(candidate) && candidate.length <= 140) {
        title = candidate;
      }
    }
  }

  // 2. Lokasi / Tempat
  let location = '';
  const tempatMatch = fullText.match(/\bTempat(?:\s+Kegiatan)?\s*:\s*([^\n]+)/i);
  if (tempatMatch && !isTemplatePlaceholder(tempatMatch[1])) {
    location = tempatMatch[1].trim();
  }

  // 3. PIC / Ketua Pelaksana
  let pic = '';
  const ketuaRow = kepanitiaan.find((p) => /^ketua\s+pelaksana$/i.test((p.role || '').trim()));
  if (ketuaRow?.name) {
    pic = ketuaRow.name;
  } else {
    const pjMatch = fullText.match(/Nama\s+Penanggung\s+Jawab\s*:\s*([^\n]+)/i);
    if (pjMatch && !isTemplatePlaceholder(pjMatch[1])) {
      pic = pjMatch[1].replace(/\s*\(\s*\d{6,}\s*\)\s*$/, '').trim();
    }
  }

  // 4. Latar Belakang (Deskripsi)
  const descriptionParts = [];
  let inLatar = false;
  for (const line of lines) {
    if (/^(?:[A-Z]\.\s*)?(?:\d+\.\s*)?Latar\s+Belakang\b/i.test(line)) {
      inLatar = true;
      continue;
    }
    if (inLatar) {
      if (
        /^(?:[A-Z]\.\s*)?(?:\d+\.\s*)?(Nama\s+dan\s+Tema|Tujuan|Target|Waktu\s+dan\s+Tempat|Parameter|Pelaksanaan|Susunan|Pengesahan|Bentuk\s+Rencana|Rencana\s+Anggaran|Laporan\s+Keuangan|Evaluasi|Saran|Penutup)/i.test(
          line
        )
      ) {
        break;
      }
      if (!isTemplatePlaceholder(line) && line.length >= 20) {
        descriptionParts.push(line);
      }
    }
  }
  const description = descriptionParts.join('\n\n');

  // 5. Tujuan Kegiatan / Output
  const tujuan = [];
  let inTujuan = false;
  for (const line of lines) {
    if (/^(?:[A-Z]\.\s*)?(?:\d+\.\s*)?Tujuan(?:\s+Kegiatan)?\b/i.test(line)) {
      inTujuan = true;
      continue;
    }
    if (inTujuan) {
      if (
        /^(?:[A-Z]\.\s*)?(?:\d+\.\s*)?(Target|Waktu|Parameter|Pelaksanaan|Susunan|Pengesahan|Bentuk\s+Rencana|Rencana\s+Anggaran|Laporan\s+Keuangan|Evaluasi|Saran|Penutup)/i.test(
          line
        )
      ) {
        break;
      }
      if (isTemplatePlaceholder(line)) continue;
      if (/^(?:Adapun\s+)?Tujuan\s+.*:\s*$/i.test(line)) continue;
      const cleaned = line.replace(/^(?:\d+[.)]|[a-z][.)]|[-•*])\s*/i, '').trim();
      if (cleaned.length >= 5) {
        tujuan.push(cleaned);
      }
    }
  }

  // 6. Target Peserta (angka & teks asli — scan kvLines agar baris pertama yang terindentasi tidak terlewat)
  let targetPeserta = null;
  let targetAudience = '';
  let inTarget = false;
  const targetLines = [];
  let targetCounts = [];
  for (const line of kvLines) {
    if (/^(?:[A-Z]\.\s*)?Target\s+(?:Kegiatan|Peserta)\b/i.test(line)) {
      inTarget = true;
      continue;
    }
    if (inTarget) {
      if (/^(?:[A-Z]\.\s*)?(Waktu|Susunan|Pengesahan|Bentuk|Rencana|Penutup)/i.test(line)) break;
      if (!isTemplatePlaceholder(line)) targetLines.push(line);
      const countMatches = line.matchAll(/\b(\d{1,5})\s*(?:orang|org|peserta|mahasiswa|siswa(?:\/i)?|siswi|pelajar)\b/gi);
      for (const cm of countMatches) {
        const val = Number(cm[1]);
        if (val > 0) targetCounts.push(val);
      }
    }
  }
  if (targetCounts.length > 0) {
    targetPeserta = targetCounts.reduce((acc, n) => acc + n, 0);
  }
  if (targetLines.length > 0) {
    targetAudience = targetLines.join(' ').trim();
  }
  if (!targetPeserta && rab?.pengeluaran?.length > 0) {
    for (const item of rab.pengeluaran) {
      const catMatch = String(item.category || '').match(/\((\d{1,5})\s*(?:org|orang|peserta)\)/i);
      if (catMatch) {
        targetPeserta = Number(catMatch[1]);
        break;
      }
    }
  }

  // 7. Tanggal Pelaksanaan (prioritas: header tabel Rundown -> rentang teks "X s/d Y Bulan Tahun")
  const dateSet = new Set();
  for (const item of rundown) {
    if (item.dateLabel) {
      const ymd = parseIndonesianDateToYmd(item.dateLabel);
      if (ymd) dateSet.add(ymd);
    }
  }

  if (dateSet.size === 0) {
    // Cek pola multi-tanggal dalam 1 bulan: beruntun ("16 - 18 Desember 2026") maupun non-beruntun ("9, 10, dan 14 November 2026")
    const tanggalLineMatch = fullText.match(
      /(?:Tanggal|Waktu\s+Pelaksanaan|Waktu)\s*:\s*([^\n]+?)\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+(\d{4})/i
    );
    if (tanggalLineMatch) {
      const dayExpr = tanggalLineMatch[1];
      const month = ID_MONTHS[tanggalLineMatch[2].toLowerCase()];
      const year = Number(tanggalLineMatch[3]);
      const rangeTokenRe = /(\d{1,2})\s*(?:s\/?d\.?|-)\s*(\d{1,2})/gi;
      let remainder = dayExpr;
      let rm;
      while ((rm = rangeTokenRe.exec(dayExpr)) !== null) {
        const d1 = Number(rm[1]);
        const d2 = Number(rm[2]);
        if (d2 >= d1 && d2 - d1 <= 14) {
          for (let d = d1; d <= d2; d++) {
            const ymd = toYmd(year, month, d);
            if (ymd) dateSet.add(ymd);
          }
        }
        remainder = remainder.replace(rm[0], ' ');
      }
      const singleDays = remainder.match(/\b(\d{1,2})\b/g) || [];
      for (const sd of singleDays) {
        const ymd = toYmd(year, month, Number(sd));
        if (ymd) dateSet.add(ymd);
      }
    }
    if (dateSet.size === 0) {
      const singleMatch = fullText.match(
        /(?:Tanggal|Waktu\s+Pelaksanaan)\s*:[^\n]*?(\d{1,2}\s+(?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+\d{4})/i
      );
      if (singleMatch) {
        const ymd = parseIndonesianDateToYmd(singleMatch[1]);
        if (ymd) dateSet.add(ymd);
      }
    }
  }

  const eventDates = Array.from(dateSet).sort();
  let scheduleMode = 'single';
  if (eventDates.length > 1) {
    scheduleMode = isContiguousDates(eventDates) ? 'range' : 'custom';
  }

  return {
    title,
    description,
    tujuan,
    location,
    pic,
    targetPeserta,
    targetAudience,
    startDate: eventDates[0] || '',
    endDate: eventDates[eventDates.length - 1] || '',
    eventDates,
    scheduleMode,
  };
}

/**
 * Pipeline utama dari blocks terurut -> hasil terstruktur.
 */
export function parseDocumentBlocks(blocks, meta = {}) {
  const summaryFullText = blocks
    .map((b) =>
      b.type === 'paragraph'
        ? b.text
        : b.rows.map((r) => r.filter(Boolean).join(' ')).join('\n')
    )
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
  const rabStatus =
    rab.pengeluaran.length === 0
      ? 'empty'
      : validation.status === 'match'
        ? 'verified'
        : 'review';
  const distinctDays = new Set(rundown.map((r) => r.day)).size;
  const missingTimeCount = rundown.filter((r) => !r.time || !r.session).length;
  const rundownStatus =
    rundown.length === 0 ? 'empty' : missingTimeCount === 0 ? 'verified' : 'review';
  const hasKetuaPelaksana = kepanitiaan.some((p) => /^ketua\s+pelaksana$/i.test((p.role || '').trim()));
  const panitiaStatus =
    kepanitiaan.length === 0
      ? 'empty'
      : kepanitiaan.every((p) => p.name && p.role)
        ? 'verified'
        : 'review';

  const quality = {
    rab: {
      status: rabStatus,
      count: rab.pengeluaran.length,
      total: validation.sumPengeluaran,
      categoryChecksPassed: categorySubtotals.filter((c) => c.ok).length,
      categoryChecksTotal: categorySubtotals.length,
    },
    rundown: {
      status: rundownStatus,
      count: rundown.length,
      daysCount: distinctDays,
      missingTimeCount,
    },
    kepanitiaan: {
      status: panitiaStatus,
      count: kepanitiaan.length,
      hasKetuaPelaksana,
    },
    readyWithoutManualCheck:
      rabStatus === 'verified' && rundownStatus === 'verified' && panitiaStatus !== 'review',
  };

  return {
    docType,
    isScanned: false,
    metadata,
    rundown,
    pemasukan: rab.pemasukan,
    pengeluaran: rab.pengeluaran,
    totalPemasukanDetected: rab.totalPemasukanDetected,
    totalPengeluaranDetected: rab.totalPengeluaranDetected,
    totalAnggaran:
      validation.sumPengeluaran ||
      rab.totalPengeluaranDetected ||
      summaryTotals.totalPengeluaranDana ||
      summaryTotals.biayaDiajukan ||
      0,
    kepanitiaan,
    summaryTotals,
    validation,
    quality,
    fileName: meta.fileName || '',
    warnings: [],
  };
}

/**
 * Ekstraksi blocks dari file DOCX (word/document.xml) menggunakan jszip.
 */
async function extractBlocksFromDocx(file) {
  const { default: JSZip } = await import('jszip');
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  const xmlFile = zip.file('word/document.xml');
  if (!xmlFile) {
    throw new Error('Isi dokumen DOCX tidak valid (word/document.xml tidak ditemukan).');
  }

  const xmlText = await xmlFile.async('text');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  const body = xmlDoc.getElementsByTagNameNS('*', 'body')[0];
  if (!body) return [];

  const getParagraphText = (pNode) => {
    const pieces = [];
    const walk = (node) => {
      const local = node.localName;
      if (local === 't') {
        pieces.push(node.textContent || '');
      } else if (local === 'br' || local === 'cr') {
        pieces.push('\n');
      } else if (local === 'tab') {
        pieces.push(' ');
      } else if (node.childNodes) {
        for (const child of node.childNodes) {
          walk(child);
        }
      }
    };
    walk(pNode);
    return pieces.join('').trim();
  };

  const blocks = [];
  for (const child of body.childNodes) {
    if (child.localName === 'p') {
      const text = getParagraphText(child);
      if (text && !isNoiseLine(text)) {
        blocks.push({ type: 'paragraph', text });
      }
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
              const pText = getParagraphText(tcChild);
              if (pText) cellLines.push(pText);
            }
          }
          cells.push(cellLines.join('\n').trim());
        }
        if (cells.some(Boolean)) rows.push(cells);
      }
      if (rows.length > 0) {
        blocks.push({ type: 'table', rows });
      }
    }
  }

  return blocks;
}

/**
 * Ekstraksi blocks dari PDF teks asli menggunakan pdfjs-dist (koordinat X/Y).
 */
/**
 * Ekstraksi blocks dari objek PDFDocumentProxy (dipakai di browser maupun pengujian Node).
 */
export async function extractBlocksFromPdfDocument(pdf) {
  const blocks = [];
  let totalMeaningfulChars = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    // Kelompokkan item berdasarkan koordinat Y (toleransi 3.5pt)
    const rowBuckets = [];
    for (const item of content.items) {
      const str = String(item.str || '');
      if (!str.trim()) continue;
      const x = item.transform?.[4] ?? 0;
      const y = item.transform?.[5] ?? 0;

      let bucket = rowBuckets.find((b) => Math.abs(b.y - y) <= 3.5);
      if (!bucket) {
        bucket = { y, items: [] };
        rowBuckets.push(bucket);
      }
      bucket.items.push({ x, w: item.width || 0, h: item.height || 10, str });
    }

    // Urut dari atas ke bawah (Y besar -> kecil)
    rowBuckets.sort((a, b) => b.y - a.y);

    const pageLines = [];
    for (const bucket of rowBuckets) {
      bucket.items.sort((a, b) => a.x - b.x);
      // Pisah jadi cell bila ada jarak horizontal signifikan (>= 16pt).
      // Tambah spasi antar text-run HANYA bila gap >= ambang spasi font (agar "Rp3"+".900.000" tidak jadi "Rp3 .900.000").
      const cells = [];
      let current = '';
      let lastEnd = null;
      for (const it of bucket.items) {
        const gap = lastEnd !== null ? it.x - lastEnd : 0;
        if (lastEnd !== null && gap >= 16) {
          if (current.trim()) cells.push(current.trim());
          current = it.str;
        } else {
          const minSpaceGap = Math.max(1.0, (it.h || 10) * 0.14);
          const needsSpace =
            current &&
            !current.endsWith(' ') &&
            !it.str.startsWith(' ') &&
            gap >= minSpaceGap;
          current += (needsSpace ? ' ' : '') + it.str;
        }
        lastEnd = it.x + it.w;
      }
      if (current.trim()) cells.push(current.trim());

      const joinedLine = normalizeWhitespace(cells.join(' '));
      if (!joinedLine || isNoiseLine(joinedLine)) continue;
      totalMeaningfulChars += joinedLine.length;

      // Gabungkan cell nominal Rupiah yang terpisah jarak >= 16pt:
      // ["Rp", "250.000"], ["Rp3", ".900.000"], ["Rp6", "30.000"], ["Rp75", ".000"]
      const compactCells = [];
      for (let cIdx = 0; cIdx < cells.length; cIdx++) {
        let cur = cells[cIdx].trim();
        while (cIdx + 1 < cells.length) {
          const next = (cells[cIdx + 1] || '').trim();
          const isRpPrefix = /^Rp\.?\s*[\d.,]*$/i.test(cur);
          const isNumTail =
            /^(?:[.,]\d{3})+$/.test(next) ||
            /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(next) ||
            (/^Rp\.?$/i.test(cur) && /^\d[\d.,]*$/.test(next));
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

    // Satukan baris "Rp." yang terpotong ke baris berikutnya (contoh: "Rp." -> "1.500.000")
    const mergedLines = [];
    for (let i = 0; i < pageLines.length; i++) {
      const row = pageLines[i];
      if (
        row.length === 1 &&
        /^[\d]{1,3}(?:\.\d{3})+$/.test(row[0].trim()) &&
        mergedLines.length > 0 &&
        /Rp\.?$/i.test(mergedLines[mergedLines.length - 1][mergedLines[mergedLines.length - 1].length - 1])
      ) {
        const prev = mergedLines[mergedLines.length - 1];
        prev[prev.length - 1] = `${prev[prev.length - 1]} ${row[0].trim()}`;
      } else {
        mergedLines.push(row);
      }
    }

    // Ubah setiap baris jadi paragraf / baris tabel
    let currentTableRows = [];
    const flushTable = () => {
      if (currentTableRows.length > 0) {
        blocks.push({ type: 'table', rows: currentTableRows });
        currentTableRows = [];
      }
    };

    for (const cells of mergedLines) {
      const joined = normalizeWhitespace(cells.join(' '));
      const isHeadingLike =
        isSectionBoundaryHeading(joined) ||
        /^(PEMASUKAN|PENERIMAAN|PENGELUARAN|TERBILANG|MENGETAHUI)/i.test(joined);

      if (isHeadingLike) {
        flushTable();
        blocks.push({ type: 'paragraph', text: joined });
      } else if (cells.length >= 2) {
        currentTableRows.push(cells);
      } else {
        // Baris tunggal di dalam konteks tabel (misal sub-kategori "PERLENGKAPAN" atau "Hari Pertama (...)")
        const isDay = parseDayHeader(joined) !== null;
        if (currentTableRows.length > 0 && !isDay) {
          flushTable();
          blocks.push({ type: 'paragraph', text: joined });
        } else if (isDay) {
          flushTable();
          blocks.push({ type: 'paragraph', text: joined });
        } else {
          blocks.push({ type: 'paragraph', text: joined });
        }
      }
    }
    flushTable();
  }

  if (pdf.numPages >= 1 && totalMeaningfulChars < 80) {
    return { isScanned: true, blocks: [] };
  }

  return { isScanned: false, blocks };
}

/**
 * Ekstraksi blocks dari file PDF teks asli menggunakan pdfjs-dist (koordinat X/Y).
 */
async function extractBlocksFromPdf(file) {
  const pdfjsLib = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  return extractBlocksFromPdfDocument(pdf);
}

/**
 * Fungsi utama yang dipanggil komponen UI saat user mengunggah Proposal/LPJ (.docx / .pdf).
 */
export async function parseProposalOrLpjFile(file) {
  if (!file) {
    throw new Error('Berkas tidak ditemukan.');
  }

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (ext === 'doc') {
    return {
      docType: 'unknown',
      isScanned: false,
      unsupportedFormat: true,
      rundown: [],
      pemasukan: [],
      pengeluaran: [],
      kepanitiaan: [],
      totalAnggaran: 0,
      totalPemasukanDetected: null,
      totalPengeluaranDetected: null,
      summaryTotals: {},
      validation: { status: 'none', sumPengeluaran: 0, sumPemasukan: 0, checks: [] },
      fileName: file.name,
      warnings: [
        'Format .doc lama tidak dapat dibaca otomatis di browser. Simpan sebagai .docx atau .pdf teks asli untuk auto-detect.',
      ],
    };
  }

  if (ext === 'docx') {
    const blocks = await extractBlocksFromDocx(file);
    return parseDocumentBlocks(blocks, { fileName: file.name });
  }

  if (ext === 'pdf') {
    const { isScanned, blocks } = await extractBlocksFromPdf(file);
    if (isScanned) {
      return {
        docType: 'unknown',
        isScanned: true,
        rundown: [],
        pemasukan: [],
        pengeluaran: [],
        kepanitiaan: [],
        totalAnggaran: 0,
        totalPemasukanDetected: null,
        totalPengeluaranDetected: null,
        summaryTotals: {},
        validation: { status: 'none', sumPengeluaran: 0, sumPemasukan: 0, checks: [] },
        fileName: file.name,
        warnings: [
          'PDF ini berupa hasil scan gambar tanpa teks asli. Silakan isi Rundown & RAB secara manual atau unggah versi DOCX / PDF teks asli.',
        ],
      };
    }
    return parseDocumentBlocks(blocks, { fileName: file.name });
  }

  throw new Error('Format file belum didukung. Gunakan .pdf atau .docx.');
}
