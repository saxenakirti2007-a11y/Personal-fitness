import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  getSimulateErrorNext,
  setSimulateErrorNext,
  subscribeSimulateErrorNext,
} from "../services/dataService";

export function TestControls() {
  const [isOpen, setIsOpen] = useState(false);
  const [simulateError, setSimulateError] = useState(getSimulateErrorNext);

  useEffect(() => {
    return subscribeSimulateErrorNext((val) => {
      setSimulateError(val);
    });
  }, []);

  return (
    <section
      aria-label="Test controls"
      className="mt-6 border border-[var(--color-stone-border)] rounded-xl bg-[var(--color-stone-surface)] overflow-hidden"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between text-sm font-medium text-[var(--color-ink-secondary)] hover:bg-[var(--color-stone-subtle)] transition-colors"
      >
        <span>Test controls</span>
        {isOpen ? (
          <ChevronUp className="w-4 h-4" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-4 h-4" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="px-4 py-3 border-t border-[var(--color-stone-border)] bg-[var(--color-stone-canvas)] flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="simulate-error-switch"
            className="text-sm text-[var(--color-ink-primary)] cursor-pointer select-none"
          >
            Simulate error on next save/load
          </label>
          <button
            id="simulate-error-switch"
            type="button"
            role="switch"
            aria-checked={simulateError}
            onClick={() => setSimulateErrorNext(!simulateError)}
            className={`min-h-[44px] min-w-[68px] px-3 py-1.5 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              simulateError
                ? "bg-[var(--color-crimson-50)] border-[#E5B8B8] text-[var(--color-crimson-600)]"
                : "bg-[var(--color-stone-surface)] border-[var(--color-stone-border)] text-[var(--color-ink-secondary)]"
            }`}
          >
            {simulateError ? "On" : "Off"}
          </button>
        </div>
      )}
    </section>
  );
}
