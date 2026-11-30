import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { LANGUAGE_CYCLE, SUPPORTED_LANGUAGES, normalizeLanguageCode } from '../data/schemes';
import {
  GEMINI_STORAGE_KEY,
  clearLatestModelVersion,
  getGeminiKeySource,
  resolveGeminiApiKey,
  testGeminiConnection,
} from '../services/aiAgent';

function AshokaEmblemIcon({ className = 'w-10 h-10' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Crisp High-Contrast Ashoka Emblem Seal */}
      <circle cx="32" cy="32" r="27" stroke="#0B1F3A" strokeWidth="2.4" fill="#FFFFFF" />
      <circle cx="32" cy="32" r="22.5" stroke="#D97706" strokeWidth="1.4" strokeOpacity="0.85" />
      {/* Ashoka Chakra Wheel */}
      <circle cx="32" cy="32" r="14" stroke="#0B1F3A" strokeWidth="2" />
      <circle cx="32" cy="32" r="3" fill="#D97706" />
      {Array.from({ length: 12 }).map((_, idx) => {
        const angle = (idx * 30 * Math.PI) / 180;
        const x1 = 32 + Math.cos(angle) * 3.5;
        const y1 = 32 + Math.sin(angle) * 3.5;
        const x2 = 32 + Math.cos(angle) * 13.5;
        const y2 = 32 + Math.sin(angle) * 13.5;
        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#0B1F3A"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        );
      })}
      {/* Subtle Gold Crown Accent */}
      <path
        d="M22 14C25.5 11.2 38.5 11.2 42 14"
        stroke="#D97706"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export { AshokaEmblemIcon };

export default function PortalHeader({
  screen,
  activeLanguage,
  keySource,
  activeModelVersion,
  demoMode,
  onToggleDemoMode,
  onKeyStatusChange,
  onCycleLanguage,
  onNavigateHome,
  onNavigateStatus,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const normalizedLang = normalizeLanguageCode(activeLanguage);
  const langInfo = SUPPORTED_LANGUAGES[normalizedLang] || SUPPORTED_LANGUAGES['en-IN'];
  const nextLangCode =
    LANGUAGE_CYCLE[(LANGUAGE_CYCLE.indexOf(normalizedLang) + 1) % LANGUAGE_CYCLE.length];
  const nextLangLabel = SUPPORTED_LANGUAGES[nextLangCode]?.label || 'English';

  const openModal = () => {
    try {
      const saved = localStorage.getItem(GEMINI_STORAGE_KEY) || '';
      setKeyInput(saved);
    } catch {
      setKeyInput('');
    }
    setTestResult(null);
    setShowKey(false);
    setModalOpen(true);
  };

  useEffect(() => {
    const onShortcut = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openModal();
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const handleSaveAndTest = async (e) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (trimmed) {
      try {
        localStorage.setItem(GEMINI_STORAGE_KEY, trimmed);
      } catch {
        // Ignore storage error
      }
      clearLatestModelVersion();
      onKeyStatusChange?.({ cleared: true });
    }

    const activeKey = trimmed || resolveGeminiApiKey();
    if (!activeKey) {
      setTestResult({
        ok: false,
        message: 'Please paste a Gemini API key first.',
      });
      return;
    }

    setTesting(true);
    setTestResult(null);
    const result = await testGeminiConnection(activeKey);
    setTesting(false);
    setTestResult(
      result.ok && result.modelVersion
        ? { ...result, message: `Connected! (${result.modelVersion})` }
        : result
    );
    if (result.ok && result.modelVersion) {
      onKeyStatusChange?.({ modelVersion: result.modelVersion });
    } else {
      onKeyStatusChange?.({ testError: result.message || 'Connection test failed' });
    }
  };

  const handleClearKey = () => {
    try {
      localStorage.removeItem(GEMINI_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    clearLatestModelVersion();
    setKeyInput('');
    onKeyStatusChange?.({ cleared: true });
    const remainingSource = getGeminiKeySource();
    setTestResult({
      ok: false,
      message:
        remainingSource === 'env'
          ? 'Browser key cleared. Environment key (.env.local) is still active.'
          : 'Browser key cleared. Switched to Offline Mode.',
    });
  };

  return (
    <>
      <header className="no-print sticky top-0 z-30 bg-gradient-to-r from-[#FFF7ED]/95 via-white/95 to-[#ECFDF5]/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_4px_16px_rgba(11,31,58,0.06)]">
        {/* Crisp 3px Indian Tricolor Accent Strip */}
        <div className="grid grid-cols-3 h-[3px] w-full">
          <div className="bg-[#FF9933]" />
          <div className="bg-white" />
          <div className="bg-[#138808]" />
        </div>

        {/* Single-Row Modern Indian Gov Header */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 sm:gap-4">
          {/* Left Side — Modern Government Emblem & Portal Identity */}
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-3 text-left group focus:outline-none cursor-pointer min-w-0"
          >
            <svg
              viewBox="0 0 40 40"
              className="w-10 h-10 shrink-0 rounded-[10px] shadow-sm transition-transform group-hover:scale-105"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="govCrestBg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#14325C" />
                  <stop offset="100%" stopColor="#09182E" />
                </linearGradient>
                <clipPath id="govCrestClip">
                  <rect x="0" y="0" width="40" height="40" rx="10" />
                </clipPath>
              </defs>
              <g clipPath="url(#govCrestClip)">
                <rect width="40" height="40" fill="url(#govCrestBg)" />
                <g stroke="#FFFFFF" strokeLinecap="round">
                  <circle cx="20" cy="18.5" r="10" fill="none" strokeWidth="1.75" />
                  <g strokeWidth="1.15" opacity="0.92">
                    <line x1="10" y1="18.5" x2="30" y2="18.5" />
                    <line x1="20" y1="8.5" x2="20" y2="28.5" />
                    <line x1="11.34" y1="13.5" x2="28.66" y2="23.5" />
                    <line x1="28.66" y1="13.5" x2="11.34" y2="23.5" />
                    <line x1="15" y1="9.84" x2="25" y2="27.16" />
                    <line x1="25" y1="9.84" x2="15" y2="27.16" />
                  </g>
                </g>
                <circle cx="20" cy="18.5" r="2.6" fill="#F59E0B" stroke="#0B1F3A" strokeWidth="0.9" />
                <rect x="0" y="36.5" width="13.34" height="3.5" fill="#FF9933" />
                <rect x="13.34" y="36.5" width="13.33" height="3.5" fill="#FFFFFF" />
                <rect x="26.67" y="36.5" width="13.33" height="3.5" fill="#138808" />
              </g>
              <rect x="0.5" y="0.5" width="39" height="39" rx="9.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" />
            </svg>

            <span className="h-7 w-px bg-slate-200 hidden sm:block shrink-0" aria-hidden="true" />

            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-[0.08em] text-slate-500 uppercase leading-none">
                भारत सरकार • GOVERNMENT OF INDIA
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <h1 className="text-[15px] sm:text-base font-bold text-[#0B1F3A] tracking-tight leading-snug truncate">
                  National Citizen Services Portal
                </h1>
                <span className="inline-flex items-center bg-[#0B1F3A] text-white rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide whitespace-nowrap leading-none">
                  Gov Assistant
                </span>
              </div>
            </div>
          </button>

          {/* Right Side — Clean Modern Hierarchy */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNavigateStatus}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold shadow-2xs border transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                screen === 'status'
                  ? 'bg-white text-[#0B1F3A] border-slate-300 ring-1 ring-slate-300/80'
                  : 'bg-white/80 hover:bg-white border-slate-200/90 text-slate-700 hover:text-[#0B1F3A]'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Check Status</span>
            </button>

            <button
              type="button"
              onClick={onToggleDemoMode}
              className={`bg-amber-50/90 hover:bg-amber-100/90 text-amber-900 border shadow-2xs rounded-lg px-3 py-1.5 text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                demoMode
                  ? 'border-amber-400 ring-2 ring-amber-300/50'
                  : 'border-amber-200/90'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  demoMode ? 'bg-[#FF9933] animate-pulse' : 'bg-amber-500'
                }`}
              />
              <span>Demo Mode</span>
            </button>

            <span className="h-5 w-px bg-slate-200 hidden md:block shrink-0" aria-hidden="true" />

            {/* Language Switcher */}
            <button
              type="button"
              onClick={onCycleLanguage}
              title={`Switch language (next: ${nextLangLabel})`}
              className="bg-white/80 hover:bg-white border border-slate-200/90 text-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-semibold shadow-2xs flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
              <span>
                {langInfo.shortCode} • {langInfo.label}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Compact API Key Settings Modal */}
      {modalOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gemini-key-modal-title"
            className="w-full max-w-md rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B1F3A] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#FF9933]">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-amber-300" />
                <div>
                  <h2 id="gemini-key-modal-title" className="text-base font-bold">
                    Gemini API Key Settings
                  </h2>
                  <p className="text-[11px] text-slate-200 flex items-center gap-1.5">
                    <span>Model:</span>
                    <code
                      className="text-amber-300 truncate max-w-[220px]"
                      title={activeModelVersion || 'gemini-3.6-flash'}
                    >
                      {activeModelVersion || 'gemini-3.6-flash'}
                    </code>
                    {activeModelVersion && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 text-[10px] font-bold">
                        Verified
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded hover:bg-white/10 text-slate-200 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAndTest} className="p-5 space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700 flex items-center justify-between gap-2">
                <span>Active Key Source:</span>
                <span
                  className={`font-bold px-2.5 py-0.5 rounded-full ${
                    keySource === 'localStorage'
                      ? 'bg-emerald-100 text-emerald-800'
                      : keySource === 'env'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {keySource === 'localStorage'
                    ? 'Browser localStorage'
                    : keySource === 'env'
                    ? '.env.local (Environment)'
                    : 'None (Offline Fallback)'}
                </span>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="gov-assistant-gemini-key-input"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Gemini API Key
                </label>
                <div className="relative">
                  <input
                    id="gov-assistant-gemini-key-input"
                    type={showKey ? 'text' : 'password'}
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    placeholder={
                      keySource === 'env'
                        ? 'Using .env.local key (paste here to override)'
                        : 'Paste your Gemini API key'
                    }
                    autoComplete="off"
                    className="w-full pr-10 pl-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    aria-label={showKey ? 'Hide API key' : 'Show API key'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Stored locally in your browser (<code>gov_assistant_gemini_key</code>) with priority over{' '}
                  <code>.env.local</code>.
                </p>
              </div>

              {testResult && (
                <div
                  className={`rounded px-3.5 py-2.5 text-xs font-medium border flex items-start gap-2 ${
                    testResult.ok
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <span className="break-words">{testResult.message}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Key</span>
                </button>

                <button
                  type="submit"
                  disabled={testing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F294A] hover:bg-[#1A3B66] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  {testing && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{testing ? 'Testing...' : 'Save & Test'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
