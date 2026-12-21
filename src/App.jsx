// Entry point dipilih saat build melalui alias Vite (@app-entry) berdasarkan VITE_APP_MODE:
// - public   : hanya Portal Transparansi Publik (tanpa bundle login/pengurus)
// - internal : hanya Portal Internal Pengurus (noindex, tanpa halaman publik)
// - all      : mode gabungan untuk pengembangan lokal (default npm run dev)
export { default } from '@app-entry';
