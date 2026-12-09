import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface AccessibleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  variant?: "modal" | "drawer";
  children: React.ReactNode;
}

const FOCUSABLE_SELECTOR = [
  'a[href]:not([disabled])',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
].join(",");

export function AccessibleDialog({
  isOpen,
  onClose,
  title,
  variant = "modal",
  children,
}: AccessibleDialogProps) {
  const titleId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const timer = window.setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab") {
        const container = containerRef.current;
        if (!container) return;
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  if (variant === "drawer") {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/45 backdrop-blur-[2px]"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={containerRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className="w-full md:w-[460px] max-h-[88vh] md:max-h-full md:h-full bg-[var(--color-stone-surface)] border-t md:border-t-0 md:border-l border-[var(--color-stone-border)] rounded-t-3xl md:rounded-none flex flex-col shadow-xl"
        >
          <div className="md:hidden pt-3 pb-1 flex justify-center" aria-hidden="true">
            <span className="w-10 h-1.5 rounded-full bg-[var(--color-stone-border)]" />
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--color-stone-border)]">
            <h2
              id={titleId}
              className="text-xl font-semibold text-[var(--color-ink-primary)]"
            >
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--color-stone-border)] text-sm font-medium text-[var(--color-ink-primary)] hover:bg-[var(--color-stone-subtle)] transition-colors whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-5">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl shadow-xl"
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--color-stone-border)]">
          <h2
            id={titleId}
            className="text-xl font-semibold text-[var(--color-ink-primary)]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-ink-secondary)] hover:bg-[var(--color-stone-subtle)] hover:text-[var(--color-ink-primary)] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
