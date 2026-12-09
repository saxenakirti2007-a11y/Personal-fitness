import React from "react";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-8 flex flex-col items-center justify-center gap-3 text-center"
    >
      <Loader2
        className="w-7 h-7 animate-spin text-[var(--color-sage-600)]"
        aria-hidden="true"
      />
      <p className="text-base font-medium text-[var(--color-ink-primary)]">
        {label}
      </p>
      <div className="w-full max-w-md space-y-2.5 pt-2" aria-hidden="true">
        <div className="h-3 rounded bg-[var(--color-stone-subtle)] w-3/4 mx-auto" />
        <div className="h-3 rounded bg-[var(--color-stone-subtle)] w-1/2 mx-auto" />
      </div>
    </div>
  );
}

export function ErrorState({
  message = "We could not load this information right now. Please try again.",
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-6 sm:p-8 flex flex-col items-start gap-4"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="w-6 h-6 text-[var(--color-crimson-600)] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-ink-primary)]">
            Unable to load
          </h2>
          <p className="text-base text-[var(--color-ink-secondary)] mt-1">
            {message}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--color-sage-600)] hover:bg-[var(--color-sage-700)] text-white text-base font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
      >
        <RefreshCw className="w-4 h-4" aria-hidden="true" />
        <span>Try again</span>
      </button>
    </div>
  );
}

export function StatusNotice({
  type,
  message,
}: {
  type: "success" | "error";
  message: string;
}) {
  const isError = type === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`rounded-xl border px-4 py-3 flex items-start gap-3 text-base ${
        isError
          ? "bg-[var(--color-crimson-50)] border-[#E5B8B8] text-[var(--color-crimson-600)]"
          : "bg-[var(--color-sage-50)] border-[var(--color-sage-200)] text-[var(--color-sage-700)]"
      }`}
    >
      {isError ? (
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <span className="font-medium">{message}</span>
    </div>
  );
}
