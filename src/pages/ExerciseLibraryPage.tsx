import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Lock, Search, X } from "lucide-react";
import { EQUIPMENT_LABELS } from "../data/exercises";
import { getExercises, getPreferences } from "../services/dataService";
import { Equipment, Exercise, Preferences } from "../types/fitness";
import { AccessibleDialog } from "../components/AccessibleDialog";
import { ErrorState, LoadingState } from "../components/PageState";

type EquipmentFilter = "all" | Equipment;

const FILTER_OPTIONS: { value: EquipmentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "none", label: EQUIPMENT_LABELS.none },
  { value: "dumbbells", label: EQUIPMENT_LABELS.dumbbells },
  { value: "band", label: EQUIPMENT_LABELS.band },
];

export function ExerciseLibraryPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilter>("all");
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    null
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [exList, prefs] = await Promise.all([
        getExercises(),
        getPreferences(),
      ]);
      setExercises(exList);
      setPreferences(prefs);
    } catch {
      setLoadError(
        "We could not load the exercise library right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      const matchesEquip =
        equipmentFilter === "all" || ex.equipment === equipmentFilter;
      const matchesQuery = !q || ex.name.toLowerCase().includes(q);
      return matchesEquip && matchesQuery;
    });
  }, [exercises, equipmentFilter, searchQuery]);

  const clearFilters = () => {
    setSearchQuery("");
    setEquipmentFilter("all");
  };

  if (loading) {
    return <LoadingState />;
  }

  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => void loadData()} />;
  }

  const userHasNoEquipment = preferences?.equipment === "none";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink-primary)] tracking-tight">
          Exercise Library
        </h1>
        <p className="mt-1 text-base text-[var(--color-ink-secondary)]">
          Browse all 14 beginner-friendly exercises and tap any card for
          step-by-step instructions.
        </p>
      </div>

      {/* Search and Equipment Filter Controls */}
      <div className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex-1 max-w-md">
            <label
              htmlFor="exercise-search"
              className="block text-sm font-medium text-[var(--color-ink-primary)] mb-1.5"
            >
              Search exercises
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[var(--color-ink-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="exercise-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by exercise name..."
                className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-canvas)] text-base text-[var(--color-ink-primary)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="min-h-[44px] min-w-[44px] absolute right-0 top-0 flex items-center justify-center text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <span
              id="equipment-filter-label"
              className="block text-sm font-medium text-[var(--color-ink-primary)]"
            >
              Equipment
            </span>
            <div
              role="group"
              aria-labelledby="equipment-filter-label"
              className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--color-stone-subtle)] border border-[var(--color-stone-border)]"
            >
              {FILTER_OPTIONS.map((opt) => {
                const active = equipmentFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setEquipmentFilter(opt.value)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-[var(--color-stone-surface)] text-[var(--color-ink-primary)] shadow-xs border border-[var(--color-stone-border)]"
                        : "text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Result count announced to screen readers */}
        <p
          role="status"
          aria-live="polite"
          className="text-sm text-[var(--color-ink-secondary)] tabular-nums"
        >
          Showing {filteredExercises.length}{" "}
          {filteredExercises.length === 1 ? "exercise" : "exercises"}
        </p>
      </div>

      {/* Empty State or Card Grid */}
      {filteredExercises.length === 0 ? (
        <div className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-8 text-center space-y-4">
          <p className="text-base font-medium text-[var(--color-ink-primary)]">
            No exercises match your search.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--color-sage-600)] hover:bg-[var(--color-sage-700)] text-white text-base font-medium transition-colors whitespace-nowrap shrink-0"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExercises.map((ex) => {
            const needsEquipment = ex.equipment !== "none";
            const isLockedOutOfPlan = userHasNoEquipment && needsEquipment;

            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedExercise(ex)}
                className={`text-left rounded-2xl border p-5 flex flex-col justify-between gap-3 transition-colors min-h-[140px] ${
                  isLockedOutOfPlan
                    ? "bg-[var(--color-stone-subtle)]/70 border-[var(--color-stone-border)] opacity-75 hover:opacity-95"
                    : "bg-[var(--color-stone-surface)] border-[var(--color-stone-border)] hover:border-[var(--color-sage-600)]"
                }`}
              >
                <div className="space-y-2 w-full">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold text-[var(--color-ink-primary)]">
                      {ex.name}
                    </h2>
                    <span className="text-xs font-medium text-[var(--color-ink-secondary)] border border-[var(--color-stone-border)] bg-[var(--color-stone-canvas)] px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                      {EQUIPMENT_LABELS[ex.equipment]}
                    </span>
                  </div>

                  <p className="text-sm text-[var(--color-ink-secondary)] line-clamp-2">
                    {ex.instructions[0]}
                  </p>
                </div>

                <div className="pt-2 border-t border-[var(--color-stone-border)] w-full flex items-center justify-between gap-2 text-sm">
                  {isLockedOutOfPlan ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--color-ink-secondary)] font-medium">
                      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Not in your plan: needs equipment</span>
                    </span>
                  ) : (
                    <span className="text-[var(--color-sage-700)] font-medium">
                      View 4 steps
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Responsive Slide-over Side Panel (desktop) / Bottom Sheet (mobile) */}
      <AccessibleDialog
        isOpen={Boolean(selectedExercise)}
        onClose={() => setSelectedExercise(null)}
        title={selectedExercise?.name ?? "Exercise details"}
        variant="drawer"
      >
        {selectedExercise && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--color-ink-secondary)]">
              <span className="font-medium text-[var(--color-ink-primary)]">
                Equipment:
              </span>
              <span>{EQUIPMENT_LABELS[selectedExercise.equipment]}</span>
              {userHasNoEquipment && selectedExercise.equipment !== "none" && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Not in your plan: needs equipment</span>
                </>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-semibold text-[var(--color-ink-primary)]">
                How to do it
              </h3>
              <ol className="space-y-3">
                {selectedExercise.instructions.map((step, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--color-stone-canvas)] border border-[var(--color-stone-border)]"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[var(--color-sage-50)] border border-[var(--color-sage-200)] text-[var(--color-sage-700)] text-sm font-semibold flex items-center justify-center shrink-0 tabular-nums">
                      {index + 1}
                    </span>
                    <span className="text-base text-[var(--color-ink-primary)] leading-relaxed">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </AccessibleDialog>
    </div>
  );
}
