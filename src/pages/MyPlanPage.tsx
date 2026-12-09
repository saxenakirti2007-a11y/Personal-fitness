import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Coffee,
  Dumbbell,
  Edit3,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  EQUIPMENT_LABELS,
  GOAL_LABELS,
  WEEKDAY_NAMES,
} from "../data/exercises";
import {
  DataServiceError,
  getExercises,
  getPreferences,
  getWorkoutSuggestion,
  savePlan,
  savePreferences,
} from "../services/dataService";
import {
  Equipment,
  Exercise,
  Goal,
  PlanDay,
  PlanItem,
  Preferences,
  WorkoutSuggestionResult,
} from "../types/fitness";
import { getTodayWeekdayIndex } from "../utils/dateUtils";
import {
  createDefaultPlanItem,
  getAllowedExercises,
  getGoalDefaults,
  isTimedExercise,
} from "../utils/generatePlan";
import { AccessibleDialog } from "../components/AccessibleDialog";
import { ErrorState, LoadingState, StatusNotice } from "../components/PageState";
import { PreferencesForm } from "../components/PreferencesForm";

interface MyPlanPageProps {
  onLogExercise: (exerciseId: string) => void;
  onDirtyChange: (isDirty: boolean) => void;
  initialNotice?: string | null;
  onClearInitialNotice?: () => void;
}

interface DraftPlanItem {
  exercise_id: string;
  mode: "reps" | "duration";
  value: string;
}

interface DraftPlanDay {
  day: number;
  type: "rest" | "workout";
  items: DraftPlanItem[];
}

function toDraftPlan(plan: PlanDay[]): DraftPlanDay[] {
  return plan.map((day) => ({
    day: day.day,
    type: day.type,
    items: day.items.map((item) => {
      if (item.duration_seconds !== undefined && item.reps === undefined) {
        return {
          exercise_id: item.exercise_id,
          mode: "duration",
          value: String(item.duration_seconds),
        };
      }
      return {
        exercise_id: item.exercise_id,
        mode: "reps",
        value: String(item.reps ?? 10),
      };
    }),
  }));
}

function validateWholeNumberInRange(
  raw: string,
  min: number,
  max: number,
  label: string
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return `${label} is required.`;
  }
  if (!/^\d+$/.test(trimmed)) {
    return `Enter a whole number from ${min} to ${max}.`;
  }
  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < min || num > max) {
    return `Enter a whole number from ${min} to ${max}.`;
  }
  return null;
}

export function MyPlanPage({
  onLogExercise,
  onDirtyChange,
  initialNotice = null,
  onClearInitialNotice,
}: MyPlanPageProps) {
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(initialNotice ? { type: "success", message: initialNotice } : null);

  // Suggestion banner state
  const [suggestion, setSuggestion] = useState<WorkoutSuggestionResult | null>(
    null
  );
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);

  // Edit plan state
  const [isEditingPlan, setIsEditingPlan] = useState(false);
  const [draftPlan, setDraftPlan] = useState<DraftPlanDay[]>([]);
  const [dayMessages, setDayMessages] = useState<Record<number, string>>({});
  const [addSelections, setAddSelections] = useState<Record<number, string>>({});
  const [savingPlan, setSavingPlan] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  // Edit preferences modal & replace confirmation
  const [isEditingPrefs, setIsEditingPrefs] = useState(false);
  const [pendingPrefs, setPendingPrefs] = useState<{
    goal: Goal;
    days: number[];
    equipment: Equipment;
  } | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSaveError, setPrefsSaveError] = useState<string | null>(null);

  const todayIdx = getTodayWeekdayIndex();

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [prefs, exList] = await Promise.all([
        getPreferences(),
        getExercises(),
      ]);
      setPreferences(prefs);
      setExercises(exList);
    } catch {
      setLoadError("We could not load your weekly plan. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (initialNotice) {
      setNotice({ type: "success", message: initialNotice });
      onClearInitialNotice?.();
    }
  }, [initialNotice, onClearInitialNotice]);

  useEffect(() => {
    onDirtyChange(isEditingPlan);
    return () => onDirtyChange(false);
  }, [isEditingPlan, onDirtyChange]);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((ex) => [ex.id, ex])),
    [exercises]
  );

  const allowedExercises = useMemo(() => {
    if (!preferences) return [];
    return getAllowedExercises(preferences.equipment, exercises);
  }, [preferences, exercises]);

  const handleGetSuggestion = async () => {
    if (!preferences) return;
    setLoadingSuggestion(true);
    setSuggestionError(null);
    try {
      const todayDay = preferences.plan.find((d) => d.day === todayIdx);
      const exerciseIds =
        todayDay && todayDay.type === "workout"
          ? todayDay.items.map((item) => item.exercise_id)
          : [];
      const result = await getWorkoutSuggestion({
        goal: preferences.goal,
        equipment: preferences.equipment,
        exercise_ids: exerciseIds,
      });
      setSuggestion(result);
    } catch {
      setSuggestionError(
        "Could not get a suggestion right now. Please try again."
      );
    } finally {
      setLoadingSuggestion(false);
    }
  };

  const startEditingPlan = () => {
    if (!preferences) return;
    const draft = toDraftPlan(preferences.plan);
    setDraftPlan(draft);
    const defaultAddId = allowedExercises[0]?.id ?? "";
    const nextAdds: Record<number, string> = {};
    for (let i = 0; i < 7; i++) {
      nextAdds[i] = defaultAddId;
    }
    setAddSelections(nextAdds);
    setDayMessages({});
    setShowValidationErrors(false);
    setNotice(null);
    setIsEditingPlan(true);
  };

  const cancelEditingPlan = () => {
    setIsEditingPlan(false);
    setDraftPlan([]);
    setDayMessages({});
    setShowValidationErrors(false);
  };

  const toggleDayType = (dayIndex: number) => {
    if (!preferences) return;
    setDayMessages((prev) => {
      const copy = { ...prev };
      delete copy[dayIndex];
      return copy;
    });

    const target = draftPlan.find((d) => d.day === dayIndex);
    if (!target) return;

    const workoutDayCount = draftPlan.filter((d) => d.type === "workout").length;

    if (target.type === "workout") {
      if (workoutDayCount <= 1) {
        setDayMessages((prev) => ({
          ...prev,
          [dayIndex]: "Your plan must have at least 1 workout day.",
        }));
        return;
      }
      setDraftPlan((prev) =>
        prev.map((d) =>
          d.day === dayIndex ? { ...d, type: "rest", items: [] } : d
        )
      );
    } else {
      if (workoutDayCount >= 5) {
        setDayMessages((prev) => ({
          ...prev,
          [dayIndex]:
            "Your plan can have at most 5 workout days so you get at least 2 rest days.",
        }));
        return;
      }
      const firstAllowed = allowedExercises[0];
      const defaultItem = firstAllowed
        ? createDefaultPlanItem(firstAllowed.id, preferences.goal)
        : { exercise_id: "bodyweight-squat", reps: 10 };
      const draftItem: DraftPlanItem =
        defaultItem.duration_seconds !== undefined
          ? {
              exercise_id: defaultItem.exercise_id,
              mode: "duration",
              value: String(defaultItem.duration_seconds),
            }
          : {
              exercise_id: defaultItem.exercise_id,
              mode: "reps",
              value: String(defaultItem.reps ?? 10),
            };
      setDraftPlan((prev) =>
        prev.map((d) =>
          d.day === dayIndex ? { ...d, type: "workout", items: [draftItem] } : d
        )
      );
    }
  };

  const swapExercise = (dayIndex: number, itemIndex: number, newId: string) => {
    if (!preferences) return;
    const defaults = getGoalDefaults(preferences.goal);
    setDraftPlan((prev) =>
      prev.map((d) => {
        if (d.day !== dayIndex) return d;
        const nextItems = d.items.map((item, idx) => {
          if (idx !== itemIndex) return item;
          const nextMode: "reps" | "duration" = isTimedExercise(newId)
            ? "duration"
            : "reps";
          const nextValue =
            nextMode === item.mode
              ? item.value
              : String(
                  nextMode === "duration"
                    ? defaults.duration_seconds
                    : defaults.reps
                );
          return {
            exercise_id: newId,
            mode: nextMode,
            value: nextValue,
          };
        });
        return { ...d, items: nextItems };
      })
    );
  };

  const updateItemValue = (dayIndex: number, itemIndex: number, val: string) => {
    setDraftPlan((prev) =>
      prev.map((d) => {
        if (d.day !== dayIndex) return d;
        return {
          ...d,
          items: d.items.map((item, idx) =>
            idx === itemIndex ? { ...item, value: val } : item
          ),
        };
      })
    );
  };

  const removeExercise = (dayIndex: number, itemIndex: number) => {
    const dayObj = draftPlan.find((d) => d.day === dayIndex);
    if (!dayObj) return;
    if (dayObj.items.length <= 1) {
      setDayMessages((prev) => ({
        ...prev,
        [dayIndex]: "Keep at least 1 exercise on a workout day.",
      }));
      return;
    }
    setDayMessages((prev) => {
      const copy = { ...prev };
      delete copy[dayIndex];
      return copy;
    });
    setDraftPlan((prev) =>
      prev.map((d) =>
        d.day === dayIndex
          ? { ...d, items: d.items.filter((_, idx) => idx !== itemIndex) }
          : d
      )
    );
  };

  const addExerciseToDay = (dayIndex: number) => {
    if (!preferences) return;
    const dayObj = draftPlan.find((d) => d.day === dayIndex);
    if (!dayObj) return;
    if (dayObj.items.length >= 6) {
      setDayMessages((prev) => ({
        ...prev,
        [dayIndex]: "A workout day can have at most 6 exercises.",
      }));
      return;
    }
    const chosenId = addSelections[dayIndex] || allowedExercises[0]?.id;
    if (!chosenId) return;

    const item = createDefaultPlanItem(chosenId, preferences.goal);
    const draftItem: DraftPlanItem =
      item.duration_seconds !== undefined
        ? {
            exercise_id: item.exercise_id,
            mode: "duration",
            value: String(item.duration_seconds),
          }
        : {
            exercise_id: item.exercise_id,
            mode: "reps",
            value: String(item.reps ?? 10),
          };

    setDayMessages((prev) => {
      const copy = { ...prev };
      delete copy[dayIndex];
      return copy;
    });
    setDraftPlan((prev) =>
      prev.map((d) =>
        d.day === dayIndex ? { ...d, items: [...d.items, draftItem] } : d
      )
    );
  };

  const handleSavePlan = async () => {
    setShowValidationErrors(true);
    let hasError = false;
    const builtPlan: PlanDay[] = [];

    for (const dayObj of draftPlan) {
      if (dayObj.type === "rest") {
        builtPlan.push({ day: dayObj.day, type: "rest", items: [] });
        continue;
      }

      const items: PlanItem[] = [];
      for (const item of dayObj.items) {
        const err =
          item.mode === "reps"
            ? validateWholeNumberInRange(item.value, 1, 100, "Reps")
            : validateWholeNumberInRange(item.value, 1, 600, "Seconds");
        if (err) {
          hasError = true;
        }
        const num = Number(item.value.trim());
        items.push(
          item.mode === "reps"
            ? { exercise_id: item.exercise_id, reps: num }
            : { exercise_id: item.exercise_id, duration_seconds: num }
        );
      }
      builtPlan.push({ day: dayObj.day, type: "workout", items });
    }

    const workoutCount = builtPlan.filter((d) => d.type === "workout").length;
    if (workoutCount < 1 || workoutCount > 5) {
      setNotice({
        type: "error",
        message: "Your plan must have between 1 and 5 workout days.",
      });
      return;
    }

    if (hasError) {
      setNotice({
        type: "error",
        message: "Please fix the highlighted values before saving.",
      });
      return;
    }

    setSavingPlan(true);
    setNotice(null);
    try {
      const updated = await savePlan(builtPlan);
      setPreferences(updated);
      setIsEditingPlan(false);
      setDraftPlan([]);
      setShowValidationErrors(false);
      setNotice({ type: "success", message: "Plan saved" });
    } catch (err) {
      const msg =
        err instanceof DataServiceError
          ? err.message
          : "Could not save your plan. Please try again.";
      setNotice({ type: "error", message: msg });
    } finally {
      setSavingPlan(false);
    }
  };

  const handleConfirmReplacePreferences = async () => {
    if (!pendingPrefs) return;
    setSavingPrefs(true);
    setPrefsSaveError(null);
    try {
      const updated = await savePreferences(pendingPrefs);
      setPreferences(updated);
      setPendingPrefs(null);
      setIsEditingPrefs(false);
      setIsEditingPlan(false);
      setSuggestion(null);
      setNotice({
        type: "success",
        message: "Preferences saved and plan updated.",
      });
    } catch {
      setPrefsSaveError("Could not save preferences. Please try again.");
      setPendingPrefs(null);
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading) {
    return <LoadingState />;
  }

  if (loadError || !preferences) {
    return (
      <ErrorState
        message={loadError ?? "We could not load your weekly plan."}
        onRetry={() => void loadData()}
      />
    );
  }

  const currentWorkoutDays = preferences.plan
    .filter((d) => d.type === "workout")
    .map((d) => d.day)
    .sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink-primary)] tracking-tight">
            My Plan
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--color-ink-secondary)]">
            <span>{GOAL_LABELS[preferences.goal]}</span>
            <span aria-hidden="true">·</span>
            <span>{EQUIPMENT_LABELS[preferences.equipment]}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {preferences.days.length} workout{" "}
              {preferences.days.length === 1 ? "day" : "days"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isEditingPlan ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setPrefsSaveError(null);
                  setIsEditingPrefs(true);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] hover:bg-[var(--color-stone-subtle)] text-[var(--color-ink-primary)] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Edit preferences</span>
              </button>
              <button
                type="button"
                onClick={startEditingPlan}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--color-sage-600)] hover:bg-[var(--color-sage-700)] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                <span>Edit plan</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={savingPlan}
                onClick={cancelEditingPlan}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] hover:bg-[var(--color-stone-subtle)] disabled:opacity-60 text-[var(--color-ink-primary)] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingPlan}
                onClick={() => void handleSavePlan()}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--color-sage-600)] hover:bg-[var(--color-sage-700)] disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                {savingPlan ? "Saving..." : "Save plan"}
              </button>
            </>
          )}
        </div>
      </div>

      {notice && <StatusNotice type={notice.type} message={notice.message} />}

      {/* Today's suggestion banner above the 7-day grid */}
      <section
        aria-labelledby="suggestion-heading"
        className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="suggestion-heading"
              className="text-lg font-semibold text-[var(--color-ink-primary)] flex items-center gap-2"
            >
              <Sparkles
                className="w-5 h-5 text-[var(--color-sage-600)] shrink-0"
                aria-hidden="true"
              />
              <span>Today&apos;s suggestion</span>
            </h2>
            <p className="text-sm text-[var(--color-ink-secondary)]">
              Get a calm tip tailored to {WEEKDAY_NAMES[todayIdx]}&apos;s
              schedule.
            </p>
          </div>

          <button
            type="button"
            disabled={loadingSuggestion}
            onClick={() => void handleGetSuggestion()}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--color-sage-600)] bg-[var(--color-sage-50)] hover:bg-[var(--color-sage-200)]/50 disabled:opacity-60 text-[var(--color-sage-700)] text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {loadingSuggestion ? "Thinking..." : "Get suggestion"}
          </button>
        </div>

        {suggestionError && (
          <p
            role="alert"
            className="mt-3 text-sm font-medium text-[var(--color-crimson-600)] flex items-center gap-1.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{suggestionError}</span>
          </p>
        )}

        {suggestion && (
          <div
            aria-live="polite"
            className="mt-4 pt-4 border-t border-[var(--color-stone-border)] space-y-2.5"
          >
            <p className="text-base text-[var(--color-ink-primary)] leading-relaxed">
              {suggestion.text}
            </p>
            <div>
              <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-md border border-[var(--color-stone-border)] bg-[var(--color-stone-subtle)] text-[var(--color-ink-secondary)]">
                {suggestion.source === "gemini"
                  ? "Gemini AI suggestion"
                  : "Demo mock — AI API connected nahi hai"}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* 7-Day Weekly Schedule */}
      <section aria-label="Weekly schedule">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(isEditingPlan ? draftPlan : preferences.plan).map((dayObj) => {
            const isToday = dayObj.day === todayIdx;
            const isWorkout = dayObj.type === "workout";
            const dayName = WEEKDAY_NAMES[dayObj.day];

            return (
              <article
                key={dayObj.day}
                aria-label={`${dayName}${isToday ? ", Today" : ""}`}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                  isToday
                    ? "bg-[var(--color-stone-surface)] border-[var(--color-sage-600)] ring-1 ring-[var(--color-sage-600)]/20"
                    : isWorkout
                      ? "bg-[var(--color-stone-surface)] border-[var(--color-stone-border)]"
                      : "bg-[var(--color-stone-subtle)]/75 border-[var(--color-stone-border)]"
                }`}
              >
                <div className="space-y-4">
                  {/* Day Card Header */}
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--color-stone-border)]">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-semibold text-[var(--color-ink-primary)]">
                          {dayName}
                        </h3>
                        {isToday && (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--color-sage-50)] text-[var(--color-sage-700)] border border-[var(--color-sage-200)]">
                            Today
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[var(--color-ink-secondary)]">
                        {isWorkout ? (
                          <>
                            <Dumbbell
                              className="w-4 h-4 text-[var(--color-sage-600)] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="text-[var(--color-sage-700)]">
                              Workout
                            </span>
                          </>
                        ) : (
                          <>
                            <Coffee
                              className="w-4 h-4 text-[var(--color-ink-secondary)] shrink-0"
                              aria-hidden="true"
                            />
                            <span>Rest day</span>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditingPlan && (
                      <button
                        type="button"
                        onClick={() => toggleDayType(dayObj.day)}
                        className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] hover:bg-[var(--color-stone-subtle)] text-xs font-medium text-[var(--color-ink-primary)] transition-colors whitespace-nowrap shrink-0"
                      >
                        {isWorkout ? "Make rest day" : "Make workout"}
                      </button>
                    )}
                  </div>

                  {isEditingPlan && dayMessages[dayObj.day] && (
                    <p
                      role="alert"
                      className="text-sm font-medium text-[var(--color-crimson-600)] flex items-start gap-1.5"
                    >
                      <AlertCircle
                        className="w-4 h-4 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{dayMessages[dayObj.day]}</span>
                    </p>
                  )}

                  {/* Day Content */}
                  {!isWorkout ? (
                    <p className="text-base text-[var(--color-ink-secondary)] py-2">
                      Recovery is part of the plan.
                    </p>
                  ) : !isEditingPlan ? (
                    <ul className="divide-y divide-[var(--color-stone-border)]">
                      {(dayObj as PlanDay).items.map((item, idx) => {
                        const ex = exerciseMap.get(item.exercise_id);
                        const metricText =
                          item.duration_seconds !== undefined
                            ? `${item.duration_seconds} s`
                            : `${item.reps ?? 10} reps`;

                        return (
                          <li
                            key={`${item.exercise_id}-${idx}`}
                            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-base font-medium text-[var(--color-ink-primary)]">
                                {ex?.name ?? item.exercise_id}
                              </p>
                              <p className="text-sm text-[var(--color-ink-secondary)] tabular-nums">
                                {metricText}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onLogExercise(item.exercise_id)}
                              className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] hover:bg-[var(--color-sage-50)] hover:border-[var(--color-sage-200)] text-sm font-medium text-[var(--color-sage-700)] transition-colors whitespace-nowrap shrink-0"
                            >
                              Log this
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="space-y-4">
                      {(dayObj as DraftPlanDay).items.map((item, idx) => {
                        const fieldError =
                          item.mode === "reps"
                            ? validateWholeNumberInRange(
                                item.value,
                                1,
                                100,
                                "Reps"
                              )
                            : validateWholeNumberInRange(
                                item.value,
                                1,
                                600,
                                "Seconds"
                              );
                        const shouldShowError =
                          showValidationErrors || item.value.trim() !== "";
                        const selectId = `edit-day-${dayObj.day}-ex-${idx}`;
                        const valId = `edit-day-${dayObj.day}-val-${idx}`;

                        return (
                          <div
                            key={`${dayObj.day}-item-${idx}`}
                            className="pb-4 border-b border-[var(--color-stone-border)] last:border-b-0 last:pb-0 space-y-2.5"
                          >
                            <div>
                              <label
                                htmlFor={selectId}
                                className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1"
                              >
                                Exercise {idx + 1}
                              </label>
                              <select
                                id={selectId}
                                value={item.exercise_id}
                                onChange={(e) =>
                                  swapExercise(dayObj.day, idx, e.target.value)
                                }
                                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] text-base text-[var(--color-ink-primary)]"
                              >
                                {allowedExercises.map((allowed) => (
                                  <option key={allowed.id} value={allowed.id}>
                                    {allowed.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="flex items-end gap-2">
                              <div className="flex-1">
                                <label
                                  htmlFor={valId}
                                  className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1"
                                >
                                  {item.mode === "reps"
                                    ? "Reps (1 to 100)"
                                    : "Seconds (1 to 600)"}
                                </label>
                                <input
                                  id={valId}
                                  type="number"
                                  step={1}
                                  min={1}
                                  max={item.mode === "reps" ? 100 : 600}
                                  value={item.value}
                                  onChange={(e) =>
                                    updateItemValue(
                                      dayObj.day,
                                      idx,
                                      e.target.value
                                    )
                                  }
                                  aria-invalid={Boolean(
                                    shouldShowError && fieldError
                                  )}
                                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] text-base text-[var(--color-ink-primary)] tabular-nums"
                                />
                              </div>

                              <button
                                type="button"
                                aria-label={`Remove exercise ${idx + 1} from ${dayName}`}
                                onClick={() => removeExercise(dayObj.day, idx)}
                                className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-[var(--color-stone-border)] hover:bg-[var(--color-crimson-50)] hover:border-[#E5B8B8] text-[var(--color-ink-secondary)] hover:text-[var(--color-crimson-600)] inline-flex items-center justify-center transition-colors shrink-0"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>

                            {shouldShowError && fieldError && (
                              <p
                                role="alert"
                                className="text-xs font-medium text-[var(--color-crimson-600)]"
                              >
                                {fieldError}
                              </p>
                            )}
                          </div>
                        );
                      })}

                      {/* Add exercise */}
                      {(dayObj as DraftPlanDay).items.length < 6 ? (
                        <div className="pt-2 border-t border-[var(--color-stone-border)] space-y-2">
                          <label
                            htmlFor={`add-ex-${dayObj.day}`}
                            className="block text-xs font-medium text-[var(--color-ink-secondary)]"
                          >
                            Add exercise
                          </label>
                          <div className="flex items-center gap-2">
                            <select
                              id={`add-ex-${dayObj.day}`}
                              value={
                                addSelections[dayObj.day] ??
                                allowedExercises[0]?.id ??
                                ""
                              }
                              onChange={(e) =>
                                setAddSelections((prev) => ({
                                  ...prev,
                                  [dayObj.day]: e.target.value,
                                }))
                              }
                              className="flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] text-sm text-[var(--color-ink-primary)]"
                            >
                              {allowedExercises.map((allowed) => (
                                <option key={allowed.id} value={allowed.id}>
                                  {allowed.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => addExerciseToDay(dayObj.day)}
                              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--color-sage-600)] bg-[var(--color-sage-50)] hover:bg-[var(--color-sage-200)]/50 text-sm font-medium text-[var(--color-sage-700)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Plus className="w-4 h-4" aria-hidden="true" />
                              <span>Add</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--color-ink-secondary)] pt-1">
                          Maximum 6 exercises per day reached.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Edit Preferences Modal */}
      <AccessibleDialog
        isOpen={isEditingPrefs}
        onClose={() => {
          if (!savingPrefs) {
            setIsEditingPrefs(false);
            setPendingPrefs(null);
          }
        }}
        title="Edit preferences"
        variant="modal"
      >
        <PreferencesForm
          initialGoal={preferences.goal}
          initialDays={currentWorkoutDays}
          initialEquipment={preferences.equipment}
          submitLabel="Save preferences"
          isSaving={savingPrefs}
          serverError={prefsSaveError}
          onSubmit={(values) => {
            setPrefsSaveError(null);
            setPendingPrefs(values);
          }}
          onCancel={() => {
            setIsEditingPrefs(false);
            setPendingPrefs(null);
          }}
        />
      </AccessibleDialog>

      {/* Confirm Replace Plan Dialog */}
      <AccessibleDialog
        isOpen={Boolean(pendingPrefs)}
        onClose={() => {
          if (!savingPrefs) setPendingPrefs(null);
        }}
        title="Replace current plan?"
        variant="modal"
      >
        <div className="space-y-5">
          <p className="text-base text-[var(--color-ink-primary)]">
            This will replace your current plan. Continue?
          </p>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              disabled={savingPrefs}
              onClick={() => setPendingPrefs(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] hover:bg-[var(--color-stone-subtle)] text-base font-medium text-[var(--color-ink-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingPrefs}
              onClick={() => void handleConfirmReplacePreferences()}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--color-sage-600)] hover:bg-[var(--color-sage-700)] disabled:opacity-60 text-white text-base font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {savingPrefs ? "Saving..." : "Replace plan"}
            </button>
          </div>
        </div>
      </AccessibleDialog>
    </div>
  );
}
