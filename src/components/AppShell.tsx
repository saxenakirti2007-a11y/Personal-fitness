import React from "react";
import { BarChart3, BookOpen, CalendarDays, ClipboardList } from "lucide-react";
import { AppPage } from "../types/fitness";
import { TestControls } from "./TestControls";

interface AppShellProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  showNav: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}[] = [
  { id: "plan", label: "My Plan", icon: CalendarDays },
  { id: "library", label: "Exercise Library", icon: BookOpen },
  { id: "log", label: "Workout Log", icon: ClipboardList },
  { id: "progress", label: "Progress", icon: BarChart3 },
];

export function AppShell({
  currentPage,
  onNavigate,
  showNav,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-stone-canvas)] text-[var(--color-ink-primary)] pb-20 md:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-[var(--color-sage-700)] focus:text-white focus:font-medium focus:shadow-lg"
      >
        Skip to content
      </a>

      {/* Top Navigation Header (3-zone contract on desktop, compact wordmark on mobile) */}
      <header className="bg-[var(--color-stone-surface)] border-b border-[var(--color-stone-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          <a
            href="#main-content"
            onClick={(e) => {
              e.preventDefault();
              if (showNav) onNavigate("plan");
            }}
            className="font-[var(--font-display)] text-lg font-bold tracking-tight text-[var(--color-ink-primary)] whitespace-nowrap shrink-0"
          >
            Personal Fitness Planner
          </a>

          {showNav && (
            <>
              <nav
                aria-label="Primary navigation"
                className="hidden md:flex items-center gap-6"
              >
                {NAV_ITEMS.map((item) => {
                  const isActive = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={`min-h-[44px] px-1 py-2 text-base font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? "border-[var(--color-sage-600)] text-[var(--color-sage-700)]"
                          : "border-transparent text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)] hover:border-[var(--color-stone-border)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </nav>

              <div className="hidden md:flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate("log")}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--color-sage-600)] hover:bg-[var(--color-sage-700)] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  Log workout
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Main Page Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 focus:outline-none"
      >
        {children}
      </main>

      {/* Global Footer & Temporary Test Controls */}
      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 pb-8 pt-4">
        <div className="border-t border-[var(--color-stone-border)] pt-5">
          <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
            General fitness information for beginners. Not medical advice. Stop
            if you feel pain, dizziness or unwell, and check with a doctor if
            unsure.
          </p>
          <TestControls />
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      {showNav && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--color-stone-surface)]/95 backdrop-blur-md border-t border-[var(--color-stone-border)]"
        >
          <div className="grid grid-cols-4 h-16">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 text-xs font-medium transition-colors ${
                    isActive
                      ? "text-[var(--color-sage-700)] bg-[var(--color-sage-50)]/70"
                      : "text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)]"
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden={true} />
                  <span className="truncate max-w-full whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
