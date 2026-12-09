import React, { useCallback, useEffect, useMemo, useState } from "react";
import { getPreferences, listWorkouts } from "../services/dataService";
import { Preferences, WorkoutWithSets } from "../types/fitness";
import {
  addDaysToDateString,
  formatShortDayLabel,
  getCurrentWeekBounds,
  getTodayDateString,
} from "../utils/dateUtils";
import { ErrorState, LoadingState } from "../components/PageState";

function formatMinutes(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0 min";
  const mins = totalSeconds / 60;
  return `${mins.toFixed(1).replace(/\.0$/, "")} min`;
}

export function ProgressPage() {
  const [workouts, setWorkouts] = useState<WorkoutWithSets[]>([]);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [workoutList, prefs] = await Promise.all([
        listWorkouts(),
        getPreferences(),
      ]);
      setWorkouts(workoutList);
      setPreferences(prefs);
    } catch {
      setLoadError(
        "We could not load your progress right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const metrics = useMemo(() => {
    const today = getTodayDateString();
    const { start: weekStart, end: weekEnd } = getCurrentWeekBounds();

    const workoutsThisWeek = workouts.filter(
      (w) => w.date >= weekStart && w.date <= weekEnd
    );

    const plannedWorkoutDays = preferences
      ? preferences.plan.filter((d) => d.type === "workout").length
      : 0;

    const activeSecondsThisWeek = workoutsThisWeek.reduce((acc, w) => {
      const setSum = w.sets.reduce(
        (sAcc, s) => sAcc + (s.duration_seconds ?? 0),
        0
      );
      return acc + setSum;
    }, 0);

    // Current streak: consecutive days ending today or yesterday with >= 1 workout
    const loggedDates = new Set(workouts.map((w) => w.date));
    const yesterday = addDaysToDateString(today, -1);
    let streak = 0;
    let cursor: string | null = null;
    if (loggedDates.has(today)) {
      cursor = today;
    } else if (loggedDates.has(yesterday)) {
      cursor = yesterday;
    }
    while (cursor && loggedDates.has(cursor)) {
      streak += 1;
      cursor = addDaysToDateString(cursor, -1);
    }

    // Last 7 days bar chart data (today - 6 days ... today)
    const last7Days: {
      date: string;
      dayLabel: string;
      seconds: number;
      minutesLabel: string;
    }[] = [];

    for (let offset = -6; offset <= 0; offset++) {
      const dStr = addDaysToDateString(today, offset);
      const daySeconds = workouts
        .filter((w) => w.date === dStr)
        .reduce(
          (acc, w) =>
            acc + w.sets.reduce((sAcc, s) => sAcc + (s.duration_seconds ?? 0), 0),
          0
        );
      last7Days.push({
        date: dStr,
        dayLabel: formatShortDayLabel(dStr),
        seconds: daySeconds,
        minutesLabel: formatMinutes(daySeconds),
      });
    }

    const maxDaySeconds = Math.max(...last7Days.map((d) => d.seconds), 60);

    return {
      workoutsThisWeekCount: workoutsThisWeek.length,
      plannedWorkoutDays,
      activeMinutesThisWeek: formatMinutes(activeSecondsThisWeek),
      streak,
      last7Days,
      maxDaySeconds,
    };
  }, [workouts, preferences]);

  if (loading) {
    return <LoadingState />;
  }

  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => void loadData()} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink-primary)] tracking-tight">
          Progress
        </h1>
        <p className="mt-1 text-base text-[var(--color-ink-secondary)]">
          Your weekly consistency and active time from logged workouts.
        </p>
      </div>

      {workouts.length === 0 ? (
        <div className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-8 text-center">
          <p className="text-base text-[var(--color-ink-secondary)]">
            No progress yet. Log your first workout to see it here.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <section
              aria-labelledby="metric-week-heading"
              className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-5 space-y-2"
            >
              <h2
                id="metric-week-heading"
                className="text-sm font-medium text-[var(--color-ink-secondary)]"
              >
                This week
              </h2>
              <p className="text-3xl font-bold text-[var(--color-ink-primary)] tabular-nums">
                {metrics.workoutsThisWeekCount} of {metrics.plannedWorkoutDays}
              </p>
              <p className="text-sm text-[var(--color-ink-secondary)]">
                Workouts logged vs. planned days
              </p>
            </section>

            <section
              aria-labelledby="metric-time-heading"
              className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-5 space-y-2"
            >
              <h2
                id="metric-time-heading"
                className="text-sm font-medium text-[var(--color-ink-secondary)]"
              >
                Active time this week
              </h2>
              <p className="text-3xl font-bold text-[var(--color-ink-primary)] tabular-nums">
                {metrics.activeMinutesThisWeek}
              </p>
              <p className="text-sm text-[var(--color-ink-secondary)]">
                Total timed activity Monday to Sunday
              </p>
            </section>

            <section
              aria-labelledby="metric-streak-heading"
              className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-5 space-y-2"
            >
              <h2
                id="metric-streak-heading"
                className="text-sm font-medium text-[var(--color-ink-secondary)]"
              >
                Current streak
              </h2>
              <p className="text-3xl font-bold text-[var(--color-ink-primary)] tabular-nums">
                {metrics.streak} {metrics.streak === 1 ? "day" : "days"}
              </p>
              <p className="text-sm text-[var(--color-ink-secondary)]">
                Consecutive days ending today or yesterday
              </p>
            </section>
          </div>

          {/* 7-Day Active Time Bar Chart + Accessible Text Table */}
          <section
            aria-labelledby="chart-heading"
            className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-5 sm:p-6 space-y-5"
          >
            <div>
              <h2
                id="chart-heading"
                className="text-xl font-semibold text-[var(--color-ink-primary)]"
              >
                Active time over the last 7 days
              </h2>
              <p className="text-sm text-[var(--color-ink-secondary)] mt-0.5">
                Daily timed workout minutes from your logged sets.
              </p>
            </div>

            <div
              aria-hidden="true"
              className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-48 pt-4 border-b border-[var(--color-stone-border)] pb-3"
            >
              {metrics.last7Days.map((day) => {
                const heightPct =
                  day.seconds > 0
                    ? Math.max(
                        10,
                        Math.round((day.seconds / metrics.maxDaySeconds) * 100)
                      )
                    : 0;

                return (
                  <div
                    key={day.date}
                    className="flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="text-xs text-[var(--color-ink-secondary)] tabular-nums text-center">
                      {day.seconds > 0 ? day.minutesLabel : "0"}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end justify-center bg-[var(--color-stone-canvas)] rounded-lg overflow-hidden">
                      <div
                        className="w-full rounded-t-lg bg-[var(--color-sage-600)] transition-all"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-[var(--color-ink-primary)]">
                      {day.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Screen-reader text table alternative */}
            <div className="sr-only">
              <table>
                <caption>Active time for each of the last 7 days</caption>
                <thead>
                  <tr>
                    <th scope="col">Day</th>
                    <th scope="col">Date</th>
                    <th scope="col">Active time</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.last7Days.map((day) => (
                    <tr key={day.date}>
                      <td>{day.dayLabel}</td>
                      <td>{day.date}</td>
                      <td>{day.minutesLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
