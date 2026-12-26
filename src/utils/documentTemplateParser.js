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
  /Sekretariat\s+Gedung\s+D\s+Lantai\s*4/i,
  /mercubuana\.ac\.id/i,
  /umb@mercubuana\.ac\.id/i,
  /Telp\.?\s*021\s*584/i,
  /Fax\.?\s*021\s*584/i,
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
  const cleaned = String(raw)
    .replace(/[\r\n]+/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/Rp\.?\s*/gi, 'Rp ')
    .replace(/[,-]+\s*$/g, '')
    .trim();

  if (!cleaned) return null;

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
  return /^(SUSUNAN\s+(?:JADWAL\s+)?ACARA|SUSUNAN\s+KEPANITIAAN|SUSUNAN\s+PANITIA|ANGGARAN\s+BIAYA|LAPORAN\s+KEUANGAN|LEMBAR\s+PENGESAHAN|DOKUMENTASI|BUKTI\s*-\s*BUKTI|LAMPIRAN\s+[IVX\d]+)/.test(
    clean
  );
}

function isTotalRowLabel(text) {
  return /^(TOTAL\s+(?:BIAYA|PENGELUARAN|PEMASUKAN|PENERIMAAN|ANGGARAN)|JUMLAH\s+TOTAL|GRAND\s+TOTAL)/i.test(
    normalizeWhitespace(text)
  );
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
  let currentDay = 1;
  let currentDateLabel = '';

  const processRow = (cells) => {
    const cleanCells = cells.map((c) => normalizeWhitespace(c)).filter(Boolean);
    if (cleanCells.length === 0) return;

    // Baris header hari tergabung (misal: "Hari Pertama (Senin, 9 November 2026)")
    const joined = cleanCells.join(' ');
    const dayHeader = parseDayHeader(joined);
    if (dayHeader && cleanCells.length <= 2) {
      currentDay = dayHeader.day;
      currentDateLabel = dayHeader.dateLabel;
      return;
    }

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
        // Berhenti saat masuk seksi besar lain (bukan judul hari)
        const dayHeader = parseDayHeader(text);
        if (dayHeader) {
          currentDay = dayHeader.day;
          currentDateLabel = dayHeader.dateLabel;
          continue;
        }

        if (
          /^(SUSUNAN\s+KEPANITIAAN|SUSUNAN\s+PANITIA|ANGGARAN\s+BIAYA|LAPORAN\s+KEUANGAN|LEMBAR\s+PENGESAHAN|DOKUMENTASI|BUKTI\s*-\s*BUKTI|LAMPIRAN\s+[IVX\d]+)/i.test(
            text
          )
        ) {
          inSection = false;
          continue;
        }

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
  let totalPemasukanDetected = null;
  let totalPengeluaranDetected = null;

  let inFinanceSection = false;
  let mode = null; // 'pemasukan' | 'pengeluaran' | null
  let currentCategory = '';

  const processPemasukanRow = (rawCells) => {
    const cells = rawCells.map((c) => normalizeWhitespace(c));
    const nonEmpty = cells.filter(Boolean);
    if (nonEmpty.length === 0) return;

    const joined = nonEmpty.join(' ');
    if (isTableHeaderRow(nonEmpty)) return;
    if (/^Terbilang\s*:/i.test(joined)) return;

    if (isTotalRowLabel(joined)) {
      const amounts = nonEmpty.map((c) => parseRupiahValue(c)).filter((v) => v !== null);
      if (amounts.length > 0) totalPemasukanDetected = amounts[amounts.length - 1];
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
      textParts.push(cell);
    }
    const label = textParts.join(' ').trim();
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

    if (isTotalRowLabel(joined)) {
      const amounts = nonEmpty.map((c) => parseRupiahValue(c)).filter((v) => v !== null);
      if (amounts.length > 0) totalPengeluaranDetected = amounts[amounts.length - 1];
      return;
    }

    // Deteksi baris jumlah/nominal (dari kanan ke kiri)
    const numericCols = [];
    for (let i = cells.length - 1; i >= 0; i--) {
      const val = parseRupiahValue(cells[i]);
      if (val !== null) numericCols.push({ idx: i, val });
    }

    // Baris sub-kategori (misal: "PERLENGKAPAN", "Kesekretariatan & Pengarsipan", "Konsumsi Panitia dan Peserta (50 org)")
    if (numericCols.length === 0) {
      if (nonEmpty.length === 1 && !/^\d+\.?$/.test(nonEmpty[0])) {
        const candidate = nonEmpty[0];
        if (candidate.length <= 80 && !/^(mengetahui|kepala|bendahara|dewan|nim\.?)/i.test(candidate)) {
          currentCategory = candidate;
        }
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
      textParts.push(cell);
    }

    const itemName = textParts.join(' ').trim();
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

      if (/^(ANGGARAN\s+BIAYA|LAPORAN\s+KEUANGAN)\b/i.test(text)) {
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
        if (/^(MENGETAHUI|LAMPIRAN\s+[IVX\d]+|DOKUMENTASI|BUKTI\s*-\s*BUKTI|BAB\s+[IVX]+)/i.test(text)) {
          inFinanceSection = false;
          mode = null;
          continue;
        }
        if (mode === 'pemasukan' && isTotalRowLabel(text)) {
          const val = parseRupiahValue(text);
          if (val !== null) totalPemasukanDetected = val;
        }
        if (mode === 'pengeluaran' && isTotalRowLabel(text)) {
          const val = parseRupiahValue(text);
          if (val !== null) totalPengeluaranDetected = val;
        }
      }
    } else if (block.type === 'table' && inFinanceSection) {
      // Auto-detect tabel jika paragraf judul PEMASUKAN/PENGELUARAN menempel di dalam baris pertama
      const firstRowJoined = (block.rows[0] || []).map((c) => normalizeWhitespace(c)).join(' ');
      if (/SUMBER|PENERIMAAN|PEMASUKAN/i.test(firstRowJoined) && !/PENGELUARAN|ITEM/i.test(firstRowJoined)) {
        mode = 'pemasukan';
      } else if (/ITEM|PENGELUARAN/i.test(firstRowJoined)) {
        mode = 'pengeluaran';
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

function makePanitiaEntry(role, name) {
  const cleanRole = normalizeWhitespace(role);
  const cleanName = normalizeWhitespace(name);
  return {
    role: cleanRole,
    name: cleanName,
    division: /^Sie\.?/i.test(cleanRole) ? cleanRole : 'Panitia Pelaksana',
    contact: '-',
    nim: '',
  };
}

/**
 * Parse Susunan Kepanitiaan dari array blocks terurut (DOCX maupun PDF).
 * Mendukung multi-nama bernomor ("1. A\n2. B"), dipisah newline saja ("A\nB"),
 * header NO terpotong ("N"/"O"), serta baris lanjutan hasil ekstraksi PDF.
 */
export function parsePanitiaFromBlocks(blocks) {
  const items = [];
  let inSection = false;
  let pendingSusunan = false;
  let lastRole = '';

  const isPanitiaHeaderToken = (text) => {
    const compact = normalizeWhitespace(text).replace(/\s+/g, '').toUpperCase();
    return ['NO', 'NO.', 'N', 'O', 'JABATAN', 'NAMA', 'DIVISI'].includes(compact);
  };

  const isIgnorablePanitiaLine = (text) => {
    if (!text) return true;
    if (isNoiseLine(text)) return true;
    if (/^(SIDANG|KELUARGA\s+BESAR|UNIVERSITAS\s+MERCU|FAKULTAS\s+ILMU|PERIODE|\(?SU\)?$)/i.test(text)) {
      return true;
    }
    return isPanitiaHeaderToken(text);
  };

  for (const block of blocks) {
    if (block.type === 'paragraph') {
      const text = normalizeWhitespace(block.text);
      if (isNoiseLine(text)) continue;

      if (/^SUSUNAN\s+(?:KE)?PANITIA(?:AN)?\b/i.test(text)) {
        inSection = true;
        pendingSusunan = false;
        lastRole = '';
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
          continue;
        }

        if (isIgnorablePanitiaLine(text) || /^NIM\.?/i.test(text)) continue;

        // Baris lanjutan dari sel PDF yang terpecah ke bawah
        if (lastRole && items.length > 0) {
          const numberedMatch = text.match(/^\d+[.)]\s*(.+)$/);
          if (numberedMatch) {
            const candidateName = numberedMatch[1].trim();
            if (candidateName.length >= 2) {
              items.push(makePanitiaEntry(lastRole, candidateName));
            }
            continue;
          }

          if (ROLE_CONTINUATION_RE.test(text) && text.split(/\s+/).length <= 3) {
            const updatedRole = `${lastRole} ${text}`.trim();
            lastRole = updatedRole;
            // Perbarui role pada item terakhir yang memakai role sebelumnya
            const prevRole = items[items.length - 1].role;
            for (let i = items.length - 1; i >= 0 && items[i].role === prevRole; i--) {
              items[i].role = updatedRole;
              items[i].division = /^Sie\.?/i.test(updatedRole) ? updatedRole : 'Panitia Pelaksana';
            }
            continue;
          }

          const wordCount = text.split(/\s+/).filter(Boolean).length;
          if (wordCount === 1 && /^[A-Z][a-zA-Z.'-]+$/.test(text)) {
            // Sambungan nama yang terpotong (misal: "Muhammad Daffa Aulia" + "Syahrul")
            items[items.length - 1].name = `${items[items.length - 1].name} ${text}`.trim();
            continue;
          }

          if (wordCount >= 2 && wordCount <= 5 && /^[A-Za-z.,'\s-]+$/.test(text) && !/\d{5,}/.test(text)) {
            // Nama anggota tambahan tanpa nomor urut (contoh LPJ: "Farah Wulandari")
            items.push(makePanitiaEntry(lastRole, text));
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

        if (nonEmpty.length < 2) {
          // Baris 1 sel di dalam tabel kepanitiaan -> perlakukan sebagai lanjutan nama/role
          const solo = normalizeWhitespace(nonEmpty[0]);
          if (!solo || isIgnorablePanitiaLine(solo) || !lastRole) continue;
          const numbered = solo.match(/^\d+[.)]\s*(.+)$/);
          if (numbered) {
            items.push(makePanitiaEntry(lastRole, numbered[1]));
          } else if (solo.split(/\s+/).length >= 2) {
            items.push(makePanitiaEntry(lastRole, solo));
          }
          continue;
        }

        // Tentukan indeks kolom Jabatan dan Nama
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
          items.push(makePanitiaEntry(role, name));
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
  for (const b of blocks) {
    if (b.type === 'paragraph') {
      const clean = normalizeWhitespace(b.text);
      if (clean && !isNoiseLine(clean)) lines.push(clean);
    }
  }
  const fullText = lines.join('\n');

  // 1. Judul Kegiatan
  let title = '';
  const namaKegiatanMatch = fullText.match(/Nama\s+(?:Usulan\s+)?Kegiatan\s*:\s*([^\n]+)/i);
  if (namaKegiatanMatch && !isTemplatePlaceholder(namaKegiatanMatch[1])) {
    title = stripOuterQuotes(namaKegiatanMatch[1]);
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

  // 2. Lokasi / Tempat (mendukung label Tempat/Lokasi & alamat yang terpotong ke baris berikutnya)
  let location = '';
  const lokasiLabelRe = /^(?:Tempat\s*\/\s*Lokasi|Tempat(?:\s+(?:Kegiatan|Pelaksanaan))?|Lokasi(?:\s+(?:Kegiatan|Pelaksanaan))?)\s*:\s*(.*)$/i;
  const nextSectionOrFieldRe = /^(?:Hari|Tanggal|Waktu|Pukul|Target|Sasaran|Nama|Peserta|Jumlah|Tema|Bentuk|Biaya|Anggaran|Penanggung\s*Jawab|Ketua|[A-Z]\.\s|\d+\.\s|SUSUNAN|PARAMETER|EVALUASI|PENUTUP|LAMPIRAN)/i;
  const lokasiIdx = lines.findIndex((line) => lokasiLabelRe.test(line));
  if (lokasiIdx !== -1) {
    const match = lines[lokasiIdx].match(lokasiLabelRe);
    const parts = [];
    const firstPart = (match?.[1] || '').trim();
    if (firstPart && !isTemplatePlaceholder(firstPart)) {
      parts.push(firstPart);
    }
    for (let i = lokasiIdx + 1; i < Math.min(lines.length, lokasiIdx + 3); i++) {
      const nextLine = lines[i].trim();
      if (!nextLine || isTemplatePlaceholder(nextLine)) break;
      if (nextSectionOrFieldRe.test(nextLine)) break;
      if (/^[A-Za-z\s/]{2,28}\s*:/.test(nextLine)) break;
      if (parts.length > 0 && nextLine.length > 120) break;
      parts.push(nextLine);
    }
    location = parts.join(' ').replace(/\s+/g, ' ').trim();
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
      const cleaned = line.replace(/^(?:\d+[.)]|[-•*])\s*/, '').trim();
      if (cleaned.length >= 5) {
        tujuan.push(cleaned);
      }
    }
  }

  // 6. Target Peserta (angka & teks asli)
  let targetPeserta = null;
  let targetAudience = '';
  let inTarget = false;
  const targetLines = [];
  for (const line of lines) {
    if (/^(?:[A-Z]\.\s*)?Target\s+Kegiatan\b/i.test(line)) {
      inTarget = true;
      continue;
    }
    if (inTarget) {
      if (/^(?:[A-Z]\.\s*)?(Waktu|Susunan|Pengesahan|Bentuk|Rencana|Penutup)/i.test(line)) break;
      if (!isTemplatePlaceholder(line)) targetLines.push(line);
      const orgMatch = line.match(/\b(\d{2,5})\s*(?:orang|org|peserta|mahasiswa)\b/i);
      if (orgMatch && !targetPeserta) {
        targetPeserta = Number(orgMatch[1]);
      }
    }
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
    const rangeMatch = fullText.match(
      /(?:Tanggal|Waktu\s+Pelaksanaan|Waktu)\s*:[^\n]*?(\d{1,2})\s*(?:s\/?d\.?|-)\s*(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+(\d{4})/i
    );
    if (rangeMatch) {
      const d1 = Number(rangeMatch[1]);
      const d2 = Number(rangeMatch[2]);
      const month = ID_MONTHS[rangeMatch[3].toLowerCase()];
      const year = Number(rangeMatch[4]);
      if (d2 >= d1 && d2 - d1 <= 14) {
        for (let d = d1; d <= d2; d++) {
          const ymd = toYmd(year, month, d);
          if (ymd) dateSet.add(ymd);
        }
      }
    } else {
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
  const fullText = blocks
    .map((b) =>
      b.type === 'paragraph'
        ? b.text
        : b.rows.map((r) => r.join(' | ')).join('\n')
    )
    .join('\n');

  const docType = detectDocumentType(fullText);
  const summaryTotals = parseHeaderSummaryTotals(fullText);
  const rundown = parseRundownFromBlocks(blocks);
  const rab = parseRabFromBlocks(blocks);
  const kepanitiaan = parsePanitiaFromBlocks(blocks);
  const metadata = parseMetadataFromBlocks(blocks, { rundown, rab, kepanitiaan });
  const validation = buildCrossValidation(rab, summaryTotals);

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
async function extractBlocksFromPdf(file) {
  const pdfjsLib = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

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
      bucket.items.push({ x, w: item.width || 0, str });
    }

    // Urut dari atas ke bawah (Y besar -> kecil)
    rowBuckets.sort((a, b) => b.y - a.y);

    const pageLines = [];
    for (const bucket of rowBuckets) {
      bucket.items.sort((a, b) => a.x - b.x);
      // Pisah jadi cell bila ada jarak horizontal signifikan (>= 16pt)
      const cells = [];
      let current = '';
      let lastEnd = null;
      for (const it of bucket.items) {
        if (lastEnd !== null && it.x - lastEnd >= 16) {
          if (current.trim()) cells.push(current.trim());
          current = it.str;
        } else {
          current += (current && !current.endsWith(' ') && !it.str.startsWith(' ') ? ' ' : '') + it.str;
        }
        lastEnd = it.x + it.w;
      }
      if (current.trim()) cells.push(current.trim());

      const joinedLine = normalizeWhitespace(cells.join(' '));
      if (!joinedLine || isNoiseLine(joinedLine)) continue;
      totalMeaningfulChars += joinedLine.length;
      pageLines.push(cells);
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
