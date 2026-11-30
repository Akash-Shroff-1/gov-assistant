import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, FileCheck2, Search } from 'lucide-react';

export default function StatusView({
  applications,
  lookupQuery,
  lookupResult,
  onLookupTrackingId,
  onOpenReceipt,
  onBackHome,
}) {
  const [inputId, setInputId] = useState(lookupQuery || '');

  useEffect(() => {
    if (lookupQuery) {
      setInputId(lookupQuery);
    }
  }, [lookupQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputId.trim()) return;
    onLookupTrackingId(inputId.trim().toUpperCase());
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4985] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portal Home</span>
        </button>
      </div>

      <div className="bg-white rounded-md border border-slate-300 border-t-[3px] border-t-[#138808] p-5 space-y-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F2C59]">Check Application Status</h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Look up any submitted application stored locally by its official Tracking ID.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              placeholder="Enter Tracking ID (e.g., PMVL-2026-4829)"
              className="w-full pl-10 pr-4 py-2.5 rounded border border-slate-400 font-mono text-sm uppercase focus:outline-none focus:border-[#1B4985] focus:ring-2 focus:ring-[#1B4985]/20"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded bg-[#1B4985] hover:bg-[#133663] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Check Status
          </button>
        </form>

        {lookupResult && (
          <div className="rounded border border-emerald-300 bg-emerald-50/80 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#138808]" />
                <span className="font-mono text-lg font-bold text-slate-900">
                  {lookupResult.trackingId}
                </span>
              </div>
              <span className="px-3 py-1 rounded text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                {lookupResult.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm pt-1">
              <div>
                <p className="text-xs text-slate-500">Scheme Name</p>
                <p className="font-semibold text-slate-900">{lookupResult.schemeName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Applicant</p>
                <p className="font-semibold text-slate-900">
                  {lookupResult.formData?.fullName || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Submitted On</p>
                <p className="font-semibold text-slate-900">
                  {new Date(lookupResult.submittedAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenReceipt(lookupResult)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#1B4985] hover:bg-[#133663] text-white text-sm font-semibold cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Open Printable Receipt</span>
              </button>
            </div>
          </div>
        )}

        {lookupResult === null && lookupQuery && (
          <div className="rounded border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            No application record matches Tracking ID{' '}
            <span className="font-mono font-bold">{lookupQuery}</span>.
          </div>
        )}
      </div>

      {/* All Saved Applications List */}
      <div className="bg-white rounded-md border border-slate-300 p-5 space-y-4">
        <h3 className="text-lg font-bold text-[#0F2C59] flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#1B4985]" />
          <span>Submitted Applications Registry ({applications.length})</span>
        </h3>

        {applications.length === 0 ? (
          <p className="text-sm text-slate-500">No submitted applications saved yet.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {applications.map((app) => (
              <div
                key={app.trackingId}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{app.trackingId}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#EEF4FB] text-[#1B4985] border border-[#C6D6E8]">
                      {app.schemeName}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Applicant: <strong>{app.formData?.fullName || '—'}</strong> • Status:{' '}
                    <span className="text-[#138808] font-medium">{app.status}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInputId(app.trackingId);
                      onLookupTrackingId(app.trackingId);
                    }}
                    className="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Select
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(app)}
                    className="px-3 py-1.5 rounded bg-[#1B4985] text-white text-xs font-semibold hover:bg-[#133663] cursor-pointer"
                  >
                    View Receipt
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
