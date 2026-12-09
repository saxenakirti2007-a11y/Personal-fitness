import React, { useRef, useState } from "react";
import { AlertCircle, Check } from "lucide-react";
import { Equipment, Goal } from "../types/fitness";
import { EQUIPMENT_LABELS, GOAL_LABELS, WEEKDAY_NAMES } from "../data/exercises";

interface PreferencesFormProps {
  initialGoal?: Goal;
  initialDays?: number[];
  initialEquipment?: Equipment;
  submitLabel?: string;
  isSaving?: boolean;
  serverError?: string | null;
  onSubmit: (values: { goal: Goal; days: number[]; equipment: Equipment }) => void;
  onCancel?: () => void;
}

const GOALS: { value: Goal; label: string; hint: string }[] = [
  {
    value: "strength",
    label: GOAL_LABELS.strength,
    hint: "8 reps or 30 seconds at a steady, controlled pace",
  },
  {
    value: "stamina",
    label: GOAL_LABELS.stamina,
    hint: "12 reps or 45 seconds to build steady endurance",
  },
  {
    value: "stay_active",
    label: GOAL_LABELS.stay_active,
    hint: "10 reps or 30 seconds for a balanced routine",
  },
];

const EQUIPMENTS: { value: Equipment; label: string; hint: string }[] = [
  {
    value: "none",
    label: EQUIPMENT_LABELS.none,
    hint: "Bodyweight exercises you can do anywhere",
  },
  {
    value: "dumbbells",
    label: EQUIPMENT_LABELS.dumbbells,
    hint: "Bodyweight plus dumbbell exercises",
  },
  {
    value: "band",
    label: EQUIPMENT_LABELS.band,
    hint: "Bodyweight plus resistance band exercises",
  },
];

export function PreferencesForm({
  initialGoal = "stay_active",
  initialDays = [0, 2, 4],
  initialEquipment = "none",
  submitLabel = "Create my plan",
  isSaving = false,
  serverError = null,
  onSubmit,
  onCancel,
}: PreferencesFormProps) {
  const [goal, setGoal] = useState<Goal>(initialGoal);
  const [days, setDays] = useState<number[]>(initialDays);
  const [equipment, setEquipment] = useState<Equipment>(initialEquipment);
  const [daysError, setDaysError] = useState<string | null>(null);

  const firstDayRef = useRef<HTMLInputElement>(null);

  const toggleDay = (dayIdx: number) => {
    setDays((prev) => {
      const next = prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx].sort((a, b) => a - b);

      if (next.length === 0) {
        setDaysError("Pick at least 1 workout day.");
      } else if (next.length > 5) {
        setDaysError("Pick at most 5 days so you get at least 2 rest days.");
      } else {
        setDaysError(null);
      }
      return next;
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (days.length === 0) {
      setDaysError("Pick at least 1 workout day.");
      firstDayRef.current?.focus();
      return;
    }

    if (days.length > 5) {
      setDaysError("Pick at most 5 days so you get at least 2 rest days.");
      firstDayRef.current?.focus();
      return;
    }

    setDaysError(null);
    onSubmit({ goal, days, equipment });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {serverError && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-xl border border-[#E5B8B8] bg-[var(--color-crimson-50)] px-4 py-3 flex items-start gap-2.5 text-base text-[var(--color-crimson-600)]"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      {/* Goal */}
      <fieldset className="space-y-3">
        <legend className="text-base font-semibold text-[var(--color-ink-primary)]">
          What is your main goal?
        </legend>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {GOALS.map((item) => {
            const selected = goal === item.value;
            const inputId = `goal-${item.value}`;
            return (
              <label
                key={item.value}
                htmlFor={inputId}
                className={`min-h-[44px] flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  selected
                    ? "bg-[var(--color-sage-50)] border-[var(--color-sage-600)]"
                    : "bg-[var(--color-stone-surface)] border-[var(--color-stone-border)] hover:bg-[var(--color-stone-subtle)]"
                }`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name="goal"
                  value={item.value}
                  checked={selected}
                  onChange={() => setGoal(item.value)}
                  className="mt-1 h-4 w-4 accent-[var(--color-sage-600)] shrink-0"
                />
                <span className="block">
                  <span className="block text-base font-medium text-[var(--color-ink-primary)]">
                    {item.label}
                  </span>
                  <span className="block text-sm text-[var(--color-ink-secondary)] mt-0.5">
                    {item.hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Workout Days */}
      <fieldset
        className="space-y-3"
        aria-describedby={daysError ? "days-field-error" : "days-field-hint"}
      >
        <legend className="text-base font-semibold text-[var(--color-ink-primary)]">
          Which days do you want to work out?
        </legend>
        <p id="days-field-hint" className="text-sm text-[var(--color-ink-secondary)]">
          Choose 1 to 5 days. Unselected days are scheduled as rest days.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {WEEKDAY_NAMES.map((dayName, index) => {
            const checked = days.includes(index);
            const checkboxId = `pref-day-${index}`;
            return (
              <label
                key={dayName}
                htmlFor={checkboxId}
                className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-colors ${
                  checked
                    ? "bg-[var(--color-sage-50)] border-[var(--color-sage-600)] text-[var(--color-ink-primary)]"
                    : "bg-[var(--color-stone-surface)] border-[var(--color-stone-border)] text-[var(--color-ink-primary)] hover:bg-[var(--color-stone-subtle)]"
                }`}
              >
                <input
                  ref={index === 0 ? firstDayRef : undefined}
                  id={checkboxId}
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleDay(index)}
                  aria-invalid={Boolean(daysError)}
                  className="h-4 w-4 accent-[var(--color-sage-600)] shrink-0"
                />
                <span className="text-base font-medium">{dayName}</span>
                {checked && (
                  <Check
                    className="w-4 h-4 text-[var(--color-sage-700)] ml-auto shrink-0"
                    aria-hidden="true"
                  />
                )}
              </label>
            );
          })}
        </div>

        {daysError && (
          <p
            id="days-field-error"
            role="alert"
            className="text-sm font-medium text-[var(--color-crimson-600)] flex items-center gap-1.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{daysError}</span>
          </p>
        )}
      </fieldset>

      {/* Equipment */}
      <fieldset className="space-y-3">
        <legend className="text-base font-semibold text-[var(--color-ink-primary)]">
          What equipment do you have?
        </legend>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {EQUIPMENTS.map((item) => {
            const selected = equipment === item.value;
            const inputId = `equipment-${item.value}`;
            return (
              <label
                key={item.value}
                htmlFor={inputId}
                className={`min-h-[44px] flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  selected
                    ? "bg-[var(--color-sage-50)] border-[var(--color-sage-600)]"
                    : "bg-[var(--color-stone-surface)] border-[var(--color-stone-border)] hover:bg-[var(--color-stone-subtle)]"
                }`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name="equipment"
                  value={item.value}
                  checked={selected}
                  onChange={() => setEquipment(item.value)}
                  className="mt-1 h-4 w-4 accent-[var(--color-sage-600)] shrink-0"
                />
                <span className="block">
                  <span className="block text-base font-medium text-[var(--color-ink-primary)]">
                    {item.label}
                  </span>
                  <span className="block text-sm text-[var(--color-ink-secondary)] mt-0.5">
                    {item.hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isSaving}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[var(--color-sage-600)] hover:bg-[var(--color-sage-700)] disabled:opacity-60 text-white text-base font-medium transition-colors whitespace-nowrap shrink-0"
        >
          {isSaving ? "Saving..." : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] hover:bg-[var(--color-stone-subtle)] text-[var(--color-ink-primary)] text-base font-medium transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
