import writeXlsxFile from 'write-excel-file/browser';

// Desain Styling Baku DPM FASILKOM UMB
const BORDER = { borderColor: '#CBD5E1', borderStyle: 'thin' };
const HEADER_NAVY = { fontWeight: 'bold', color: '#FFFFFF', backgroundColor: '#0F172A', align: 'center', alignVertical: 'center', ...BORDER };
const HEADER_SLATE = { fontWeight: 'bold', color: '#0F172A', backgroundColor: '#F1F5F9', align: 'center', alignVertical: 'center', ...BORDER };
const CELL_TEXT = { type: String, alignVertical: 'center', ...BORDER };
const CELL_CENTER = { type: String, align: 'center', alignVertical: 'center', ...BORDER };
const CELL_CURRENCY = { type: Number, format: 'Rp #,##0', align: 'right', alignVertical: 'center', ...BORDER };
const CELL_PERCENT = { type: Number, format: '0%', align: 'center', alignVertical: 'center', ...BORDER };

const hNavy = (value, extra) => ({ value, ...HEADER_NAVY, ...extra });
const hSlate = (value, extra) => ({ value, ...HEADER_SLATE, ...extra });
const txt = (value, extra) => ({ value, ...CELL_TEXT, ...extra });
const ctr = (value, extra) => ({ value, ...CELL_CENTER, ...extra });
const num = (value, extra) => ({ value, type: Number, ...CELL_CENTER, ...extra });
const cur = (value, extra) => ({ value, ...CELL_CURRENCY, ...extra });
const pct = (value, extra) => ({ value, ...CELL_PERCENT, ...extra });
const totalCell = (value, span, extra) => ({ value, fontWeight: 'bold', align: 'center', backgroundColor: '#F1F5F9', span, ...BORDER, ...extra });
const blanks = (n) => Array(n).fill(null);
const cols = (widths) => widths.map((width) => ({ width }));

const todayIndo = () => new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const isoDate = () => new Date().toISOString().split('T')[0];
const csvQuote = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

const findOrmawaLabel = (ormawas, id, short = false) => {
  const found = ormawas.find((o) => o.id === id);
  return (short ? found?.shortName : found?.name) || id?.toUpperCase();
};

const getOrmawaEval = (ratio) =>
  ratio >= 0.8
    ? { label: 'Terserap Optimal', color: '#047857' }
    : ratio > 0
      ? { label: 'Berjalan Normal', color: '#B45309' }
      : { label: 'Belum Serapan', color: '#64748B' };

const LPJ_STATUS_LABELS = {
  proposal_approved: 'Proposal ACC',
  proposal_revisi: 'Perlu Revisi',
};

const getProkerLpjStatus = (p) =>
  p.status === 'completed' ? `Lulus (${p.lpj?.auditScore || 90}/100)` : LPJ_STATUS_LABELS[p.status] || 'Menunggu Review';

/**
 * Ekspor data keuangan & program kerja ke file Excel resmi (.xlsx)
 * dengan kop surat, multi-sheet, format Rupiah, dan lembar pengesahan.
 */
export async function exportFinancialWorkbook({
  totalPaguFakultas = 0,
  totalRabTerencana = 0,
  totalRealisasiAktual = 0,
  sisaSaldoFakultas = 0,
  persentaseSerapanFakultas = 0,
  ormawas = [],
  prokers = [],
  transactions = [],
  selectedFilter = 'all',
  currentUserName = 'Muhammad Daffa Aulia Syahrul',
}) {
  const today = todayIndo();
  const filterText = selectedFilter === 'all' ? 'Seluruh Lembaga Ormawa Fasilkom' : selectedFilter.toUpperCase();

  // SHEET 1: ALOKASI & REKAPITULASI ANGGARAN
  const sheet1 = [
    [{ value: 'DEWAN PERWAKILAN MAHASISWA FAKULTAS ILMU KOMPUTER (DPM FASILKOM)', fontWeight: 'bold', fontSize: 13, color: '#0F172A', span: 8 }],
    [{ value: 'UNIVERSITAS MERCU BUANA - LAPORAN REKAPITULASI PENGAWASAN ANGGARAN & LPJ ORMAWA', fontWeight: 'bold', fontSize: 11, color: '#475569', span: 8 }],
    [{ value: `Tanggal Dokumen: ${today}  |  Tahun Akademik: 2026/2027  |  Entitas: ${filterText}`, fontSize: 9, color: '#64748B', span: 8 }],
    [],
    [{ value: 'I. RINGKASAN EKSEKUTIF KEUANGAN FAKULTAS', fontWeight: 'bold', fontSize: 11, color: '#0F172A', span: 4 }],
    [hSlate('Indikator Keuangan', { align: 'left', span: 2 }), null, hSlate('Jumlah / Nominal (Rp)', { align: 'right' }), hSlate('Keterangan Evaluasi DPM', { align: 'left' })],
    [txt('Total Pagu Alokasi Anggaran Fakultas', { fontWeight: 'bold', span: 2 }), null, cur(totalPaguFakultas, { fontWeight: 'bold' }), txt('Batas pagu alokasi dana resmi dari Dekanat untuk 4 ormawa')],
    [txt('Total Usulan Anggaran (RAB Proker)', { span: 2 }), null, cur(totalRabTerencana), txt('Akumulasi RAB usulan dari seluruh proposal proker')],
    [txt('Total Realisasi Kas Terserap (Cair)', { fontWeight: 'bold', span: 2 }), null, cur(totalRealisasiAktual, { fontWeight: 'bold', color: '#B45309' }), txt(`Tingkat serapan kas fakultas berjalan sebesar ${persentaseSerapanFakultas}%`)],
    [txt('Sisa Saldo Kas Fakultas', { fontWeight: 'bold', span: 2 }), null, cur(sisaSaldoFakultas, { fontWeight: 'bold', color: '#047857' }), txt('Saldo kas tersedia aman untuk alokasi proker berikutnya')],
    [],
    [{ value: 'II. REKAPITULASI ALOKASI & SERAPAN ANGGARAN PER LEMBAGA ORMAWA', fontWeight: 'bold', fontSize: 11, color: '#0F172A', span: 8 }],
    [hNavy('No'), hNavy('Nama Lembaga Ormawa', { align: 'left' }), hNavy('Tingkat Organisasi'), hNavy('Pagu Anggaran (Rp)'), hNavy('Realisasi Kas (Rp)'), hNavy('Sisa Saldo (Rp)'), hNavy('Serapan (%)'), hNavy('Status Evaluasi')],
    ...ormawas.map((o, idx) => {
      const pagu = o.paguAnggaran || 0;
      const serapan = o.serapanAnggaran || 0;
      const ratio = pagu > 0 ? serapan / pagu : 0;
      const evalInfo = getOrmawaEval(ratio);
      return [
        num(idx + 1),
        txt(o.name, { fontWeight: 'bold' }),
        ctr(o.type || 'Ormawa'),
        cur(pagu),
        cur(serapan, { fontWeight: 'bold', color: '#B45309' }),
        cur(Math.max(0, pagu - serapan), { fontWeight: 'bold', color: '#047857' }),
        pct(ratio, { fontWeight: 'bold' }),
        ctr(evalInfo.label, { color: evalInfo.color }),
      ];
    }),
    [
      totalCell('TOTAL KESELURUHAN FAKULTAS', 3), ...blanks(2),
      cur(totalPaguFakultas, { fontWeight: 'bold', backgroundColor: '#F1F5F9' }),
      cur(totalRealisasiAktual, { fontWeight: 'bold', backgroundColor: '#F1F5F9', color: '#B45309' }),
      cur(sisaSaldoFakultas, { fontWeight: 'bold', backgroundColor: '#F1F5F9', color: '#047857' }),
      pct(totalPaguFakultas > 0 ? totalRealisasiAktual / totalPaguFakultas : 0, { fontWeight: 'bold', backgroundColor: '#F1F5F9' }),
      { value: 'Laporan Sah DPM', fontWeight: 'bold', align: 'center', backgroundColor: '#F1F5F9', color: '#047857', ...BORDER },
    ],
    [], [],
    [{ value: 'Perwakilan Lembaga Eksekutif,', align: 'center', span: 2 }, null, { value: 'Komisi Pengawas Anggaran,', align: 'center', span: 3 }, ...blanks(2), { value: 'Mengetahui & Mengesahkan,', align: 'center', span: 3 }],
    [{ value: 'BEM / HIMPUNAN', fontWeight: 'bold', align: 'center', span: 2 }, null, { value: 'DPM FASILKOM UMB', fontWeight: 'bold', align: 'center', span: 3 }, ...blanks(2), { value: 'KETUA DPM FASILKOM UMB', fontWeight: 'bold', align: 'center', span: 3 }],
    [], [], [],
    [{ value: 'Rafi Pratama', fontWeight: 'bold', align: 'center', span: 2 }, null, { value: 'Komisi Pengawas Anggaran', fontWeight: 'bold', align: 'center', span: 3 }, ...blanks(2), { value: currentUserName || 'Muhammad Daffa Aulia Syahrul', fontWeight: 'bold', align: 'center', span: 3 }],
    [{ value: 'Ketua BEM FASILKOM UMB', fontSize: 9, color: '#64748B', align: 'center', span: 2 }, null, { value: 'DPM FASILKOM UMB', fontSize: 9, color: '#64748B', align: 'center', span: 3 }, ...blanks(2), { value: 'Ketua DPM FASILKOM UMB', fontSize: 9, color: '#64748B', align: 'center', span: 3 }],
  ];

  // SHEET 2: MATRIKS PROGRAM KERJA & REALISASI ANGGARAN
  const sheet2 = [
    [{ value: 'MATRIKS PROGRAM KERJA & REALISASI ANGGARAN MAHASISWA', fontWeight: 'bold', fontSize: 13, color: '#0F172A', span: 12 }],
    [{ value: `Dewan Perwakilan Mahasiswa Fasilkom UMB  |  Tanggal Cetak: ${today}`, fontSize: 9, color: '#64748B', span: 12 }],
    [],
    [hNavy('No'), hNavy('Nama Program Kerja', { align: 'left' }), hNavy('Ormawa'), hNavy('Divisi'), hNavy('Jadwal Acara'), hNavy('PJ / Ketua Pelaksana'), hNavy('Target Peserta'), hNavy('Realisasi Peserta'), hNavy('RAB Usulan (Rp)'), hNavy('Kas Dicairkan (Rp)'), hNavy('Selisih / Sisa (Rp)'), hNavy('Status LPJ / Audit')],
    ...(prokers.length === 0
      ? [[{ value: 'Belum ada program kerja yang terdaftar di sistem', align: 'center', color: '#64748B', span: 12, ...BORDER }]]
      : [
          ...prokers.map((p, idx) => {
            const rab = p.rab || 0;
            const realisasi = p.realisasiDana || 0;
            return [
              num(idx + 1),
              txt(p.title, { fontWeight: 'bold' }),
              ctr(findOrmawaLabel(ormawas, p.ormawaId, true), { fontWeight: 'bold' }),
              ctr(p.divisi || 'Umum'),
              ctr(p.startDate || '-'),
              txt(p.pic || '-'),
              num(p.targetPeserta || 0),
              num(p.realisasiPeserta || 0),
              cur(rab),
              cur(realisasi, { fontWeight: 'bold', color: '#B45309' }),
              cur(Math.max(0, rab - realisasi), { fontWeight: 'bold', color: '#047857' }),
              ctr(getProkerLpjStatus(p)),
            ];
          }),
          [
            totalCell('TOTAL PROGRAM KERJA', 8), ...blanks(7),
            cur(totalRabTerencana, { fontWeight: 'bold', backgroundColor: '#F1F5F9' }),
            cur(totalRealisasiAktual, { fontWeight: 'bold', backgroundColor: '#F1F5F9', color: '#B45309' }),
            cur(Math.max(0, totalRabTerencana - totalRealisasiAktual), { fontWeight: 'bold', backgroundColor: '#F1F5F9', color: '#047857' }),
            { value: 'Akumulasi Sah', align: 'center', fontWeight: 'bold', backgroundColor: '#F1F5F9', ...BORDER },
          ],
        ]),
  ];

  // SHEET 3: BUKU KAS & RIWAYAT TRANSAKSI PENCAIRAN
  const totalKasTransaksi = transactions.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const sheet3 = [
    [{ value: 'BUKU KAS & CATATAN TRANSAKSI PENCAIRAN DANA MAHASISWA', fontWeight: 'bold', fontSize: 13, color: '#0F172A', span: 7 }],
    [{ value: `Dewan Perwakilan Mahasiswa Fasilkom UMB  |  Tanggal Cetak: ${today}`, fontSize: 9, color: '#64748B', span: 7 }],
    [],
    [hNavy('No'), hNavy('Tanggal Pencairan'), hNavy('Ormawa'), hNavy('Kategori Transaksi'), hNavy('Nominal Pencairan (Rp)'), hNavy('Keterangan / Keperluan Dana', { align: 'left' }), hNavy('Status Bukti Lampiran')],
    ...(transactions.length === 0
      ? [[{ value: 'Belum ada transaksi pencairan dana kas yang tercatat', align: 'center', color: '#64748B', span: 7, ...BORDER }]]
      : [
          ...transactions.map((t, idx) => [
            num(idx + 1),
            ctr(t.date || '-'),
            ctr(findOrmawaLabel(ormawas, t.ormawaId, true), { fontWeight: 'bold' }),
            ctr(t.type || 'Pencairan'),
            cur(Number(t.amount) || 0, { fontWeight: 'bold', color: '#0F172A' }),
            txt(t.note || '-'),
            ctr(t.receiptUrl ? 'Ada Bukti Nota Sah' : 'Tanpa Nota', { color: t.receiptUrl ? '#047857' : '#64748B' }),
          ]),
          [
            totalCell('TOTAL KAS CAIR TERCATAT', 4), ...blanks(3),
            cur(totalKasTransaksi, { fontWeight: 'bold', backgroundColor: '#F1F5F9', color: '#B45309' }),
            totalCell('Total Buku Kas Pengawasan', 2),
          ],
        ]),
  ];

  const fileName = `Rekap_Anggaran_DPM_Fasilkom_${isoDate()}.xlsx`;
  await writeXlsxFile([
    { name: 'Ringkasan & Alokasi', data: sheet1, columns: cols([6, 34, 22, 22, 22, 22, 14, 20]) },
    { name: 'Matriks Program Kerja', data: sheet2, columns: cols([6, 34, 12, 18, 15, 22, 14, 14, 20, 20, 20, 18]) },
    { name: 'Buku Kas & Transaksi', data: sheet3, columns: cols([6, 16, 14, 22, 22, 38, 20]) },
  ]).toFile(fileName);

  return fileName;
}

/** Ekspor data ke format CSV yang dirapihkan dengan UTF-8 BOM. */
export function exportFormattedCSV({
  totalPaguFakultas = 0,
  totalRabTerencana = 0,
  totalRealisasiAktual = 0,
  sisaSaldoFakultas = 0,
  persentaseSerapanFakultas = 0,
  ormawas = [],
  prokers = [],
  transactions = [],
  selectedFilter = 'all',
}) {
  const lines = [
    '========================================================================================',
    'DEWAN PERWAKILAN MAHASISWA FAKULTAS ILMU KOMPUTER (DPM FASILKOM) UNIVERSITAS MERCU BUANA',
    'LAPORAN REKAPITULASI PENGAWASAN ANGGARAN & LPJ SEMESTER',
    `Tanggal Ekspor : ${todayIndo()}`,
    'Tahun Akademik : 2026/2027',
    `Cakupan Data   : ${selectedFilter === 'all' ? 'Seluruh Ormawa Fasilkom' : selectedFilter.toUpperCase()}`,
    '========================================================================================',
    '',
    '=== I. RINGKASAN EKSEKUTIF KEUANGAN FAKULTAS ===',
    'Parameter Keuangan;Nominal (Rp);Keterangan / Catatan',
    `Total Pagu Anggaran Fakultas;${totalPaguFakultas};Batas alokasi dana resmi 4 lembaga ormawa`,
    `Total Usulan RAB Proker;${totalRabTerencana};Akumulasi estimasi kebutuhan anggaran dari proposal`,
    `Total Realisasi Kas Cair;${totalRealisasiAktual};Dana kas yang telah dicairkan (${persentaseSerapanFakultas}%)`,
    `Sisa Saldo Kas Fakultas;${sisaSaldoFakultas};Dana kas yang masih tersedia`,
    `Rasio Serapan Kas;${persentaseSerapanFakultas}%;Tingkat efektivitas serapan anggaran`,
    '',
    '=== II. REKAPITULASI ALOKASI & SERAPAN ANGGARAN PER ORMAWA ===',
    'No;Nama Lembaga Ormawa;Tingkat Organisasi;Pagu Anggaran (Rp);Realisasi Kas (Rp);Sisa Saldo (Rp);Persentase Serapan (%);Status Kepatuhan',
    ...ormawas.map((o, idx) => {
      const pagu = o.paguAnggaran || 0;
      const serapan = o.serapanAnggaran || 0;
      const ratio = pagu > 0 ? serapan / pagu : 0;
      return `${idx + 1};${csvQuote(o.name)};${csvQuote(o.type)};${pagu};${serapan};${Math.max(0, pagu - serapan)};${Math.round(ratio * 100)}%;${csvQuote(getOrmawaEval(ratio).label)}`;
    }),
    `Total;Total Seluruh Ormawa Terpilih;-;${totalPaguFakultas};${totalRealisasiAktual};${sisaSaldoFakultas};${persentaseSerapanFakultas}%;Laporan Sah`,
    '',
    '=== III. MATRIKS PROGRAM KERJA & REALISASI ANGGARAN ===',
    'No;Nama Program Kerja;Lembaga Penyelenggara;Divisi;Tanggal Mulai;Tanggal Selesai;Ketua Pelaksana / PJ;Target Peserta;Realisasi Peserta;RAB Diajukan (Rp);Kas Dicairkan (Rp);Efisiensi / Sisa (Rp);Status Proker;Status Audit LPJ',
    ...(prokers.length === 0
      ? ['-;Belum ada program kerja terdaftar;-;-;-;-;-;-;-;0;0;0;-;-']
      : prokers.map((p, idx) => {
          const rab = p.rab || 0;
          const realisasi = p.realisasiDana || 0;
          const auditInfo = p.lpj?.auditScore ? `Lulus Audit (${p.lpj.auditScore}/100)` : p.lpj?.fileName ? 'LPJ Terlampir' : 'Belum LPJ';
          return `${idx + 1};${csvQuote(p.title)};${csvQuote(findOrmawaLabel(ormawas, p.ormawaId))};${csvQuote(p.divisi || '-')};${p.startDate};${p.endDate || p.startDate};${csvQuote(p.pic || '-')};${p.targetPeserta || 0};${p.realisasiPeserta || 0};${rab};${realisasi};${Math.max(0, rab - realisasi)};${csvQuote(p.status)};${csvQuote(auditInfo)}`;
        })),
    '',
    '=== IV. BUKU KAS & RIWAYAT TRANSAKSI PENCAIRAN ===',
    'No;Tanggal Pencairan;Lembaga Ormawa;Kategori Transaksi;Nominal Dicairkan (Rp);Keterangan Pengeluaran;Lampiran Bukti',
    ...(transactions.length === 0
      ? ['-;Belum ada transaksi pencairan dana kas;-;-;0;-;-']
      : transactions.map((t, idx) =>
          `${idx + 1};${t.date};${csvQuote(findOrmawaLabel(ormawas, t.ormawaId))};${csvQuote(t.type)};${t.amount || 0};${csvQuote(t.note || '-')};${csvQuote(t.receiptUrl ? 'Ada Bukti Nota' : 'Tanpa Lampiran')}`
        )),
  ];

  const url = URL.createObjectURL(new Blob([`\uFEFF${lines.join('\r\n')}\r\n`], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `Rekap_Anggaran_DPM_Fasilkom_${isoDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
