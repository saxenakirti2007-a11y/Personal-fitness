import { EXERCISES } from "../data/exercises";
import {
  Equipment,
  Exercise,
  Goal,
  PlanDay,
  Preferences,
  WorkoutSet,
  WorkoutSuggestionResult,
  WorkoutWithSets,
} from "../types/fitness";
import { getTodayDateString } from "../utils/dateUtils";
import { generatePlan, isEquipmentAllowed } from "../utils/generatePlan";
import { MOCK_TIPS } from "../utils/mockTips";

const STORAGE_KEYS = {
  preferences: "pfp_preferences_v1",
  workouts: "pfp_workouts_v1",
} as const;

const SIMULATED_DELAY_MS = 400;

export class DataServiceError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "DataServiceError";
    this.code = code;
  }
}

interface StoredState {
  preferences: Preferences | null;
  workouts: WorkoutWithSets[];
  initialized: boolean;
}

const memoryState: StoredState = {
  preferences: null,
  workouts: [],
  initialized: false,
};

let simulateErrorOnNext = false;
const errorSwitchListeners = new Set<(value: boolean) => void>();

export function getSimulateErrorNext(): boolean {
  return simulateErrorOnNext;
}

export function setSimulateErrorNext(next: boolean): void {
  simulateErrorOnNext = next;
  errorSwitchListeners.forEach((listener) => listener(simulateErrorOnNext));
}

export function subscribeSimulateErrorNext(
  listener: (value: boolean) => void
): () => void {
  errorSwitchListeners.add(listener);
  return () => {
    errorSwitchListeners.delete(listener);
  };
}

function consumeSimulatedErrorIfArmed(): void {
  if (simulateErrorOnNext) {
    setSimulateErrorNext(false);
    throw new DataServiceError(
      "simulated_error",
      "Could not complete the request. Please try again."
    );
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function ensureLoadedFromStorage(): void {
  if (memoryState.initialized) {
    return;
  }
  memoryState.initialized = true;
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }
  try {
    const rawPrefs = window.localStorage.getItem(STORAGE_KEYS.preferences);
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs) as Preferences;
      if (parsed && Array.isArray(parsed.plan) && parsed.plan.length === 7) {
        memoryState.preferences = parsed;
      }
    }
  } catch {
    memoryState.preferences = null;
  }

  try {
    const rawWorkouts = window.localStorage.getItem(STORAGE_KEYS.workouts);
    if (rawWorkouts) {
      const parsed = JSON.parse(rawWorkouts) as WorkoutWithSets[];
      if (Array.isArray(parsed)) {
        memoryState.workouts = parsed;
      }
    }
  } catch {
    memoryState.workouts = [];
  }
}

function persistPreferences(preferences: Preferences | null): void {
  memoryState.preferences = preferences ? clone(preferences) : null;
  if (typeof window !== "undefined" && window.localStorage) {
    if (preferences) {
      window.localStorage.setItem(
        STORAGE_KEYS.preferences,
        JSON.stringify(memoryState.preferences)
      );
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.preferences);
    }
  }
}

function persistWorkouts(workouts: WorkoutWithSets[]): void {
  memoryState.workouts = clone(workouts);
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(
      STORAGE_KEYS.workouts,
      JSON.stringify(memoryState.workouts)
    );
  }
}

function generateWorkoutId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `w_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function sortWorkoutsNewestFirst(workouts: WorkoutWithSets[]): WorkoutWithSets[] {
  return [...workouts].sort((a, b) => {
    if (a.date > b.date) return -1;
    if (a.date < b.date) return 1;
    return 0;
  });
}

export async function getCurrentUser(): Promise<{ user_id: string }> {
  await delay(SIMULATED_DELAY_MS);
  return { user_id: "demo-user" };
}

export async function getExercises(): Promise<Exercise[]> {
  await delay(SIMULATED_DELAY_MS);
  consumeSimulatedErrorIfArmed();
  return clone(EXERCISES);
}

export async function getPreferences(): Promise<Preferences | null> {
  await delay(SIMULATED_DELAY_MS);
  consumeSimulatedErrorIfArmed();
  ensureLoadedFromStorage();
  return memoryState.preferences ? clone(memoryState.preferences) : null;
}

export async function savePreferences(input: {
  goal: Goal;
  days: number[];
  equipment: Equipment;
}): Promise<Preferences> {
  await delay(SIMULATED_DELAY_MS);
  consumeSimulatedErrorIfArmed();
  ensureLoadedFromStorage();

  const sortedDays = Array.from(new Set(input.days))
    .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    .sort((a, b) => a - b);

  if (sortedDays.length < 1 || sortedDays.length > 5) {
    throw new DataServiceError(
      "invalid_days",
      "Please select between 1 and 5 workout days."
    );
  }

  const plan = generatePlan(
    { goal: input.goal, days: sortedDays, equipment: input.equipment },
    EXERCISES
  );

  const nextPreferences: Preferences = {
    user_id: "demo-user",
    goal: input.goal,
    days: sortedDays,
    equipment: input.equipment,
    plan,
  };

  persistPreferences(nextPreferences);
  return clone(nextPreferences);
}

export async function savePlan(plan: PlanDay[]): Promise<Preferences> {
  await delay(SIMULATED_DELAY_MS);
  consumeSimulatedErrorIfArmed();
  ensureLoadedFromStorage();

  if (!memoryState.preferences) {
    throw new DataServiceError(
      "missing_preferences",
      "Please set up your preferences first."
    );
  }

  if (!Array.isArray(plan) || plan.length !== 7) {
    throw new DataServiceError(
      "invalid_plan",
      "A weekly plan must have exactly 7 days."
    );
  }

  const exerciseMap = new Map(EXERCISES.map((ex) => [ex.id, ex]));
  const orderedPlan = [...plan].sort((a, b) => a.day - b.day);

  const workoutDays: number[] = [];
  for (let i = 0; i < 7; i++) {
    const dayObj = orderedPlan[i];
    if (!dayObj || dayObj.day !== i) {
      throw new DataServiceError(
        "invalid_plan",
        "A weekly plan must include Monday through Sunday."
      );
    }

    if (dayObj.type === "rest") {
      if (dayObj.items.length !== 0) {
        throw new DataServiceError(
          "invalid_plan",
          "Rest days cannot include exercises."
        );
      }
      continue;
    }

    workoutDays.push(dayObj.day);
    if (dayObj.items.length < 1 || dayObj.items.length > 6) {
      throw new DataServiceError(
        "invalid_plan",
        "Each workout day must have between 1 and 6 exercises."
      );
    }

    for (const item of dayObj.items) {
      const ex = exerciseMap.get(item.exercise_id);
      if (!ex || !isEquipmentAllowed(memoryState.preferences.equipment, ex.equipment)) {
        throw new DataServiceError(
          "invalid_exercise",
          "Selected exercise is not allowed for your equipment."
        );
      }
      const hasValidReps =
        item.reps !== undefined &&
        Number.isInteger(item.reps) &&
        item.reps >= 1 &&
        item.reps <= 100;
      const hasValidDuration =
        item.duration_seconds !== undefined &&
        Number.isInteger(item.duration_seconds) &&
        item.duration_seconds >= 1 &&
        item.duration_seconds <= 600;
      if (!hasValidReps && !hasValidDuration) {
        throw new DataServiceError(
          "invalid_plan_item",
          "Each exercise needs valid reps (1 to 100) or duration (1 to 600 seconds)."
        );
      }
    }
  }

  if (workoutDays.length < 1 || workoutDays.length > 5) {
    throw new DataServiceError(
      "invalid_workout_days",
      "Your plan must have between 1 and 5 workout days."
    );
  }

  const updated: Preferences = {
    ...memoryState.preferences,
    days: workoutDays,
    plan: orderedPlan.map((d) => ({
      day: d.day,
      type: d.type,
      items: d.type === "rest" ? [] : clone(d.items),
    })),
  };

  persistPreferences(updated);
  return clone(updated);
}

export async function listWorkouts(): Promise<WorkoutWithSets[]> {
  await delay(SIMULATED_DELAY_MS);
  consumeSimulatedErrorIfArmed();
  ensureLoadedFromStorage();
  return clone(sortWorkoutsNewestFirst(memoryState.workouts));
}

export async function createWorkout(input: {
  date: string;
  sets: { exercise_id: string; reps?: number; duration_seconds?: number }[];
}): Promise<WorkoutWithSets> {
  await delay(SIMULATED_DELAY_MS);
  consumeSimulatedErrorIfArmed();
  ensureLoadedFromStorage();

  if (!Array.isArray(input.sets) || input.sets.length > 100) {
    throw new DataServiceError(
      "too_many_sets",
      "A workout can have at most 100 sets."
    );
  }

  if (input.sets.length < 1) {
    throw new DataServiceError(
      "no_sets",
      "A workout must have at least 1 set."
    );
  }

  const today = getTodayDateString();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || input.date > today) {
    throw new DataServiceError(
      "invalid_date",
      "Workout date must be today or in the past."
    );
  }

  const exerciseIds = new Set(EXERCISES.map((ex) => ex.id));
  const workoutId = generateWorkoutId();
  const formattedSets: WorkoutSet[] = [];

  for (const s of input.sets) {
    if (!exerciseIds.has(s.exercise_id)) {
      throw new DataServiceError("invalid_exercise", "Choose a valid exercise.");
    }
    const hasReps = s.reps !== undefined;
    const hasDuration = s.duration_seconds !== undefined;
    if (!hasReps && !hasDuration) {
      throw new DataServiceError(
        "invalid_set",
        "Each set needs reps or duration."
      );
    }
    if (
      hasReps &&
      (!Number.isInteger(s.reps) || (s.reps as number) < 1 || (s.reps as number) > 500)
    ) {
      throw new DataServiceError(
        "invalid_reps",
        "Reps must be a whole number from 1 to 500."
      );
    }
    if (
      hasDuration &&
      (!Number.isInteger(s.duration_seconds) ||
        (s.duration_seconds as number) < 1 ||
        (s.duration_seconds as number) > 10800)
    ) {
      throw new DataServiceError(
        "invalid_duration",
        "Duration must be a whole number from 1 to 10800 seconds."
      );
    }

    const cleanSet: WorkoutSet = {
      workout_id: workoutId,
      exercise_id: s.exercise_id,
    };
    if (hasReps) {
      cleanSet.reps = s.reps;
    }
    if (hasDuration) {
      cleanSet.duration_seconds = s.duration_seconds;
    }
    formattedSets.push(cleanSet);
  }

  const newWorkout: WorkoutWithSets = {
    id: workoutId,
    user_id: "demo-user",
    date: input.date,
    sets: formattedSets,
  };

  const nextWorkouts = sortWorkoutsNewestFirst([
    newWorkout,
    ...memoryState.workouts,
  ]);
  persistWorkouts(nextWorkouts);

  return clone(newWorkout);
}

export async function deleteWorkout(workout_id: string): Promise<void> {
  await delay(SIMULATED_DELAY_MS);
  consumeSimulatedErrorIfArmed();
  ensureLoadedFromStorage();

  const nextWorkouts = memoryState.workouts.filter((w) => w.id !== workout_id);
  persistWorkouts(nextWorkouts);
}

export async function getWorkoutSuggestion(input: {
  goal: Goal;
  equipment: Equipment;
  exercise_ids: string[];
}): Promise<WorkoutSuggestionResult> {
  await delay(SIMULATED_DELAY_MS);
  consumeSimulatedErrorIfArmed();

  if (input.exercise_ids.length === 0) {
    return {
      text: MOCK_TIPS.rest_day,
      source: "mock",
    };
  }

  return {
    text: MOCK_TIPS[input.goal],
    source: "mock",
  };
}
