import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Globe,
  Loader2,
  Mic,
  Pause,
  Play,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, normalizeLanguageCode } from '../data/schemes';

const STATE_META = {
  listening: {
    label: 'LISTENING',
    hint: 'Tap to interrupt',
    dotClass: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse',
    labelClass: 'text-emerald-300',
    orbClass:
      'bg-gradient-to-br from-emerald-400 to-emerald-600 border border-emerald-200/80 text-white shadow-[0_0_24px_rgba(16,185,129,0.55)] ring-4 ring-emerald-400/20 hover:brightness-110',
  },
  thinking: {
    label: 'THINKING',
    hint: 'Tap to interrupt',
    dotClass: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-pulse',
    labelClass: 'text-amber-300',
    orbClass:
      'bg-amber-500/25 border border-amber-400 text-amber-200 shadow-[0_0_22px_rgba(245,158,11,0.5)] ring-4 ring-amber-400/20 hover:bg-amber-500/35',
  },
  speaking: {
    label: 'SPEAKING',
    hint: 'Tap to interrupt',
    dotClass: 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)] animate-pulse',
    labelClass: 'text-sky-300',
    orbClass:
      'bg-gradient-to-br from-sky-400 to-blue-600 border border-sky-200/80 text-white shadow-[0_0_24px_rgba(56,189,248,0.55)] ring-4 ring-sky-400/20 hover:brightness-110',
  },
  paused: {
    label: 'PAUSED',
    hint: 'Tap to start',
    dotClass: 'bg-slate-400',
    labelClass: 'text-slate-400',
    orbClass:
      'bg-slate-800/90 border border-slate-500/70 text-slate-200 ring-2 ring-white/10 hover:bg-slate-700/90',
  },
};

function renderOrbInner(voiceState) {
  if (voiceState === 'listening') {
    return (
      <>
        <span className="absolute -inset-1 rounded-full border border-emerald-300/45 animate-ping pointer-events-none" />
        <div className="relative flex items-end gap-0.5 h-4" aria-hidden="true">
          <span className="w-[3px] h-2.5 bg-white rounded-full eq-bar-1" />
          <span className="w-[3px] h-4 bg-white rounded-full eq-bar-2" />
          <span className="w-[3px] h-3 bg-white rounded-full eq-bar-3" />
          <span className="w-[3px] h-4 bg-white rounded-full eq-bar-4" />
          <span className="w-[3px] h-2 bg-white rounded-full eq-bar-5" />
        </div>
      </>
    );
  }

  if (voiceState === 'thinking') {
    return <Loader2 className="w-5 h-5 animate-spin text-amber-300" />;
  }

  if (voiceState === 'speaking') {
    return (
      <div className="relative flex items-end gap-0.5 h-4" aria-hidden="true">
        <span className="w-[3px] h-2 bg-white rounded-full eq-bar-2" />
        <span className="w-[3px] h-4 bg-white rounded-full eq-bar-1" />
        <span className="w-[3px] h-4 bg-white rounded-full eq-bar-4" />
        <span className="w-[3px] h-3 bg-white rounded-full eq-bar-3" />
        <span className="w-[3px] h-2 bg-white rounded-full eq-bar-5" />
      </div>
    );
  }

  return <Mic className="w-4.5 h-4.5" />;
}

export default function VoiceWidget({
  voiceState,
  activeLanguage,
  stepPillText,
  userCaption,
  assistantCaption,
  lastTransformation,
  onRecoverMic,
  onTogglePause,
  onCycleLanguage,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const normalizedLang = normalizeLanguageCode(activeLanguage);
  const langInfo = SUPPORTED_LANGUAGES[normalizedLang] || SUPPORTED_LANGUAGES['en-IN'];
  const stateMeta = STATE_META[voiceState] || STATE_META.paused;
  const visibleUpdates = (lastTransformation?.normalizedUpdates || []).slice(0, 2);
  const displayCaption = assistantCaption || stepPillText || 'Tap mic to speak';

  const transformationToast = lastTransformation && visibleUpdates.length > 0 && (
    <div
      role="status"
      aria-live="polite"
      className="slide-up-pill absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap max-w-[calc(100vw-2.5rem)] rounded-full bg-[#0B1F3A]/95 backdrop-blur-xl text-white border border-white/15 shadow-[0_8px_22px_rgba(11,31,58,0.4)] px-3 py-1 flex items-center gap-1.5 text-[11px] pointer-events-none"
    >
      <span className="text-slate-300 truncate max-w-[120px] sm:max-w-[180px]">
        &ldquo;{lastTransformation.rawTranscript}&rdquo;
      </span>
      <ArrowRight className="w-3 h-3 text-emerald-400 shrink-0" />
      <span className="font-semibold text-emerald-300 truncate max-w-[160px] sm:max-w-[240px]">
        {visibleUpdates.map((item, idx) => (
          <span key={item.label}>
            {idx > 0 ? ' • ' : ''}
            {item.label}: {item.value}
          </span>
        ))}
      </span>
    </div>
  );

  if (collapsed) {
    return (
      <aside
        aria-label="Gov Assistant"
        className="no-print print:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40"
      >
        <div className="relative flex items-center gap-2 bg-[#09182E]/90 backdrop-blur-2xl text-white rounded-full border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_14px_35px_rgba(8,23,46,0.42)] px-2.5 py-1.5">
          {transformationToast}

          <button
            type="button"
            onClick={onRecoverMic}
            title={`${stateMeta.label} • ${stateMeta.hint}`}
            aria-label={`Voice state: ${stateMeta.label}. ${stateMeta.hint}.`}
            className={`relative w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-95 ${stateMeta.orbClass}`}
          >
            {renderOrbInner(voiceState)}
            <span className="sr-only">{stateMeta.label}</span>
          </button>

          <div className="flex items-center gap-1.5 pr-0.5">
            <span className={`w-2 h-2 rounded-full shrink-0 ${stateMeta.dotClass}`} />
            <span className={`text-[10px] font-bold tracking-wider uppercase ${stateMeta.labelClass}`}>
              {stateMeta.label}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Expand voice dock"
            aria-label="Expand voice dock"
            className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/10 rounded-full h-7 w-7 text-slate-200 transition-colors cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Gov Assistant"
      className="no-print print:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl"
    >
      <div className="relative rounded-full bg-[#09182E]/90 backdrop-blur-2xl text-white border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_14px_35px_rgba(8,23,46,0.42)] px-3.5 py-2">
        {transformationToast}

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          {/* Left Column — Pulsing Status Dot + Single-Line Truncated Caption */}
          <div className="min-w-0 flex items-center gap-2 pl-1">
            <span className={`w-2 h-2 rounded-full shrink-0 ${stateMeta.dotClass}`} />
            <p
              title={displayCaption}
              className="text-xs sm:text-[13px] text-slate-100 font-medium truncate"
            >
              {displayCaption}
            </p>
          </div>

          {/* Center Column — Compact Centered Mic Orb */}
          <div className="flex items-center justify-center shrink-0">
            <button
              type="button"
              onClick={onRecoverMic}
              title={`${stateMeta.label} — ${stateMeta.hint}`}
              aria-label={`Voice state: ${stateMeta.label}. ${stateMeta.hint}.`}
              className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 ${stateMeta.orbClass}`}
            >
              {renderOrbInner(voiceState)}
              <span className="sr-only">{stateMeta.label}</span>
            </button>
          </div>

          {/* Right Column — Live User Speech + Compact Pill Controls */}
          <div className="min-w-0 flex items-center justify-end gap-1.5">
            {userCaption && (
              <p
                title={userCaption}
                className="hidden sm:block text-xs text-emerald-300 italic truncate max-w-[130px] mr-1"
              >
                &ldquo;{userCaption}&rdquo;
              </p>
            )}

            <button
              type="button"
              onClick={onCycleLanguage}
              title={`Switch voice language (${langInfo.label})`}
              aria-label={`Switch voice language, current ${langInfo.label}`}
              className="inline-flex items-center justify-center gap-1 bg-white/10 hover:bg-white/20 border border-white/10 rounded-full h-8 px-2.5 text-[11px] font-semibold text-emerald-200 transition-colors cursor-pointer shrink-0"
            >
              <Globe className="w-3 h-3 shrink-0" />
              <span>{langInfo.shortCode}</span>
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              title={voiceState === 'paused' ? 'Resume listening' : 'Pause voice'}
              aria-label={voiceState === 'paused' ? 'Resume listening' : 'Pause voice'}
              className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/10 rounded-full w-8 h-8 transition-colors cursor-pointer shrink-0"
            >
              {voiceState === 'paused' ? (
                <Play className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-amber-300" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Minimize voice dock"
              aria-label="Minimize voice dock"
              className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/10 rounded-full w-8 h-8 text-slate-300 transition-colors cursor-pointer shrink-0"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
