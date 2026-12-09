export type Goal = "strength" | "stamina" | "stay_active";

export type Equipment = "none" | "dumbbells" | "band";

export interface PlanItem {
  exercise_id: string;
  reps?: number;
  duration_seconds?: number;
}

export interface PlanDay {
  day: number; // 0 = Monday ... 6 = Sunday
  type: "rest" | "workout";
  items: PlanItem[];
}

export interface Preferences {
  user_id: string;
  goal: Goal;
  days: number[];
  equipment: Equipment;
  plan: PlanDay[];
}

export interface Exercise {
  id: string;
  name: string;
  equipment: Equipment;
  instructions: string[];
}

export interface Workout {
  id: string;
  user_id: string;
  date: string; // "YYYY-MM-DD"
}

export interface WorkoutSet {
  workout_id: string;
  exercise_id: string;
  reps?: number;
  duration_seconds?: number;
}

export type WorkoutWithSets = Workout & { sets: WorkoutSet[] };

export type AppPage = "plan" | "library" | "log" | "progress";

export interface WorkoutSuggestionResult {
  text: string;
  source: "gemini" | "mock";
}
