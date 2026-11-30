import React from 'react';
import { ArrowLeft, CheckCircle2, ClipboardCheck, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getAllFieldsForScheme } from '../data/schemes';
import { AshokaEmblemIcon } from './PortalHeader';

export default function ReceiptView({ scheme, submittedReceipt, onBackHome }) {
  if (!submittedReceipt) return null;

  const allFields = getAllFieldsForScheme(scheme);
  const docs = submittedReceipt.requiredDocuments || scheme?.requiredDocuments || [];
  const applicantName = submittedReceipt.formData?.fullName || 'Citizen';
  const formattedDate = new Date(submittedReceipt.submittedAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const qrPayload = `Gov Assistant Receipt | ID: ${submittedReceipt.trackingId} | Scheme: ${submittedReceipt.schemeName} | Applicant: ${applicantName} | Status: Submitted | Date: ${formattedDate}`;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F294A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portal Home</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0F294A] hover:bg-[#1A3B66] text-white text-sm font-semibold cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Print Receipt</span>
        </button>
      </div>

      {/* Official Printable Acknowledgement Receipt */}
      <article className="print-only-container bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="grid grid-cols-3 h-1.5 w-full">
          <div className="bg-[#FF9933]" />
          <div className="bg-white" />
          <div className="bg-[#138808]" />
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Receipt Header with Tracking ID + Scannable QR Code */}
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <AshokaEmblemIcon className="w-12 h-12 shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-widest font-bold text-slate-500">
                  Government of India • National Citizen Services Portal
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B1F3A]">
                  Official Application Acknowledgement Receipt
                </h2>
                <p className="text-sm text-slate-600">
                  {submittedReceipt.schemeName} ({scheme?.department || 'Central Welfare Portal'})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 self-start lg:self-auto">
              <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-3 text-left sm:text-right">
                <p className="text-[11px] uppercase tracking-wider font-bold text-emerald-800">
                  Tracking ID
                </p>
                <p className="font-mono text-xl font-extrabold text-slate-900">
                  {submittedReceipt.trackingId}
                </p>
              </div>

              <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-2.5">
                <QRCodeSVG
                  value={qrPayload}
                  size={104}
                  bgColor="#FFFFFF"
                  fgColor="#0B1F3A"
                  level="M"
                  includeMargin={true}
                />
                <span className="mt-1 text-[10px] font-semibold text-slate-600">
                  Scan to verify Tracking ID
                </span>
              </div>
            </div>
          </div>

          {/* Meta Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-200/80 text-sm">
            <div>
              <p className="text-xs text-slate-500">Application Status</p>
              <p className="font-bold text-emerald-700 flex items-center gap-1.5 mt-0.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{submittedReceipt.status}</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Submission Timestamp</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {new Date(submittedReceipt.submittedAt).toLocaleString('en-IN', {
                  dateStyle: 'long',
                  timeStyle: 'short',
                })}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Submission Channel</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                Gov Assistant Voice Portal (gov.in)
              </p>
            </div>
          </div>

          {/* Submitted Citizen Details */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-[#0B1F3A] border-b border-slate-200 pb-2">
              Submitted Application Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {allFields.map((field) => (
                <div
                  key={field.key}
                  className="flex justify-between sm:block border-b border-slate-100 pb-2"
                >
                  <span className="text-xs text-slate-500 block">{field.label}</span>
                  <span className="font-semibold text-slate-900">
                    {submittedReceipt.formData?.[field.key] || '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Required Document Checklist */}
          <div className="space-y-3 bg-amber-50/70 border border-amber-200 rounded-xl p-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-amber-700" />
              <span>Required Document Checklist (Keep Original Copies Ready for Verification)</span>
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-800">
              {docs.map((doc) => (
                <li key={doc} className="flex items-center gap-2">
                  <span className="inline-block w-4 h-4 rounded-md border border-slate-400 bg-white shrink-0" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
            <span>
              Digitally generated acknowledgement by National Citizen Services Portal (Gov Assistant).
            </span>
            <span className="font-mono">REF: {submittedReceipt.trackingId}</span>
          </div>
        </div>
      </article>
    </div>
  );
}
