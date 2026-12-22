import React, { useState, useEffect, useRef } from 'react';

/**
 * PublicPreloader
 * Layar putih dengan teks hitam sesuai font terpilih (Inter).
 * Animasi huruf dari kiri ke kanan sebagai loading, lalu bertransisi ke beranda.
 */
const WORDS = ['DPM', 'Fasilkom', 'Universitas', 'Mercu', 'Buana'];
const WORD_CHAR_OFFSETS = WORDS.reduce((acc, word, idx) => {
  acc.push(idx === 0 ? 0 : acc[idx - 1] + WORDS[idx - 1].length);
  return acc;
}, []);
const TOTAL_CHARS = WORDS.reduce((acc, word) => acc + word.length, 0);

const PRELOADER_SESSION_KEY = 'dpm_preloader_seen_v1';

function shouldSkipPreloader() {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  try {
    return window.sessionStorage.getItem(PRELOADER_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export default function PublicPreloader() {
  const [shouldRender, setShouldRender] = useState(() => !shouldSkipPreloader());
  const [phase, setPhase] = useState('loading'); // 'loading' | 'completed' | 'exit' | 'done'
  const [activeCharIndex, setActiveCharIndex] = useState(-1);
  const originalOverflowRef = useRef('');
  const exitTimerRef = useRef(null);
  const doneTimerRef = useRef(null);

  const markSeen = React.useCallback(() => {
    try {
      window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
    } catch {
      // abaikan bila sessionStorage tidak tersedia
    }
  }, []);

  const finishImmediately = React.useCallback(() => {
    if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    if (doneTimerRef.current) window.clearTimeout(doneTimerRef.current);
    markSeen();
    setPhase('done');
    setShouldRender(false);
    document.body.style.overflow = originalOverflowRef.current;
  }, [markSeen]);

  useEffect(() => {
    if (!shouldRender) return undefined;

    originalOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Animasi huruf berjalan cepat (1x per sesi)
    let currentIndex = 0;
    const charInterval = window.setInterval(() => {
      currentIndex += 1;
      setActiveCharIndex(currentIndex);

      if (currentIndex >= TOTAL_CHARS) {
        window.clearInterval(charInterval);
        markSeen();
        setPhase('completed');

        exitTimerRef.current = window.setTimeout(() => {
          setPhase('exit');
        }, 180);

        doneTimerRef.current = window.setTimeout(() => {
          setPhase('done');
          setShouldRender(false);
          document.body.style.overflow = originalOverflowRef.current;
        }, 650);
      }
    }, 24);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        finishImmediately();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearInterval(charInterval);
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      if (doneTimerRef.current) window.clearTimeout(doneTimerRef.current);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflowRef.current;
    };
  }, [shouldRender, finishImmediately, markSeen]);

  if (!shouldRender || phase === 'done') return null;

  const isExiting = phase === 'exit';

  return (
    <div
      aria-hidden="true"
      onClick={finishImmediately}
      style={{ transitionTimingFunction: 'cubic-bezier(0.76, 0, 0.24, 1)' }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-slate-950 cursor-pointer select-none transition-all duration-700 ${
        isExiting ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="relative z-10 flex flex-col items-center justify-center px-6 max-w-4xl w-full text-center">
        {/* Kontainer Kalimat Tipografi */}
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 sm:gap-x-4 gap-y-1.5 text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight">
          {WORDS.map((word, wIdx) => (
            <span key={wIdx} className="inline-flex whitespace-nowrap">
              {word.split('').map((char, cIdx) => {
                const charGlobalIndex = WORD_CHAR_OFFSETS[wIdx] + cIdx;
                const isLit = charGlobalIndex <= activeCharIndex;
                const isCurrent = charGlobalIndex === activeCharIndex;

                return (
                  <span
                    key={cIdx}
                    className={`inline-block transition-all duration-200 ${
                      isLit
                        ? 'text-slate-950 font-black opacity-100 scale-100'
                        : 'text-slate-300 font-semibold opacity-35 scale-95'
                    } ${isCurrent ? '-translate-y-0.5' : 'translate-y-0'}`}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          ))}
        </div>

        {/* Garis Aksen Halus Loading di Bawah Teks */}
        <div className="w-36 sm:w-48 h-[2px] bg-slate-100 rounded-full overflow-hidden mt-8">
          <div
            className="h-full bg-red-600 rounded-full transition-all duration-150 ease-out"
            style={{
              width: `${Math.min(
                100,
                Math.round(((activeCharIndex + 1) / TOTAL_CHARS) * 100)
              )}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
