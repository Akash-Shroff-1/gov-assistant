import React, { useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileCheck2,
  ShieldCheck,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  getAllFieldsForScheme,
  getStepCompletionStatus,
} from '../data/schemes';
import { evaluateSchemeEligibility } from '../utils/eligibilityRules';
import ReceiptView from './ReceiptView';

const STEP_LABELS = [
  'Personal Details',
  'Scheme Details',
  'Bank & Documents',
  'Review & Receipt',
];

export default function SchemeFormView({
  scheme,
  currentStep,
  formData,
  highlightedFields,
  autoFilledFields,
  lastFilledFieldKey,
  lastFilledTick,
  activePromptFieldKey,
  activeLanguage,
  submittedReceipt,
  onStepChange,
  onFieldChange,
  onSubmitApplication,
  onBackHome,
}) {
  const fieldRefs = useRef({});
  const lastStepForScrollRef = useRef(currentStep);
  const lastFillTickForScrollRef = useRef(lastFilledTick);

  const activeStepObj = scheme?.steps?.find((s) => s.stepNumber === currentStep) || null;

  // Determine the currently active unfilled field on the visible step
  const activeFieldKey = useMemo(() => {
    if (!activeStepObj?.fields?.length) return null;
    const firstEmpty = activeStepObj.fields.find(
      (f) => String(formData?.[f.key] ?? '').trim().length === 0
    );
    if (firstEmpty) return firstEmpty.key;
    if (
      activePromptFieldKey &&
      activeStepObj.fields.some((f) => f.key === activePromptFieldKey)
    ) {
      return activePromptFieldKey;
    }
    return null;
  }, [activeStepObj, formData, activePromptFieldKey]);

  const isReceiptOpen = Boolean(submittedReceipt);

  // Scroll #scheme-form-top into view on step/receipt/scheme changes, then focus the first unfilled field
  useEffect(() => {
    const topEl = document.getElementById('scheme-form-top');
    if (topEl && typeof topEl.scrollIntoView === 'function') {
      topEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (isReceiptOpen || !activeFieldKey) return undefined;

    const timer = setTimeout(() => {
      const targetEl =
        fieldRefs.current[activeFieldKey] ||
        document.getElementById(`field-wrapper-${activeFieldKey}`);
      if (targetEl && typeof targetEl.scrollIntoView === 'function') {
        targetEl.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest',
        });
      }
    }, 250);

    return () => clearTimeout(timer);
    // Intentionally triggered on step, receipt, or scheme transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, isReceiptOpen, scheme?.id]);

  // Smoothly scroll newly voice-filled or newly active question fields into view
  useEffect(() => {
    if (lastStepForScrollRef.current !== currentStep) {
      lastStepForScrollRef.current = currentStep;
      lastFillTickForScrollRef.current = lastFilledTick;
      return undefined;
    }
    if (isReceiptOpen) return undefined;

    const fillJustHappened = lastFillTickForScrollRef.current !== lastFilledTick;
    lastFillTickForScrollRef.current = lastFilledTick;

    // Avoid yanking viewport focus while the user is actively typing in a form input
    const isTypingInFormField =
      typeof document !== 'undefined' &&
      document.activeElement?.id?.startsWith('field-');
    if (!fillJustHappened && isTypingInFormField) return undefined;

    const lastFilledOnCurrentStep = Boolean(
      lastFilledFieldKey &&
        activeStepObj?.fields?.some((f) => f.key === lastFilledFieldKey)
    );

    const targetKey =
      fillJustHappened && lastFilledOnCurrentStep
        ? lastFilledFieldKey
        : activeFieldKey || (lastFilledOnCurrentStep ? lastFilledFieldKey : null);

    if (!targetKey) return undefined;

    let timerId = null;
    const rafId = requestAnimationFrame(() => {
      timerId = setTimeout(() => {
        const el =
          fieldRefs.current[targetKey] ||
          document.getElementById(`field-wrapper-${targetKey}`);
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            inline: 'nearest',
          });
        }
      }, 60);
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
    };
  }, [
    lastFilledFieldKey,
    lastFilledTick,
    activeFieldKey,
    currentStep,
    isReceiptOpen,
    activeStepObj,
  ]);

  const completionByStep = getStepCompletionStatus(scheme, formData);
  const langInfo = SUPPORTED_LANGUAGES[activeLanguage] || SUPPORTED_LANGUAGES['en-IN'];

  // Printable Receipt View (once submitted or opened from Status)
  if (submittedReceipt) {
    return (
      <div id="scheme-form-top" className="scroll-mt-20 form-top-scroll-target">
        <ReceiptView
          scheme={scheme}
          submittedReceipt={submittedReceipt}
          onBackHome={onBackHome}
        />
      </div>
    );
  }

  const allSchemeFields = getAllFieldsForScheme(scheme);
  const filledFieldsCount = allSchemeFields.filter((f) => {
    const val = formData?.[f.key];
    return val !== undefined && val !== null && String(val).trim() !== '';
  }).length;
  const percentComplete =
    allSchemeFields.length > 0
      ? Math.round((filledFieldsCount / allSchemeFields.length) * 100)
      : 0;
  const eligibilityBadges = evaluateSchemeEligibility(scheme, formData);

  const allStepsComplete = [1, 2, 3].every((n) => completionByStep[n]?.complete);

  return (
    <div id="scheme-form-top" className="scroll-mt-20 form-top-scroll-target space-y-5 pb-6">
      {/* Top Breadcrumb & Scheme Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F294A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Schemes Directory</span>
        </button>

        <div className="text-xs font-semibold px-3 py-1 rounded-full bg-white border border-slate-200/80 text-[#0B1F3A] shadow-2xs">
          Scheme Code: <span className="font-mono font-bold">{scheme.prefix}</span> •{' '}
          {langInfo.nativeLabel}
        </div>
      </div>

      {/* Clean Rounded Multi-Step Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="bg-gradient-to-r from-[#0B1F3A] to-[#132E54] text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-[11px] text-amber-300 font-semibold uppercase tracking-wider">
              {scheme.department}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5">
              {scheme.name} — Online Application Form
            </h2>
          </div>
          <span className="text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-slate-100 self-start sm:self-center">
            Step {currentStep} of 4: {STEP_LABELS[currentStep - 1]}
          </span>
        </div>

        {/* 4-Step Sleek Rounded Progress Bar + Stepper */}
        <div className="bg-slate-50/70 border-b border-slate-200/80 px-5 sm:px-6 py-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-600">
              Application Progress ({filledFieldsCount} of {allSchemeFields.length} fields filled)
            </span>
            <div className="flex items-center gap-2.5">
              <div className="w-32 sm:w-40 h-2.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${percentComplete}%` }}
                />
              </div>
              <span className="text-xs font-bold text-emerald-700">
                {percentComplete}% Complete
              </span>
            </div>
          </div>

          <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {STEP_LABELS.map((label, idx) => {
              const stepNum = idx + 1;
              const isActive = currentStep === stepNum;
              const isDone =
                stepNum < 4 ? completionByStep[stepNum]?.complete : Boolean(submittedReceipt);

              return (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => onStepChange(stepNum)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white border-[#0F294A] text-[#0B1F3A] shadow-xs ring-2 ring-[#0F294A]/10'
                        : isDone
                        ? 'bg-emerald-50/90 border-emerald-300 text-emerald-900'
                        : 'bg-white border-slate-200/80 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isActive
                          ? 'bg-[#0F294A] text-white'
                          : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isDone && !isActive ? <Check className="w-3.5 h-3.5" /> : stepNum}
                    </span>
                    <span className="text-xs font-bold truncate">
                      {stepNum}. {label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Smart Live Eligibility Badges */}
        {eligibilityBadges.length > 0 && (
          <div className="bg-emerald-50/50 border-b border-emerald-200/80 px-6 py-2.5 flex flex-wrap items-center gap-2">
            {eligibilityBadges.map((badge) => (
              <span
                key={badge.id}
                className={`slide-in-badge inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${
                  badge.variant === 'info'
                    ? 'bg-sky-50 text-[#0B1F3A] border-sky-200'
                    : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                }`}
              >
                {badge.text}
              </span>
            ))}
          </div>
        )}

        {/* Step Content Body */}
        <div className="p-5 sm:p-6 space-y-6">
          {currentStep <= 3 && activeStepObj && (
            <>
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base sm:text-lg font-bold text-[#0B1F3A]">
                  Step {activeStepObj.stepNumber}: {activeStepObj.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">{activeStepObj.description}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeStepObj.fields.map((field) => {
                  const value = formData?.[field.key] ?? '';
                  const isHighlighted = Boolean(highlightedFields?.[field.key]);
                  const isAutoFilled = Boolean(autoFilledFields?.[field.key]) && value !== '';
                  const isCurrentlyAsked =
                    activeFieldKey === field.key || activePromptFieldKey === field.key;

                  return (
                    <div
                      key={field.key}
                      id={`field-wrapper-${field.key}`}
                      ref={(el) => {
                        fieldRefs.current[field.key] = el;
                      }}
                      className={`scroll-mt-20 scroll-mb-40 field-scroll-target rounded-2xl p-4 border transition-all ${
                        isHighlighted
                          ? 'autofill-highlight'
                          : isCurrentlyAsked
                          ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20'
                          : 'border-slate-200/80 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <label
                          htmlFor={`field-${field.key}`}
                          className="text-xs sm:text-sm font-semibold text-[#0B1F3A]"
                        >
                          {field.label}
                          {field.required && <span className="text-red-600 ml-1">*</span>}
                        </label>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isCurrentlyAsked && !isHighlighted && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                              Currently asking...
                            </span>
                          )}
                          {isAutoFilled && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <span>✓ Auto-filled by Gov Assistant</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {field.type === 'select' ? (
                        <select
                          id={`field-${field.key}`}
                          value={
                            field.options?.find(
                              (opt) => opt.toLowerCase() === String(value).toLowerCase()
                            ) || value
                          }
                          onChange={(e) => onFieldChange(field.key, e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15"
                        >
                          <option value="">-- Select {field.label} --</option>
                          {field.options?.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={`field-${field.key}`}
                          type={field.type || 'text'}
                          value={value}
                          placeholder={field.placeholder || ''}
                          onChange={(e) => onFieldChange(field.key, e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-medium focus:outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Step 3 Required Documents Preview */}
              {currentStep === 3 && (
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
                  <h4 className="text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-[#0F294A]" />
                    <span>Required Documents for {scheme.shortTitle}</span>
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-slate-700">
                    {scheme.requiredDocuments.map((doc) => (
                      <li key={doc} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {/* Step 4: Review & Submit */}
          {currentStep === 4 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-[#0B1F3A]">
                    Review Your Application Details
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Verify all auto-filled English values below. Say <strong>&ldquo;Confirm&rdquo;</strong> or click <strong>Confirm &amp; Submit Application</strong> to generate your Tracking ID.
                  </p>
                </div>
                {!allStepsComplete && (
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                    Some fields are still empty
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {scheme.steps.map((step) => (
                  <div
                    key={step.stepNumber}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-[#0B1F3A]">
                        {step.stepNumber}. {step.title}
                      </h4>
                      <button
                        type="button"
                        onClick={() => onStepChange(step.stepNumber)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F294A] hover:underline cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      {step.fields.map((field) => {
                        const val = formData?.[field.key];
                        return (
                          <div key={field.key} className="bg-white rounded-xl px-3.5 py-2.5 border border-slate-200/80">
                            <span className="text-xs text-slate-500 block">{field.label}</span>
                            <span
                              className={`font-semibold ${
                                val ? 'text-slate-900' : 'text-red-600 italic'
                              }`}
                            >
                              {val || 'Not provided yet'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-2.5">
                <h4 className="text-sm font-bold text-amber-900 flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-amber-700" />
                  <span>Required Documents Checklist ({scheme.shortTitle})</span>
                </h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-slate-800">
                  {scheme.requiredDocuments.map((doc) => (
                    <li key={doc} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-emerald-950">
                  <strong>Citizen Declaration:</strong> I confirm that the details entered above are
                  accurate to the best of my knowledge and I consent to submit this application
                  through the National Citizen Services Portal.
                </p>
              </div>
            </div>
          )}

          {/* Step Footer Controls */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                currentStep === 1 ? onBackHome() : onStepChange(Math.max(1, currentStep - 1))
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{currentStep === 1 ? 'Portal Home' : 'Previous Step'}</span>
            </button>

            {currentStep < 4 ? (
              <button
                type="button"
                onClick={() => onStepChange(Math.min(4, currentStep + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0F294A] hover:bg-[#1A3B66] text-white text-sm font-semibold cursor-pointer"
              >
                <span>{currentStep === 3 ? 'Proceed to Review' : 'Next Step'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSubmitApplication}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm &amp; Submit Application</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
