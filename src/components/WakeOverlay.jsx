import React from 'react';
import { Mic, Volume2 } from 'lucide-react';

export default function WakeOverlay({ onWake }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onWake}
      onKeyDown={(e) => {
        if (e.code === 'Space' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onWake();
        }
      }}
      className="no-print fixed inset-0 z-50 bg-[#071224]/92 backdrop-blur-sm flex items-center justify-center p-6 cursor-pointer"
    >
      <div className="max-w-xl w-full rounded-3xl bg-[#0B1F3A] border-2 border-amber-400 shadow-2xl overflow-hidden text-center text-white">
        <div className="grid grid-cols-3 h-2 w-full">
          <div className="bg-[#FF9933]" />
          <div className="bg-white" />
          <div className="bg-[#138808]" />
        </div>

        <div className="p-8 sm:p-10 space-y-6">
          <div className="relative mx-auto w-24 h-24 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center shadow-[0_0_35px_rgba(16,185,129,0.45)]">
            <span className="absolute inset-0 rounded-full border-2 border-emerald-400/50 animate-ping" />
            <Mic className="w-11 h-11 text-emerald-300" />
          </div>

          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Volume2 className="w-3.5 h-3.5" />
              <span>Gov Assistant • Hands-Free Citizen Co-Pilot</span>
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug">
              Tap anywhere or press Space once to wake Gov Assistant
            </h2>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              Unlocks voice input &amp; spoken guidance. After this single tap, you can apply for
              government schemes completely hands-free.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-amber-200">
            <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15">
              English
            </span>
            <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15">
              हिंदी (Hindi)
            </span>
            <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15">
              मराठी (Marathi)
            </span>
            <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15">
              भोजपुरी (Bhojpuri)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
