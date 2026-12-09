import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Plus, Trash2 } from "lucide-react";
import {
  DataServiceError,
  createWorkout,
  deleteWorkout,
  getExercises,
  listWorkouts,
} from "../services/dataService";
import { Exercise, WorkoutWithSets } from "../types/fitness";
import {
  formatDuration,
  formatReadableDate,
  getTodayDateString,
} from "../utils/dateUtils";
import { AccessibleDialog } from "../components/AccessibleDialog";
import { ErrorState, LoadingState, StatusNotice } from "../components/PageState";

interface WorkoutLogPageProps {
  prefillExerciseId?: string | null;
  onPrefillConsumed?: () => void;
}

interface DraftSetRow {
  key: string;
  exercise_id: string;
  reps: string;
  duration_seconds: string;
}

interface RowErrors {
  exercise_id?: string;
  reps?: string;
  duration_seconds?: string;
  combined?: string;
}

const MAX_SETS = 100;

function makeRow(exerciseId: string): DraftSetRow {
  return {
    key: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    exercise_id: exerciseId,
    reps: "",
    duration_seconds: "",
  };
}

function validateWholeRange(
  raw: string,
  min: number,
  max: number,
  fieldLabel: string
): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (!/^\d+$/.test(trimmed)) {
    return `${fieldLabel} must be a whole number from ${min} to ${max}.`;
  }
  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < min || num > max) {
    return `${fieldLabel} must be a whole number from ${min} to ${max}.`;
  }
  return undefined;
}

export function WorkoutLogPage({
  prefillExerciseId = null,
  onPrefillConsumed,
}: WorkoutLogPageProps) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutWithSets[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const today = getTodayDateString();
  const [date, setDate] = useState(today);
  const [rows, setRows] = useState<DraftSetRow[]>([makeRow("bodyweight-squat")]);
  const [dateError, setDateError] = useState<string | null>(null);
  const [rowsCountError, setRowsCountError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, RowErrors>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const dateInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [exList, workoutList] = await Promise.all([
        getExercises(),
        listWorkouts(),
      ]);
      setExercises(exList);
      setWorkouts(workoutList);
    } catch {
      setLoadError(
        "We could not load your workout log right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (prefillExerciseId) {
      setDate(getTodayDateString());
      setRows([makeRow(prefillExerciseId)]);
      setDateError(null);
      setRowsCountError(null);
      setRowErrors({});
      onPrefillConsumed?.();
    }
  }, [prefillExerciseId, onPrefillConsumed]);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((ex) => [ex.id, ex])),
    [exercises]
  );

  const handleAddRow = () => {
    if (rows.length >= MAX_SETS) {
      setRowsCountError("A workout can have at most 100 sets.");
      return;
    }
    const defaultExId = exercises[0]?.id ?? "bodyweight-squat";
    setRows((prev) => [...prev, makeRow(defaultExId)]);
    setRowsCountError(null);
  };

  const handleRemoveRow = (key: string) => {
    setRows((prev) => prev.filter((r) => r.key !== key));
    setRowErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (rows.length - 1 < MAX_SETS) {
      setRowsCountError(null);
    }
  };

  const updateRow = (
    key: string,
    field: "exercise_id" | "reps" | "duration_seconds",
    value: string
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, [field]: value } : r))
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice(null);

    const currentToday = getTodayDateString();
    let nextDateError: string | null = null;
    if (!date) {
      nextDateError = "Date is required.";
    } else if (date > currentToday) {
      nextDateError = "Date cannot be in the future.";
    }
    setDateError(nextDateError);

    if (rows.length > MAX_SETS) {
      setRowsCountError("A workout can have at most 100 sets.");
      return;
    }

    if (rows.length === 0) {
      setRowsCountError("Add at least 1 exercise set.");
      return;
    }

    setRowsCountError(null);

    const nextRowErrors: Record<string, RowErrors> = {};
    let firstInvalidFieldId: string | null = nextDateError ? "workout-date" : null;

    const preparedSets: {
      exercise_id: string;
      reps?: number;
      duration_seconds?: number;
    }[] = [];

    for (const row of rows) {
      const errs: RowErrors = {};
      if (!row.exercise_id) {
        errs.exercise_id = "Choose an exercise.";
        if (!firstInvalidFieldId) firstInvalidFieldId = `ex-${row.key}`;
      }

      const hasReps = row.reps.trim() !== "";
      const hasDuration = row.duration_seconds.trim() !== "";

      if (!hasReps && !hasDuration) {
        errs.combined = "Enter reps or duration in seconds.";
        if (!firstInvalidFieldId) firstInvalidFieldId = `reps-${row.key}`;
      } else {
        const repsErr = validateWholeRange(row.reps, 1, 500, "Reps");
        if (repsErr) {
          errs.reps = repsErr;
          if (!firstInvalidFieldId) firstInvalidFieldId = `reps-${row.key}`;
        }
        const durErr = validateWholeRange(
          row.duration_seconds,
          1,
          10800,
          "Duration"
        );
        if (durErr) {
          errs.duration_seconds = durErr;
          if (!firstInvalidFieldId) firstInvalidFieldId = `dur-${row.key}`;
        }
      }

      if (Object.keys(errs).length > 0) {
        nextRowErrors[row.key] = errs;
      } else {
        const setPayload: {
          exercise_id: string;
          reps?: number;
          duration_seconds?: number;
        } = {
          exercise_id: row.exercise_id,
        };
        if (hasReps) setPayload.reps = Number(row.reps.trim());
        if (hasDuration)
          setPayload.duration_seconds = Number(row.duration_seconds.trim());
        preparedSets.push(setPayload);
      }
    }

    setRowErrors(nextRowErrors);

    if (nextDateError || Object.keys(nextRowErrors).length > 0) {
      if (firstInvalidFieldId === "workout-date") {
        dateInputRef.current?.focus();
      } else if (firstInvalidFieldId) {
        document.getElementById(firstInvalidFieldId)?.focus();
      }
      return;
    }

    setSaving(true);
    try {
      await createWorkout({ date, sets: preparedSets });
      const refreshed = await listWorkouts();
      setWorkouts(refreshed);
      setDate(getTodayDateString());
      setRows([makeRow(exercises[0]?.id ?? "bodyweight-squat")]);
      setRowErrors({});
      setDateError(null);
      setRowsCountError(null);
      setNotice({ type: "success", message: "Workout saved" });
    } catch (err) {
      const msg =
        err instanceof DataServiceError
          ? err.message
          : "Could not save workout. Please try again.";
      setNotice({ type: "error", message: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteId) return;
    setDeleting(true);
    setNotice(null);
    try {
      await deleteWorkout(pendingDeleteId);
      const refreshed = await listWorkouts();
      setWorkouts(refreshed);
      setPendingDeleteId(null);
      setNotice({ type: "success", message: "Workout deleted." });
    } catch {
      setPendingDeleteId(null);
      setNotice({
        type: "error",
        message: "Could not delete workout. Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingState />;
  }

  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => void loadData()} />;
  }

  const atSetLimit = rows.length >= MAX_SETS;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink-primary)] tracking-tight">
          Workout Log
        </h1>
        <p className="mt-1 text-base text-[var(--color-ink-secondary)]">
          Record the exercises and sets you completed.
        </p>
      </div>

      {notice && <StatusNotice type={notice.type} message={notice.message} />}

      {/* Log a workout form */}
      <section
        aria-labelledby="log-form-heading"
        className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--color-stone-border)]">
          <h2
            id="log-form-heading"
            className="text-xl font-semibold text-[var(--color-ink-primary)]"
          >
            Log a workout
          </h2>
          <span className="text-sm font-medium text-[var(--color-ink-secondary)] tabular-nums">
            {rows.length} of {MAX_SETS} sets
          </span>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-5 space-y-6">
          <div className="max-w-xs">
            <label
              htmlFor="workout-date"
              className="block text-sm font-medium text-[var(--color-ink-primary)] mb-1.5"
            >
              Date
            </label>
            <input
              ref={dateInputRef}
              id="workout-date"
              type="date"
              max={today}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (dateError) setDateError(null);
              }}
              aria-invalid={Boolean(dateError)}
              aria-describedby={dateError ? "workout-date-error" : undefined}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-canvas)] text-base text-[var(--color-ink-primary)] tabular-nums"
            />
            {dateError && (
              <p
                id="workout-date-error"
                role="alert"
                className="mt-1.5 text-sm font-medium text-[var(--color-crimson-600)] flex items-center gap-1.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{dateError}</span>
              </p>
            )}
          </div>

          {/* Set Rows */}
          <div className="space-y-4">
            {rows.map((row, idx) => {
              const errs = rowErrors[row.key] ?? {};
              return (
                <div
                  key={row.key}
                  className="pt-4 border-t border-[var(--color-stone-border)] first:border-t-0 first:pt-0 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--color-ink-primary)] tabular-nums">
                      Set {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(row.key)}
                      className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--color-stone-border)] hover:bg-[var(--color-crimson-50)] hover:border-[#E5B8B8] text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-crimson-600)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Remove row</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                    <div>
                      <label
                        htmlFor={`ex-${row.key}`}
                        className="block text-sm font-medium text-[var(--color-ink-primary)] mb-1"
                      >
                        Exercise
                      </label>
                      <select
                        id={`ex-${row.key}`}
                        value={row.exercise_id}
                        onChange={(e) =>
                          updateRow(row.key, "exercise_id", e.target.value)
                        }
                        aria-invalid={Boolean(errs.exercise_id)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-canvas)] text-base text-[var(--color-ink-primary)]"
                      >
                        {exercises.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.name}
                          </option>
                        ))}
                      </select>
                      {errs.exercise_id && (
                        <p
                          role="alert"
                          className="mt-1 text-sm font-medium text-[var(--color-crimson-600)]"
                        >
                          {errs.exercise_id}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`reps-${row.key}`}
                        className="block text-sm font-medium text-[var(--color-ink-primary)] mb-1"
                      >
                        Reps
                      </label>
                      <input
                        id={`reps-${row.key}`}
                        type="number"
                        step={1}
                        min={1}
                        max={500}
                        placeholder="e.g. 10"
                        value={row.reps}
                        onChange={(e) =>
                          updateRow(row.key, "reps", e.target.value)
                        }
                        aria-invalid={Boolean(errs.reps || errs.combined)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-canvas)] text-base text-[var(--color-ink-primary)] tabular-nums"
                      />
                      {errs.reps && (
                        <p
                          role="alert"
                          className="mt-1 text-sm font-medium text-[var(--color-crimson-600)]"
                        >
                          {errs.reps}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`dur-${row.key}`}
                        className="block text-sm font-medium text-[var(--color-ink-primary)] mb-1"
                      >
                        Duration in seconds
                      </label>
                      <input
                        id={`dur-${row.key}`}
                        type="number"
                        step={1}
                        min={1}
                        max={10800}
                        placeholder="e.g. 60"
                        value={row.duration_seconds}
                        onChange={(e) =>
                          updateRow(row.key, "duration_seconds", e.target.value)
                        }
                        aria-describedby={`dur-hint-${row.key}`}
                        aria-invalid={Boolean(
                          errs.duration_seconds || errs.combined
                        )}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-canvas)] text-base text-[var(--color-ink-primary)] tabular-nums"
                      />
                      <p
                        id={`dur-hint-${row.key}`}
                        className="mt-1 text-xs text-[var(--color-ink-secondary)]"
                      >
                        60 = 1 minute
                      </p>
                      {errs.duration_seconds && (
                        <p
                          role="alert"
                          className="mt-1 text-sm font-medium text-[var(--color-crimson-600)]"
                        >
                          {errs.duration_seconds}
                        </p>
                      )}
                    </div>
                  </div>

                  {errs.combined && (
                    <p
                      role="alert"
                      className="text-sm font-medium text-[var(--color-crimson-600)] flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{errs.combined}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {(atSetLimit || rowsCountError) && (
            <p
              role="alert"
              className="text-sm font-medium text-[var(--color-crimson-600)] flex items-center gap-1.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {rowsCountError ?? "A workout can have at most 100 sets."}
              </span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={atSetLimit || saving}
              onClick={handleAddRow}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] hover:bg-[var(--color-stone-subtle)] disabled:opacity-50 text-base font-medium text-[var(--color-ink-primary)] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add another exercise</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[var(--color-sage-600)] hover:bg-[var(--color-sage-700)] disabled:opacity-60 text-white text-base font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {saving ? "Saving..." : "Save workout"}
            </button>
          </div>
        </form>
      </section>

      {/* Workout History */}
      <section aria-labelledby="history-heading" className="space-y-4">
        <h2
          id="history-heading"
          className="text-xl font-semibold text-[var(--color-ink-primary)]"
        >
          Workout history
        </h2>

        {workouts.length === 0 ? (
          <div className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-8 text-center">
            <p className="text-base text-[var(--color-ink-secondary)]">
              No workouts logged yet. Start from My Plan and tap Log this.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {workouts.map((workout) => (
              <article
                key={workout.id}
                className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-stone-border)]">
                  <div>
                    <h3 className="text-lg font-semibold text-[var(--color-ink-primary)]">
                      {formatReadableDate(workout.date)}
                    </h3>
                    <p className="text-xs text-[var(--color-ink-secondary)] tabular-nums">
                      {workout.date} · {workout.sets.length}{" "}
                      {workout.sets.length === 1 ? "set" : "sets"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(workout.id)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--color-stone-border)] hover:bg-[var(--color-crimson-50)] hover:border-[#E5B8B8] text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-crimson-600)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>

                <ul className="divide-y divide-[var(--color-stone-border)]">
                  {workout.sets.map((s, idx) => {
                    const ex = exerciseMap.get(s.exercise_id);
                    const parts: string[] = [];
                    if (s.reps !== undefined) {
                      parts.push(`${s.reps} reps`);
                    }
                    if (s.duration_seconds !== undefined) {
                      parts.push(formatDuration(s.duration_seconds));
                    }

                    return (
                      <li
                        key={`${workout.id}-${idx}`}
                        className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="text-base font-medium text-[var(--color-ink-primary)]">
                          {ex?.name ?? s.exercise_id}
                        </span>
                        <span className="text-sm text-[var(--color-ink-secondary)] tabular-nums">
                          {parts.join(" · ")}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Delete Workout Confirmation */}
      <AccessibleDialog
        isOpen={Boolean(pendingDeleteId)}
        onClose={() => {
          if (!deleting) setPendingDeleteId(null);
        }}
        title="Delete workout?"
        variant="modal"
      >
        <div className="space-y-5">
          <p className="text-base text-[var(--color-ink-primary)]">
            Are you sure you want to delete this logged workout? This cannot be
            undone.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setPendingDeleteId(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] hover:bg-[var(--color-stone-subtle)] text-base font-medium text-[var(--color-ink-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--color-crimson-600)] hover:opacity-90 disabled:opacity-60 text-white text-base font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </AccessibleDialog>
    </div>
  );
}
