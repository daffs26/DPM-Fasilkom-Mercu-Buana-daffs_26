/**
 * Helper untuk men-generate gambar kartu tanda terima pendaftaran (PNG)
 * menggunakan HTML5 Canvas beresolusi tinggi (Retina 2x).
 */

const SCALE = 2;
const FONT_SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const FONT_MONO = '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';
const s = (v) => v * SCALE;

function roundRect(ctx, x, y, w, h, r, { fill, stroke, lineWidth = 1, topOnly = false } = {}) {
  const br = topOnly ? 0 : r;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - br);
  if (topOnly) {
    ctx.lineTo(x, y + h);
  } else {
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  }
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawText(ctx, text, x, y, { size, color, bold = false, font = FONT_SANS, align = 'left' }) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${s(size)}px ${font}`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

export function downloadReceiptAsPng(receipt) {
  if (!receipt) return;

  const width = s(640);
  const height = s(800);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background & Kartu Utama
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  const cardX = s(30);
  const cardY = s(30);
  const cardW = width - s(60);
  const cardH = height - s(60);
  const headerH = s(95);
  const boxX = cardX + s(24);
  const boxW = cardW - s(48);

  roundRect(ctx, cardX, cardY, cardW, cardH, s(24), { fill: '#ffffff', stroke: '#e2e8f0', lineWidth: s(2) });
  roundRect(ctx, cardX, cardY, cardW, headerH, s(24), { fill: '#0f172a', topOnly: true });

  drawText(ctx, 'AUDITMAWA FASILKOM UMB', cardX + s(28), cardY + s(40), { size: 19, color: '#ffffff', bold: true });
  drawText(ctx, 'TANDA TERIMA RESMI PENDAFTARAN & KUNCI PEMULIHAN AKUN', cardX + s(28), cardY + s(64), { size: 11, color: '#94a3b8' });

  // Badge Status
  const isApproved = receipt.status === 'approved';
  const badgeW = s(isApproved ? 110 : 145);
  const badgeX = cardX + cardW - badgeW - s(24);
  const badgeY = cardY + s(34);
  roundRect(ctx, badgeX, badgeY, badgeW, s(28), s(8), {
    fill: isApproved ? '#065f46' : '#854d0e',
    stroke: isApproved ? '#34d399' : '#fde047',
    lineWidth: s(1.5),
  });
  drawText(ctx, isApproved ? 'AKUN AKTIF' : 'MENUNGGU ACC DPM', badgeX + badgeW / 2, badgeY + s(18), {
    size: 10, color: '#ffffff', bold: true, align: 'center',
  });

  // Kotak Deskripsi Tiket
  let y = cardY + headerH + s(30);
  roundRect(ctx, boxX, y, boxW, s(68), s(12), { fill: '#fef2f2', stroke: '#fecaca', lineWidth: s(1.5) });
  drawText(ctx, '📌 Tentang Nomor Tiket Ini:', boxX + s(16), y + s(24), { size: 12, color: '#991b1b', bold: true });
  drawText(ctx, 'Nomor Tiket ini merupakan bukti registrasi sah kepengurusan ormawa di FASILKOM UMB,', boxX + s(16), y + s(42), { size: 10.5, color: '#7f1d1d' });
  drawText(ctx, 'sekaligus berfungsi sebagai KUNCI PEMULIHAN RAHASIA jika Anda lupa kata sandi akun.', boxX + s(16), y + s(56), { size: 10.5, color: '#7f1d1d' });

  // Kotak Kode Tiket
  y += s(68 + 18);
  roundRect(ctx, boxX, y, boxW, s(82), s(14), { fill: '#f8fafc', stroke: '#cbd5e1', lineWidth: s(2) });
  drawText(ctx, 'KODE TIKET & KUNCI PEMULIHAN AKUN', boxX + s(20), y + s(26), { size: 10, color: '#64748b', bold: true });
  drawText(ctx, receipt.ticketNumber || 'REG-ORMAWA-0000', boxX + s(20), y + s(58), {
    size: 24, color: '#dc2626', bold: true, font: FONT_MONO,
  });

  // Rincian Data Pengurus
  y += s(82 + 26);
  drawText(ctx, 'Rincian Data Pendaftaran Pengurus', boxX, y, { size: 13, color: '#0f172a', bold: true });
  y += s(14);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = s(1);
  ctx.beginPath();
  ctx.moveTo(boxX, y);
  ctx.lineTo(boxX + boxW, y);
  ctx.stroke();
  y += s(20);

  const rows = [
    ['Nama Lengkap', receipt.name || '-'],
    ['NIM Mahasiswa', receipt.nim || '-'],
    ['Lembaga Ormawa', receipt.ormawaName || (receipt.ormawaId ? receipt.ormawaId.toUpperCase() : '-')],
    ['Jabatan Kepengurusan', receipt.roleName || receipt.role || '-'],
    ['Username Akun', `@${receipt.username || '-'}`],
    ['Waktu Pengajuan', `${receipt.createdAt || new Date().toLocaleString('id-ID')} WIB`],
  ];
  for (const [label, value] of rows) {
    drawText(ctx, label, boxX, y, { size: 11.5, color: '#64748b' });
    drawText(ctx, value, boxX + boxW, y, { size: 12, color: '#0f172a', bold: true, align: 'right' });
    y += s(28);
  }

  // Footer Keamanan
  y += s(10);
  roundRect(ctx, boxX, y, boxW, s(50), s(10), { fill: '#f1f5f9', stroke: '#e2e8f0', lineWidth: s(1) });
  drawText(ctx, '🔒 Dokumen ini sah dan diterbitkan secara digital oleh Dewan Perwakilan Mahasiswa (DPM)', boxX + s(14), y + s(20), { size: 9.5, color: '#475569' });
  drawText(ctx, 'Fakultas Ilmu Komputer, Universitas Mercu Buana. Simpan gambar ini di galeri perangkat Anda.', boxX + s(14), y + s(36), { size: 9.5, color: '#475569' });

  // Download PNG
  const cleanNim = (receipt.nim || 'pengurus').replace(/[^a-zA-Z0-9]/g, '');
  const link = document.createElement('a');
  link.download = `Tanda-Terima-AUDITMAWA-${cleanNim}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
