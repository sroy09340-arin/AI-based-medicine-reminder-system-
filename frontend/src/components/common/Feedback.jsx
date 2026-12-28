import React from 'react';
import { AlertCircle, Info, Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-[#5C6675]">
      <Loader2 className="h-8 w-8 animate-spin text-[#0F888D]" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F9]">
        {inner}
      </div>
    );
  }
  return inner;
}

export function ErrorBanner({ message, onRetry, className = '' }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={`animate-fade-in flex flex-col gap-2 rounded-lg border border-dashed border-[#C0392B] bg-[#FBEAEA] px-4 py-3 text-sm text-[#9E2D20] sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 cursor-pointer self-start rounded-md border border-[#C0392B] bg-white px-3 py-1.5 text-xs font-semibold text-[#C0392B] hover:bg-[#FBEAEA] sm:self-auto"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function PreviewNotice({ message, className = '' }) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-lg border border-[#0F888D]/25 bg-[#E6F4F4] px-4 py-2.5 text-xs text-[#0B5A5D] ${className}`}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F4F4] text-[#0F888D]">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#1B365D]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[#5C6675]">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function FormField({ label, htmlFor, error, hint, required = false, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-semibold text-[#1B365D]">
          {label}
          {required && <span className="ml-0.5 text-[#C0392B]">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-[#C0392B]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[#5C6675]">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputClass = (hasError = false) =>
  `min-h-[44px] w-full rounded-lg border bg-white px-3.5 text-sm text-[#222222] placeholder:text-[#8A94A6] transition focus:border-[#0F888D] focus:ring-2 focus:ring-[#0F888D]/15 focus:outline-none ${
    hasError ? 'border-[#C0392B] bg-[#FFF9F9]' : 'border-[#CBD5E1]'
  }`;
