import React from 'react';
import { AlertCircle } from 'lucide-react';

export default class RouteErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Route error caught:', error, errorInfo);
    const msg = error?.message || '';
    const isChunkError =
      error?.name === 'ChunkLoadError' ||
      msg.includes('dynamically imported module') ||
      msg.includes('module script') ||
      msg.includes('chunk');

    if (isChunkError && typeof window !== 'undefined') {
      const lastReload = window.sessionStorage.getItem('auditmawa_chunk_reload');
      const now = Date.now();
      if (!lastReload || now - parseInt(lastReload, 10) > 15000) {
        window.sessionStorage.setItem('auditmawa_chunk_reload', String(now));
        window.location.reload();
      }
    }
  }

  render() {
    const fallbackHref = this.props.fallbackHref || '/';
    const fallbackLabel = this.props.fallbackLabel || 'Kembali ke Beranda';

    if (this.state.hasError) {
      return (
        <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-slate-200/80 shadow-soft max-w-lg mx-auto my-8">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-base">Terjadi Kendala Memuat Halaman</h3>
          <p className="text-xs text-slate-500 mt-1.5 mb-5 leading-relaxed">
            Halaman mungkin telah diperbarui ke versi terbaru atau terdapat kendala modul. Silakan muat ulang halaman untuk memperbarui aset aplikasi.
          </p>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
            >
              Muat Ulang Halaman
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = fallbackHref;
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              {fallbackLabel}
            </button>
          </div>
          {import.meta.env.DEV && this.state.error && (
            <p className="mt-4 text-[10px] font-mono text-rose-500 bg-rose-50 p-2 rounded-lg text-left overflow-x-auto">
              {this.state.error.toString()}
            </p>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}
