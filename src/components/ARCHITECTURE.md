# 🏛️ Panduan Arsitektur Komponen & Pelokasian File AUDITMAWA

Dokumentasi ini menjelaskan pemisahan modular arsitektur komponen antara **Portal Pengurus (Web Pengurus)** dan **Portal Publik (Web Pengunjung)** di platform **AUDITMAWA DPM FASILKOM UMB**.

---

## 📁 Struktur Direktori Terpisah (Pengurus vs. Pengunjung)

Komponen web dipisahkan secara tegas ke dalam dua domain utama: `pengurus/` untuk portal internal ormawa/DPM dan `pengunjung/` untuk landing page dan portal publik civitas akademika/tamu. Komponen atomik/primitif UI bersama tersimpan di `ui/`.

```
src/components/
├── pengurus/                           # 🏢 [PORTAL INTERNAL PENGURUS & DPM]
│   ├── proker/                         # [FITUR: PROGRAM KERJA]
│   │   ├── ProkerView.jsx              # Tampilan pemantauan proker & statistik
│   │   ├── ProkerContainerView.jsx     # Container tab proker + history
│   │   ├── DetailProkerModal.jsx       # Modal rincian proker & pratinjau kuitansi
│   │   ├── TambahProkerModal.jsx       # Form pengajuan proker baru
│   │   ├── UploadRevisiModal.jsx       # Unggah revisi berkas proposal
│   │   ├── ReviewProposalModal.jsx     # Review & persetujuan proposal DPM
│   │   ├── ProkerHapusModal.jsx        # Pengajuan & persetujuan penghapusan proker
│   │   └── detail-tabs/                # Tab Ringkasan, RAB, Rundown, Panitia, LPJ, Dokumentasi
│   │
│   ├── anggaran/                       # [FITUR: ANGGARAN & KAS]
│   │   ├── AnggaranView.jsx            # Serapan, KPI, matriks belanja & tabel transaksi
│   │   ├── AturPaguModal.jsx           # Pengaturan pagu anggaran tahunan DPM
│   │   └── TambahTransaksiModal.jsx    # Input realisasi belanja kas ormawa
│   │
│   ├── audit/                          # [FITUR: AUDIT & PENILAIAN LPJ]
│   │   ├── AuditView.jsx               # Rapor akreditasi, parameter mutu & tabel audit
│   │   ├── AuditLpjModal.jsx           # Form skoring & penilaian LPJ resmi DPM
│   │   └── PengawasanContainerView.jsx # Container audit pengawasan + SP
│   │
│   ├── berkas/                         # [FITUR: TRANSPARANSI BERKAS]
│   │   ├── BerkasView.jsx              # Arsip transparansi dokumen
│   │   ├── UploadBerkasModal.jsx       # Unggah berkas pengawasan baru
│   │   └── TransparansiContainerView.jsx # Container berkas, anggaran, & template
│   │
│   ├── sp/                             # [FITUR: SURAT PERINGATAN]
│   │   ├── SuratPeringatanView.jsx     # Halaman riwayat & penanganan SP
│   │   └── SuratPeringatanModals.jsx   # Modal terbitkan, review, & klarifikasi SP
│   │
│   ├── template/                       # [FITUR: TEMPLATE DOKUMEN]
│   │   ├── TemplateDokumenView.jsx     # Katalog master dokumen resmi fakultas
│   │   ├── UploadTemplateModal.jsx     # Unggah master template dokumen baru
│   │   └── PreviewTemplateModal.jsx    # Pratinjau isi dokumen template
│   │
│   ├── komisi/                         # [FITUR: PORTAL INTERNAL KOMISI DPM]
│   │   ├── KomisiAdvokasiView.jsx      # Panel aspirasi, kanal advokasi & audiensi
│   │   ├── KomisiBendaharaView.jsx     # Panel rekonsiliasi kas internal DPM
│   │   ├── KomisiKeuanganView.jsx      # Panel audit kepatuhan keuangan ormawa
│   │   └── KomisiKominfoView.jsx       # Panel rilis media & publikasi DPM
│   │
│   ├── struktur/                       # [FITUR: STRUKTUR ORGANISASI]
│   │   ├── StrukturView.jsx            # Bagan kepengurusan & matriks peran
│   │   └── DetailAnggotaModal.jsx      # Modal profil detail anggota pengurus
│   │
│   ├── dashboard/                      # [FITUR: DASHBOARD EKSEKUTIF]
│   │   └── DashboardView.jsx           # Ikhtisar pengawasan, KPI, skor & status proker
│   │
│   ├── kalender/                       # [FITUR: KALENDER KEGIATAN]
│   │   ├── KalenderView.jsx            # Kalender kegiatan ormawa & libur nasional SKB
│   │   └── KalenderContainerView.jsx   # Container kalender kegiatan
│   │
│   ├── history/                        # [FITUR: LOG AKTIVITAS]
│   │   └── HistoryView.jsx             # Riwayat aksi penambahan & penghapusan proker
│   │
│   ├── layout/                         # [KOMPONEN NAVIGASI PENGURUS]
│   │   ├── Header.jsx                  # Header atas pengurus & filter ormawa terpadu
│   │   ├── Sidebar.jsx                 # Sidebar navigasi role-based
│   │   ├── LastLoginWidget.jsx         # Status sesi masuk & verifikasi keamanan
│   │   └── ProfileModal.jsx            # Modal profil akun pengguna
│   │
│   ├── print/                          # [CETAK LAPORAN RESMI]
│   │   ├── PrintDocModal.jsx           # Modal generator pratinjau cetak
│   │   └── PrintTemplates.jsx          # Template cetak Berita Acara, RAB, Rundown, SP
│   │
│   ├── auth/                           # [AUTENTIKASI & AKSES PENGURUS]
│   │   ├── LoginView.jsx               # Form masuk pengurus
│   │   └── RegisterView.jsx            # Form registrasi pengurus baru
│   │
│   └── tamu/                           # [KOMPONEN PENGAMAN MODE TAMU]
│       └── TamuComponents.jsx          # Guard, guide card, & privacy notice
│
├── pengunjung/                         # 🌐 [PORTAL PUBLIK & PENGUNJUNG UMUM]
│   ├── PublicLandingPage.jsx           # Landing page utama publik & portal pengenalan
│   ├── PublicNavbar.jsx                # Navigasi atas khusus pengunjung web
│   ├── PublicFooter.jsx                # Footer resmi DPM FASILKOM untuk publik
│   ├── PublicLayout.jsx                # Wrapper layout halaman-halaman publik
│   ├── PublicPreloader.jsx             # Loading preloader interaktif gerbang publik
│   ├── PublicDashboardView.jsx         # Tampilan ringkasan dashboard publik (read-only)
│   ├── PublicProkerView.jsx            # Tampilan katalog proker untuk publik (read-only)
│   ├── PublicPengawasanView.jsx        # Tampilan evaluasi pengawasan untuk publik (read-only)
│   └── PublicStrukturView.jsx          # Tampilan bagan hierarki struktur DPM untuk publik
│
└── ui/                                 # 🧩 [KOMPONEN PRIMITIF ATOMIK BERSAMA]
    ├── button.jsx, dialog.jsx, card.jsx, badge.jsx, input.jsx, table.jsx,
    ├── dropdown-select.jsx, date-picker-dropdown.jsx, skeleton.jsx, dll.
```

---

## 🛡️ Matriks Hak Akses (RBAC Matrix)

| Fitur / Modul | Tamu (Publik / Pengunjung) | BEM / HIMTI / HIMSISFO | DPM FASILKOM | Lokasi File |
| :--- | :---: | :---: | :---: | :--- |
| **Landing Page** | ✅ Akses Penuh | ✅ Akses Penuh | ✅ Akses Penuh | `src/components/pengunjung/PublicLandingPage.jsx` |
| **Katalog Proker Publik** | ✅ Hanya Baca | ✅ Hanya Baca | ✅ Hanya Baca | `src/components/pengunjung/PublicProkerView.jsx` |
| **Dashboard Pengurus** | ❌ (Dialihkan ke Publik) | ✅ Interaktif | ✅ Interaktif | `src/components/pengurus/dashboard/DashboardView.jsx` |
| **Kelola Proker** | ❌ Dilarang | ✅ Pengajuan | ✅ Evaluasi / Pantau | `src/components/pengurus/proker/ProkerView.jsx` |
| **Review & ACC Proposal** | ❌ Dilarang | ❌ | ✅ Hak Penuh | `src/components/pengurus/proker/ReviewProposalModal.jsx` |
| **Transparansi Anggaran** | ✅ Hanya Baca (via Berkas) | ✅ Bendahara Ormawa | ✅ Hak Penuh DPM | `src/components/pengurus/anggaran/AnggaranView.jsx` |
| **Audit & Skor LPJ** | ✅ Hanya Baca (via Pengawasan) | ❌ | ✅ Penilai Resmi | `src/components/pengurus/audit/AuditLpjModal.jsx` |
| **Surat Peringatan (SP)** | ❌ Ditutup | ⚠️ Respon Klarifikasi | ✅ Terbitkan & Evaluasi | `src/components/pengurus/sp/SuratPeringatanView.jsx` |
| **Template Dokumen** | ❌ Ditutup | ✅ Unduh Format | ✅ Kelola Master | `src/components/pengurus/template/TemplateDokumenView.jsx` |
| **Portal Komisi DPM** | ❌ Ditutup | ❌ Ditutup | ✅ Hak Penuh Komisi | `src/components/pengurus/komisi/*` |
