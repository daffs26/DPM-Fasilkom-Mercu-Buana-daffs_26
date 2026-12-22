/**
 * Data Struktur Organisasi DPM FASILKOM Universitas Mercu Buana
 * Periode 2026/2027
 * 
 * Formasi Struktural Resmi DPM FASILKOM:
 * 1. Badan Pengurus Harian (BPH):
 *    - Ketua Umum: Muhammad Avrizal (41524010132)
 *    - Wakil Ketua Umum: Muhammad Daffa Aulia Syahrul (41824010013)
 *    - Sekretaris 1: Yoga Gusti Rachmadi (41524010010)
 *    - Sekretaris 2: Muhammad Nauval Aqillah Khatami (41524010129)
 *    - Bendahara 1: Zahra Andini (41824010008)
 *    - Bendahara 2: Nia Putri Rahmadani (41524010124)
 * 2. Komisi Keuangan:
 *    - Kepala Komisi: Dahlia (41524010101)
 *    - Anggota: Aprilia Rachel de Chantal (41524010183)
 * 3. Komisi Advokasi:
 *    - Formasi Terbuka (Kepala Komisi & Anggota belum terisi)
 * 4. Komisi Pengawasan:
 *    - Kepala Komisi: Fadjar Kurniawan (41824010044)
 *    - Anggota: Gilang Candra Irawan (41524010004)
 *    - Anggota: Muhammad Jabbaar Muliawan (41524010003)
 * 5. Komisi Komunikasi dan Informasi (Kominfo):
 *    - Kepala Komisi: Rafi Ar-Rasyid (41524010166)
 *    - Anggota: Dava Ibnu Parsya (41824010042)
 *    - Anggota: Daffa Maulana Rasyid (41824010028)
 *    - Anggota: Anggi Beauty RahmaPutri (41524010061)
 */

export const structuralCategories = [
  { key: 'all', label: 'Semua Anggota' },
  { key: 'exec', label: 'Pimpinan Utama' },
  { key: 'admin', label: 'Kesekretariatan & Kebendaharaan' },
  { key: 'keuangan', label: 'Komisi Keuangan' },
  { key: 'advokasi', label: 'Komisi Advokasi' },
  { key: 'pengawasan', label: 'Komisi Pengawasan' },
  { key: 'kominfo', label: 'Komisi Kominfo' },
];

export const structuralMembers = [
  // ── LEVEL 1: KETUA UMUM ─────────────────────────────────────────────
  {
    id: 'ketum',
    name: 'Muhammad Avrizal',
    nim: '41524010132',
    prodi: 'Teknik Informatika',
    role: 'Ketua Umum DPM FASILKOM',
    tier: 'pimpinan',
    category: 'exec',
    unit: 'Pimpinan Utama',
    badgeText: 'Ketua Umum',
    badgeColor: 'bg-red-600 text-white border-red-400/40',
    watermark: 'LEADERSHIP',
    cardGradient: 'from-red-950 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Ketua Umum memegang mandat tertinggi memimpin DPM FASILKOM secara menyeluruh, menetapkan arah kebijakan parlemen, dan memegang tanggung jawab tertinggi lembaga.',
    tupoksi: [
      'Memegang mandat kepemimpinan tertinggi dan tanggung jawab umum DPM FASILKOM UMB.',
      'Mengoordinasikan perumusan kebijakan legislasi, pengawasan, dan penganggaran ormawa.',
      'Mewakili DPM FASILKOM dalam forum resmi pimpinan Dekanat, Rektorat, maupun Kongres Mahasiswa.',
      'Mengesahkan Surat Keputusan (SK) hasil audit LPJ, Surat Peringatan (SP), dan alokasi Pagu Anggaran.',
      'Memastikan seluruh komisi dan organ kesekretariatan/kebendaharaan bekerja secara sinergis dan terukur.'
    ],
    fokusInti: 'Memimpin lembaga legislatif mahasiswa dengan integritas, transparansi, dan akuntabilitas penuh demi kemajuan Fasilkom UMB.',
    motto: 'Transparansi berintegritas untuk kemajuan sinergis seluruh lembaga mahasiswa Fasilkom.'
  },

  // ── LEVEL 2: WAKIL KETUA UMUM ───────────────────────────────────────
  {
    id: 'waketum',
    name: 'Muhammad Daffa Aulia Syahrul',
    nim: '41824010013',
    prodi: 'Sistem Informasi',
    role: 'Wakil Ketua Umum DPM FASILKOM',
    tier: 'pimpinan',
    category: 'exec',
    unit: 'Pimpinan Utama',
    badgeText: 'Wakil Ketua Umum',
    badgeColor: 'bg-red-600 text-white border-red-400/40',
    watermark: 'EXECUTIVE',
    cardGradient: 'from-red-950 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Wakil Ketua Umum mendampingi Ketua Umum dalam koordinasi lintas komisi, pengawalan program kerja, dan menjamin kelancaran fungsi eksekutif internal.',
    tupoksi: [
      'Membantu Ketua Umum dalam mengoordinasikan pelaksanaan operasional seluruh komisi, sekretariat, dan bendahara.',
      'Bertindak sebagai pelaksana tugas Ketua Umum bilamana berhalangan hadir dalam sidang pleno atau audiensi.',
      'Memantau sinkronisasi timeline kegiatan ormawa dengan kalender akademik fakultas.',
      'Mengawasi efektivitas alur kerja internal dan penyelesaian kendala teknis lintas komisi.'
    ],
    fokusInti: 'Menjaga soliditas operasional internal dan memastikan fungsi pengawasan serta pelayanan DPM berjalan tanpa hambatan.',
    motto: 'Aksi nyata dalam mengawal tata kelola organisasi yang adaptif dan akuntabel.'
  },

  // ── LEVEL 3: SEKRETARIS 1 ────────────────────────────────────────────
  {
    id: 'sekretaris',
    name: 'Yoga Gusti Rachmadi',
    nim: '41524010010',
    prodi: 'Teknik Informatika',
    role: 'Sekretaris 1 DPM FASILKOM',
    tier: 'pelaksana',
    category: 'admin',
    unit: 'Kesekretariatan',
    isLead: true,
    badgeText: 'Sekretaris 1',
    badgeColor: 'bg-red-600 text-white border-red-400/40',
    watermark: 'SECRETARY',
    cardGradient: 'from-red-950 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Sekretaris 1 memimpin tata kelola administrasi umum, legalitas persuratan resmi, dan repositori kearsipan DPM FASILKOM.',
    tupoksi: [
      'Membuat surat resmi dan undangan kelembagaan dewan perwakilan.',
      'Mengkoordinasikan penyusunan notulen resmi sidang pleno, hearing, dan rapat koordinasi.',
      'Mengelola arsip dokumen organisasi secara tertib, digital, dan terstruktur.',
      'Menyusun jadwal rapat kelembagaan dan kalender agenda kegiatan dewan.',
      'Membantu menyusun laporan administrasi kelembagaan DPM FASILKOM.'
    ],
    fokusInti: 'Menjamin ketertiban arsip, legalitas korespondensi, dan kelancaran sirkulasi administrasi organisasi DPM.',
    motto: 'Ketertiban arsip adalah fondasi utama keterbukaan informasi dan akuntabilitas publik.'
  },

  // ── LEVEL 3: BENDAHARA 1 ─────────────────────────────────────────────
  {
    id: 'bendahara',
    name: 'Zahra Andini',
    nim: '41824010008',
    prodi: 'Sistem Informasi',
    role: 'Bendahara 1 DPM FASILKOM',
    tier: 'pelaksana',
    category: 'admin',
    unit: 'Kebendaharaan',
    isLead: true,
    badgeText: 'Bendahara 1',
    badgeColor: 'bg-red-600 text-white border-red-400/40',
    watermark: 'TREASURY',
    cardGradient: 'from-red-950 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Bendahara 1 bertanggung jawab mengelola keuangan kas internal organisasi secara tertib, transparan, dan dapat dipertanggungjawabkan.',
    tupoksi: [
      'Mengelola pemasukan dan pengeluaran kas operasional internal organisasi.',
      'Menyusun dan mengamati rencana anggaran keuangan DPM.',
      'Membuat laporan keuangan berkala untuk dipertanggungjawabkan dalam pleno.',
      'Mengawasi penggunaan dana program kerja internal dewan perwakilan.',
      'Menyimpan bukti transaksi, faktur, nota belanja, dan dokumen keuangan resmi.'
    ],
    fokusInti: 'Memastikan pengelolaan kas dan aset finansial internal DPM berjalan secara transparan, akurat, dan tertib audit.',
    motto: 'Disiplin finansial melahirkan kepercayaan publik yang berkesinambungan.'
  },

  // ── LEVEL 3: BENDAHARA 2 ─────────────────────────────────────────────
  {
    id: 'bendahara-2',
    name: 'Nia Putri Rahmadani',
    nim: '41524010124',
    prodi: 'Teknik Informatika',
    role: 'Bendahara 2 DPM FASILKOM',
    tier: 'pelaksana',
    category: 'admin',
    unit: 'Kebendaharaan',
    isLead: false,
    badgeText: 'Bendahara 2',
    badgeColor: 'bg-red-50 text-red-700 border-red-200/80',
    watermark: 'TREASURY',
    cardGradient: 'from-red-950/80 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Bendahara 2 mendampingi Bendahara 1 dalam pencatatan transaksi kas internal, pengarsipan nota, dan pelaporan keuangan berkala.',
    tupoksi: [
      'Membantu pencatatan pemasukan dan pengeluaran kas operasional internal DPM.',
      'Mengarsipkan bukti pembayaran, kuitansi, dan nota transaksi secara digital.',
      'Mendukung penyusunan laporan keuangan berkala untuk rapat pleno.'
    ],
    fokusInti: 'Menjaga kerapian pembukuan dan kelengkapan bukti transaksi kas internal DPM FASILKOM.',
    motto: 'Ketelitian pencatatan adalah kunci akuntabilitas keuangan organisasi.'
  },

  // ── LEVEL 3: SEKRETARIS 2 ────────────────────────────────────────────
  {
    id: 'sekretaris-2',
    name: 'Muhammad Nauval Aqillah Khatami',
    nim: '41524010129',
    prodi: 'Teknik Informatika',
    role: 'Sekretaris 2 DPM FASILKOM',
    tier: 'pelaksana',
    category: 'admin',
    unit: 'Kesekretariatan',
    isLead: false,
    badgeText: 'Sekretaris 2',
    badgeColor: 'bg-red-50 text-red-700 border-red-200/80',
    watermark: 'SECRETARY',
    cardGradient: 'from-red-950/80 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Sekretaris 2 bertugas mendukung administrasi operasional, pencatatan risalah rapat pleno, dan sirkulasi surat masuk/keluar.',
    tupoksi: [
      'Membantu penyusunan surat operasional dan notulensi risalah rapat internal dewan.',
      'Mengelola pencatatan administrasi surat masuk dan keluar secara digital.',
      'Mendokumentasikan absensi persidangan dan memfasilitasi kebutuhan administrasi sidang.',
      'Mendukung pendokumentasian berkas persuratan dan pengarsipan evaluasi proker.'
    ],
    fokusInti: 'Mendukung kelancaran operasional kesekretariatan harian dan ketertiban tata kelola dokumen parlemen.',
    motto: 'Administrasi yang tertib adalah pilar utama keteraturan organisasi mahasiswa.'
  },

  // ── LEVEL 4: KOMISI PENGAWASAN ───────────────────────────────────────
  {
    id: 'was-lead',
    name: 'Fadjar Kurniawan',
    nim: '41824010044',
    prodi: 'Sistem Informasi',
    role: 'Kepala Komisi Pengawasan',
    tier: 'pelaksana',
    category: 'pengawasan',
    unit: 'Komisi Pengawasan',
    isLead: true,
    badgeText: 'Kepala Komisi Pengawasan',
    badgeColor: 'bg-red-600 text-white border-red-400/40',
    watermark: 'AUDIT',
    cardGradient: 'from-red-950 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Komisi Pengawasan bertugas melakukan pemantauan dan evaluasi terhadap pelaksanaan program kerja serta kepatuhan kebijakan ormawa yang berada dalam kewenangan DPM.',
    tupoksi: [
      'Memantau pelaksanaan program kerja organisasi mahasiswa (BEM, HIMTI, HIMSISFO).',
      'Melakukan evaluasi terhadap kegiatan dan kepatuhan kebijakan ormawa.',
      'Meminta laporan pertanggungjawaban (LPJ) sesuai mekanisme yang berlaku (pengawalan H+14/H+21, batas akhir 1 bulan).',
      'Memberikan masukan, catatan kritis, dan rekomendasi perbaikan mutu kegiatan.',
      'Menerbitkan notifikasi teguran dan rekomendasi Surat Peringatan (SP) atas pelanggaran fatal.'
    ],
    fokusInti: 'Komisi Pengawasan memastikan seluruh program kerja ormawa terlaksana sesuai standar mutu, tepat waktu, dan berorientasi pada kemanfaatan mahasiswa.',
    motto: 'Pengawasan yang konstruktif melahirkan eksekusi program kerja yang berkualitas unggul.'
  },
  {
    id: 'was-member-1',
    name: 'Gilang Candra Irawan',
    nim: '41524010004',
    prodi: 'Teknik Informatika',
    role: 'Anggota Komisi Pengawasan',
    tier: 'pelaksana',
    category: 'pengawasan',
    unit: 'Komisi Pengawasan',
    isLead: false,
    badgeText: 'Anggota Komisi Pengawasan',
    badgeColor: 'bg-red-50 text-red-700 border-red-200/80',
    watermark: 'AUDIT',
    cardGradient: 'from-red-950/80 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Melakukan pemantauan langsung di lapangan (on-site audit) pada hari pelaksanaan kegiatan ormawa.',
    tupoksi: [
      'Memantau pelaksanaan rundown acara lapangan agar sesuai dengan proposal.',
      'Menilai ketertiban protokol kepanitiaan dan kesiapan sarana kegiatan.',
      'Menyusun lembar observasi pengawasan langsung untuk bahan evaluasi DPM.'
    ],
    fokusInti: 'Mewujudkan pengawasan faktual di lapangan demi menjaga integritas pelaksanaan acara ormawa.',
    motto: 'Hadir langsung di lapangan memastikan laporan di atas kertas sesuai fakta realita.'
  },
  {
    id: 'was-member-2',
    name: 'Muhammad Jabbaar Muliawan',
    nim: '41524010003',
    prodi: 'Teknik Informatika',
    role: 'Anggota Komisi Pengawasan',
    tier: 'pelaksana',
    category: 'pengawasan',
    unit: 'Komisi Pengawasan',
    isLead: false,
    badgeText: 'Anggota Komisi Pengawasan',
    badgeColor: 'bg-red-50 text-red-700 border-red-200/80',
    watermark: 'AUDIT',
    cardGradient: 'from-red-950/80 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Mengawasi ketepatan waktu pengumpulan berkas LPJ dan scoring pilar mutu di sistem AUDITMAWA.',
    tupoksi: [
      'Meminta dan memverifikasi tenggat waktu penyerahan LPJ pasca acara selesai.',
      'Membantu pengisian parameter audit: Kelengkapan Bukti, Ketepatan Waktu, dan Output Sasaran.',
      'Menyiapkan draft masukan tertulis untuk sidang komisi pengawasan.'
    ],
    fokusInti: 'Menjaga kedisiplinan pelaporan ormawa demi terciptanya budaya tertib hukum dan waktu.',
    motto: 'Menjaga kepatuhan aturan demi martabat dan profesionalisme lembaga kemahasiswaan.'
  },

  // ── LEVEL 4: KOMISI KEUANGAN ─────────────────────────────────────────
  {
    id: 'keu-lead',
    name: 'Dahlia',
    nim: '41524010101',
    prodi: 'Teknik Informatika',
    role: 'Kepala Komisi Keuangan',
    tier: 'pelaksana',
    category: 'keuangan',
    unit: 'Komisi Keuangan',
    isLead: true,
    badgeText: 'Kepala Komisi Keuangan',
    badgeColor: 'bg-red-600 text-white border-red-400/40',
    watermark: 'FINANCE',
    cardGradient: 'from-red-950 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Kepala Komisi Keuangan memimpin telaah kelayakan anggaran kegiatan (RAB), pemantauan serapan dana, dan audit akuntabilitas finansial ormawa.',
    tupoksi: [
      'Mengkaji rencana anggaran biaya (RAB) kegiatan setiap proposal ormawa.',
      'Memantau kepatuhan realisasi penggunaan anggaran ormawa agar efisien dan tepat sasaran.',
      'Menelaah laporan pertanggungjawaban keuangan (LPJ) beserta keabsahan bukti bayar.',
      'Mengarahkan tata kelola keuangan ormawa sesuai pedoman dan regulasi kampus.',
      'Memberikan rekomendasi tertulis terkait transparansi dan akuntabilitas keuangan ormawa.'
    ],
    fokusInti: 'Memastikan pengelolaan anggaran organisasi mahasiswa dilakukan secara tertib, rasional, dan dapat dipertanggungjawabkan.',
    motto: 'Anggaran mahasiswa harus dialokasikan secara rasional untuk program yang berdampak nyata.'
  },
  {
    id: 'keu-member-1',
    name: 'Aprilia Rachel de Chantal',
    nim: '41524010183',
    prodi: 'Teknik Informatika',
    role: 'Anggota Komisi Keuangan',
    tier: 'pelaksana',
    category: 'keuangan',
    unit: 'Komisi Keuangan',
    isLead: false,
    badgeText: 'Anggota Komisi Keuangan',
    badgeColor: 'bg-red-50 text-red-700 border-red-200/80',
    watermark: 'FINANCE',
    cardGradient: 'from-red-950/80 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Melaksanakan verifikasi faktur, nota belanja, dan sinkronisasi matematis pengeluaran dana kegiatan ormawa.',
    tupoksi: [
      'Mengkaji rencana anggaran kegiatan (RAB) pada tahap pengajuan proposal.',
      'Memeriksa bukti transfer, faktur toko, dan kwitansi sah pada LPJ ormawa.',
      'Menyusun draft berita acara telaah keuangan pasca-kegiatan ormawa.'
    ],
    fokusInti: 'Mendukung pemeriksaan akuntansi dan kelengkapan bukti fisik penggunaan dana kegiatan ormawa.',
    motto: 'Presisi numerik menjamin kejujuran dalam setiap laporan pertanggungjawaban.'
  },

  // ── LEVEL 4: KOMISI KOMINFO ──────────────────────────────────────────
  {
    id: 'kom-lead',
    name: 'Rafi Ar-Rasyid',
    nim: '41524010166',
    prodi: 'Teknik Informatika',
    role: 'Kepala Komisi Kominfo',
    tier: 'pelaksana',
    category: 'kominfo',
    unit: 'Komisi Kominfo',
    isLead: true,
    badgeText: 'Kepala Komisi Kominfo',
    badgeColor: 'bg-red-600 text-white border-red-400/40',
    watermark: 'MEDIA',
    cardGradient: 'from-red-950 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Komisi Kominfo bertanggung jawab terhadap penyebaran informasi, komunikasi organisasi, dan publikasi kegiatan DPM.',
    tupoksi: [
      'Menyampaikan informasi kegiatan DPM kepada seluruh mahasiswa FASILKOM.',
      'Mengelola media komunikasi resmi dan publikasi organisasi (Portal Web AUDITMAWA & Instagram).',
      'Mendokumentasikan seluruh kegiatan, sidang pleno, hearing, dan audiensi resmi DPM.',
      'Membantu menyebarkan hasil rapat atau informasi penting yang dapat dipublikasikan ke publik.',
      'Menjaga komunikasi dan relasi positif yang terbuka antara DPM dan mahasiswa.'
    ],
    fokusInti: 'Komisi Kominfo memastikan informasi mengenai DPM dapat tersampaikan dengan jelas, tepat, dan mudah diakses mahasiswa.',
    motto: 'Komunikasi yang transparan adalah jembatan kepercayaan antara mahasiswa dan parlemen.'
  },
  {
    id: 'kom-member-1',
    name: 'Dava Ibnu Parsya',
    nim: '41824010042',
    prodi: 'Sistem Informasi',
    role: 'Anggota Komisi Kominfo',
    tier: 'pelaksana',
    category: 'kominfo',
    unit: 'Komisi Kominfo',
    isLead: false,
    badgeText: 'Anggota Komisi Kominfo',
    badgeColor: 'bg-red-50 text-red-700 border-red-200/80',
    watermark: 'CREATIVE',
    cardGradient: 'from-red-950/80 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Bertanggung jawab atas desain grafis, visual infografis audit, dan identitas media publikasi DPM.',
    tupoksi: [
      'Merancang visual infografis pengumuman dan hasil audit kinerja ormawa.',
      'Mendokumentasikan foto dan video agenda persidangan serta kegiatan DPM.',
      'Menjaga estetika dan konsistensi branding media sosial resmi DPM FASILKOM.'
    ],
    fokusInti: 'Mengemas informasi resmi parlemen menjadi sajian visual yang informatif, menarik, dan mudah dipahami.',
    motto: 'Visual yang jelas menyampaikan pesan regulasi yang tegas dan bersahabat.'
  },
  {
    id: 'kom-member-2',
    name: 'Daffa Maulana Rasyid',
    nim: '41824010028',
    prodi: 'Sistem Informasi',
    role: 'Anggota Komisi Kominfo',
    tier: 'pelaksana',
    category: 'kominfo',
    unit: 'Komisi Kominfo',
    isLead: false,
    badgeText: 'Anggota Komisi Kominfo',
    badgeColor: 'bg-red-50 text-red-700 border-red-200/80',
    watermark: 'MEDIA',
    cardGradient: 'from-red-950/80 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Bertanggung jawab atas pengelolaan konten tulisan, siaran pers, dan interaksi komunikasi mahasiswa.',
    tupoksi: [
      'Menulis naskah rilis pers, rekap berita sidang, dan pengumuman resmi kelembagaan.',
      'Mengelola saluran tanya jawab dan direct message mahasiswa di media sosial DPM.',
      'Menjembatani alur komunikasi aspirasi yang masuk melalui kanal media online.'
    ],
    fokusInti: 'Memastikan pesan dan siaran informasi parlemen mahasiswa tersampaikan secara humanis dan responsif.',
    motto: 'Menghadirkan informasi parlemen yang ramah, cepat, dan mudah diakses oleh mahasiswa.'
  },
  {
    id: 'kom-member-3',
    name: 'Anggi Beauty RahmaPutri',
    nim: '41524010061',
    prodi: 'Teknik Informatika',
    role: 'Anggota Komisi Kominfo',
    tier: 'pelaksana',
    category: 'kominfo',
    unit: 'Komisi Kominfo',
    isLead: false,
    badgeText: 'Anggota Komisi Kominfo',
    badgeColor: 'bg-red-50 text-red-700 border-red-200/80',
    watermark: 'MEDIA',
    cardGradient: 'from-red-950/80 via-slate-900 to-slate-950',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80',
    email: '',
    linkedin: '',
    instagram: '',
    deskripsi: 'Mendukung produksi konten, dokumentasi, dan publikasi informasi resmi Komisi Kominfo DPM FASILKOM.',
    tupoksi: [
      'Membantu produksi konten publikasi dan materi informasi untuk media sosial DPM.',
      'Mendukung dokumentasi visual kegiatan resmi serta sidang pleno dewan.',
      'Membantu penyebaran pengumuman kelembagaan agar menjangkau mahasiswa Fasilkom.'
    ],
    fokusInti: 'Memperkuat kualitas publikasi dan komunikasi digital DPM FASILKOM kepada seluruh mahasiswa.',
    motto: 'Komunikasi yang konsisten menjaga kedekatan dan keterbukaan informasi kampus.'
  }
];

// ── MATRIKS WEWENANG & TUPOKSI RESMI KOMISI DPM ───────────────────────
export const structuralRoleMatrix = [
  {
    id: 'pimpinan',
    role: 'Ketua & Wakil Ketua Umum',
    group: 'bph',
    tag: 'Pimpinan Utama',
    deskripsi: 'Memegang mandat kepemimpinan tertinggi dan menetapkan arah kebijakan strategis dewan.',
    responsibilities: [
      'Menetapkan garis besar haluan kebijakan parlemen DPM FASILKOM UMB.',
      'Mengesahkan SK hasil audit LPJ, alokasi pagu anggaran, dan produk regulasi.',
      'Memimpin koordinasi kelembagaan dengan Dekanat, Rektorat, dan Ormawa.'
    ]
  },
  {
    id: 'sekretaris',
    role: 'Sekretaris 1 & Sekretaris 2',
    group: 'bph',
    tag: 'Kesekretariatan',
    deskripsi: 'Mengelola tata administrasi umum, legalitas korespondensi, dan kearsipan kelembagaan.',
    responsibilities: [
      'Mengelola persuratan resmi, undangan kelembagaan, dan berkas legalitas.',
      'Menyusun notulen resmi sidang pleno, rapat koordinasi, dan agenda dewan.',
      'Mengarsipkan seluruh dokumen organisasi dan laporan pertanggungjawaban.'
    ]
  },
  {
    id: 'bendahara',
    role: 'Bendahara 1 & Bendahara 2',
    group: 'bph',
    tag: 'Kebendaharaan',
    deskripsi: 'Mengelola arus kas operasional, rencana anggaran, dan akuntabilitas belanja internal.',
    responsibilities: [
      'Mengelola pencatatan arus kas operasional dan pembukuan internal dewan.',
      'Menyusun rencana anggaran belanja dan laporan keuangan berkala.',
      'Mengarsipkan bukti transaksi, faktur belanja, dan dokumentasi audit kas.'
    ]
  },
  {
    id: 'keuangan',
    role: 'Komisi Keuangan',
    group: 'komisi',
    tag: 'Kepala & 1 Anggota',
    deskripsi: 'Mengkaji kelayakan anggaran kegiatan dan mengaudit akuntabilitas finansial ormawa.',
    responsibilities: [
      'Menelaah dan mengkaji Rencana Anggaran Biaya (RAB) kegiatan ormawa.',
      'Mengawasi realisasi penyerapan dana kampus dan kesesuaian kwitansi belanja.',
      'Memverifikasi bukti transaksi pada laporan pertanggungjawaban keuangan.'
    ]
  },
  {
    id: 'advokasi',
    role: 'Komisi Advokasi',
    group: 'komisi',
    tag: 'Formasi Terbuka',
    deskripsi: 'Menampung, mengolah, dan memperjuangkan aspirasi serta advokasi kebutuhan mahasiswa Fasilkom.',
    responsibilities: [
      'Menghimpun dan mengklasifikasi aspirasi mahasiswa Fakultas Ilmu Komputer.',
      'Menyusun kajian advokasi terkait kebijakan akademik dan fasilitas kemahasiswaan.',
      'Menyalurkan rekomendasi resmi kepada pimpinan dewan dan pihak fakultas.'
    ]
  },
  {
    id: 'pengawasan',
    role: 'Komisi Pengawasan',
    group: 'komisi',
    tag: 'Kepala & 2 Anggota',
    deskripsi: 'Memantau dan mengevaluasi kepatuhan pelaksanaan program kerja ormawa Fasilkom.',
    responsibilities: [
      'Memantau pelaksanaan program kerja seluruh ormawa (BEM, HIMTI, HIMSISFO).',
      'Mengevaluasi kepatuhan kegiatan ormawa terhadap standar dan linimasa.',
      'Memeriksa laporan pertanggungjawaban (LPJ) dan menerbitkan rekomendasi perbaikan.'
    ]
  },
  {
    id: 'kominfo',
    role: 'Komisi Kominfo',
    group: 'komisi',
    tag: 'Kepala & 3 Anggota',
    deskripsi: 'Mengelola publikasi kebijakan, media komunikasi, dan penyebaran informasi parlemen.',
    responsibilities: [
      'Mempublikasikan informasi kegiatan, hasil rapat, dan kebijakan DPM.',
      'Mengelola media sosial, portal resmi, dan kanal komunikasi mahasiswa.',
      'Mendokumentasikan arsip media dan dokumentasi kegiatan secara sistematis.'
    ]
  }
];
