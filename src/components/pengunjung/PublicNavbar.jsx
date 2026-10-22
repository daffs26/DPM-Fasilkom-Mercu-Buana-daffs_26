import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Home,
  LayoutDashboard, 
  Award, 
  Layers, 
  Network, 
  Menu, 
  X,
  ChevronRight,
  LogIn,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { useStore } from '@/store/useStore';

export default function PublicNavbar() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const currentUser = useStore(state => state.currentUser);
  const isAuthenticated = Boolean(currentUser && currentUser.role !== 'guest' && currentUser.role !== 'civitas');

  const navLinks = [
    { 
      label: 'Beranda', 
      path: '/', 
      icon: Home,
      desc: 'Halaman utama dan profil lembaga' 
    },
    { 
      label: 'Dashboard', 
      path: '/publik/dashboard', 
      icon: LayoutDashboard,
      desc: 'Indeks kinerja dan serapan dana kas' 
    },
    { 
      label: 'Pengawasan', 
      path: '/publik/pengawasan', 
      icon: Award,
      desc: 'Matriks kepatuhan dan audit LPJ' 
    },
    { 
      label: 'Program Kerja', 
      path: '/publik/proker', 
      icon: Layers,
      desc: 'Jadwal dan kalender agenda proker' 
    },
    { 
      label: 'Struktur DPM', 
      path: '/publik/struktur', 
      icon: Network,
      desc: 'Bagan kepengurusan parlemen 2026/2027' 
    }
  ];

  const isCurrent = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md transition-all shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 sm:h-18 items-center justify-between gap-4">
          
          {/* Brand Logo & Name */}
          <Link 
            to="/" 
            className="flex items-center gap-2.5 sm:gap-3 group shrink-0 select-none py-1"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white border border-slate-200/90 p-1 flex items-center justify-center shadow-2xs group-hover:border-red-500 transition-colors">
              <img 
                src="/logos/logo-dpm.png" 
                alt="Logo DPM FASILKOM UMB" 
                className="w-full h-full object-contain" 
              />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-slate-900 tracking-tight text-xs xs:text-sm sm:text-base leading-tight group-hover:text-red-600 transition-colors">
                  DPM FASILKOM
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-red-50 text-red-700 border border-red-200/70 hidden sm:inline-block">
                  UMB
                </span>
              </div>
              <span className="text-[10px] xs:text-[11px] font-medium text-slate-500 leading-tight truncate max-w-[150px] xs:max-w-none">
                Portal Transparansi Ormawa
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5">
            {navLinks.map((item) => {
              const active = isCurrent(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold tracking-normal transition-all duration-150 flex items-center gap-1.5 cursor-pointer select-none ${
                    active
                      ? 'bg-red-50 text-red-700 font-bold border border-red-100 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  {item.icon && <item.icon className={`w-3.5 h-3.5 ${active ? 'text-red-600' : 'text-slate-400'}`} />}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Action: Portal Pengurus CTA */}
          <div className="hidden sm:flex items-center gap-2">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-xs cursor-pointer active:scale-95"
              >
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>Panel Pengurus</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 hover:border-red-600 bg-white hover:bg-red-50/50 text-slate-700 hover:text-red-700 font-bold text-xs transition-all flex items-center gap-2 shadow-2xs cursor-pointer active:scale-95 group"
              >
                <LogIn className="w-3.5 h-3.5 text-slate-500 group-hover:text-red-600 transition-colors" />
                <span>Portal Pengurus</span>
              </Link>
            )}
          </div>

          {/* Mobile Action Buttons (Min 44x44px Accessible Touch Targets) */}
          <div className="flex sm:hidden items-center gap-1.5">
            <Link
              to={isAuthenticated ? '/dashboard' : '/login'}
              className="min-w-[42px] min-h-[42px] px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:text-red-600 hover:bg-red-50 flex items-center justify-center gap-1 text-xs font-bold transition active:scale-95"
              aria-label="Masuk ke Portal Pengurus"
              title="Portal Pengurus"
            >
              <LogIn className="w-4 h-4" />
              <span className="text-[11px]">Masuk</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="min-w-[42px] min-h-[42px] flex items-center justify-center p-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80 focus:outline-hidden transition active:scale-95"
              aria-label="Toggle menu navigasi publik"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-red-600" /> : <Menu className="w-5 h-5 text-slate-700" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer Menu (Slide Down & Full Viewport Blur) */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-slate-200/80 bg-white/98 backdrop-blur-xl px-4 pt-3 pb-6 space-y-2 animate-in slide-in-from-top-2 duration-200 shadow-xl">
          <div className="flex items-center justify-between px-1 mb-1">
            <p className="text-[10px] font-bold tracking-widest uppercase text-slate-400">
              Navigasi Halaman Publik
            </p>
            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
              2026/2027
            </span>
          </div>

          <div className="space-y-1.5">
            {navLinks.map((item) => {
              const active = isCurrent(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full min-h-[48px] flex items-center justify-between p-3 rounded-2xl text-xs font-semibold transition active:scale-[0.99] ${
                    active
                      ? 'bg-red-50 text-red-700 font-bold border border-red-200/70 shadow-2xs'
                      : 'text-slate-700 bg-slate-50/60 hover:bg-slate-100/80 border border-slate-200/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-red-600 text-white shadow-2xs' : 'bg-white border border-slate-200 text-slate-500'
                    }`}>
                      {item.icon ? (
                        <item.icon className="w-4 h-4" />
                      ) : (
                        <ShieldCheck className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 text-left">
                      <span className="block font-bold text-xs leading-tight text-slate-900">
                        {item.label}
                      </span>
                      <span className="text-[10px] text-slate-500 font-normal leading-tight truncate block mt-0.5">
                        {item.desc}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${active ? 'text-red-600 translate-x-0.5' : 'text-slate-300'}`} />
                </Link>
              );
            })}
          </div>

          {/* Quick Pengurus Portal Access on Mobile Drawer */}
          <div className="pt-3 mt-3 border-t border-slate-100">
            <Link
              to={isAuthenticated ? '/dashboard' : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-between shadow-sm active:scale-[0.99] transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                  <LogIn className="w-4 h-4 text-white" />
                </div>
                <div className="text-left">
                  <span className="block text-xs font-bold">
                    {isAuthenticated ? 'Buka Panel Pengurus' : 'Masuk Portal Pengurus'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    {isAuthenticated ? 'Anda telah masuk ke sistem' : 'Akses khusus anggota parlemen & ormawa'}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
