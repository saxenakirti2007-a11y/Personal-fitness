import { Equipment, Exercise, Goal, PlanDay, PlanItem } from "../types/fitness";

export const TIMED_EXERCISES = [
  "plank",
  "wall-sit",
  "jumping-jacks",
  "mountain-climbers",
] as const;

export function isTimedExercise(exerciseId: string): boolean {
  return (TIMED_EXERCISES as readonly string[]).includes(exerciseId);
}

export function isEquipmentAllowed(
  planEquipment: Equipment,
  exerciseEquipment: Equipment
): boolean {
  if (planEquipment === "none") {
    return exerciseEquipment === "none";
  }
  if (planEquipment === "dumbbells") {
    return exerciseEquipment === "none" || exerciseEquipment === "dumbbells";
  }
  return exerciseEquipment === "none" || exerciseEquipment === "band";
}

export function getAllowedExercises(
  equipment: Equipment,
  exercises: Exercise[]
): Exercise[] {
  return exercises.filter((ex) => isEquipmentAllowed(equipment, ex.equipment));
}

export function getGoalDefaults(goal: Goal): { reps: number; duration_seconds: number } {
  switch (goal) {
    case "strength":
      return { reps: 8, duration_seconds: 30 };
    case "stamina":
      return { reps: 12, duration_seconds: 45 };
    case "stay_active":
      return { reps: 10, duration_seconds: 30 };
  }
}

export function createDefaultPlanItem(exerciseId: string, goal: Goal): PlanItem {
  const defaults = getGoalDefaults(goal);
  if (isTimedExercise(exerciseId)) {
    return { exercise_id: exerciseId, duration_seconds: defaults.duration_seconds };
  }
  return { exercise_id: exerciseId, reps: defaults.reps };
}

export function generatePlan(
  preferences: { goal: Goal; days: number[]; equipment: Equipment },
  exercises: Exercise[]
): PlanDay[] {
  const allowed = getAllowedExercises(preferences.equipment, exercises);
  const selectedDays = new Set(preferences.days);
  const plan: PlanDay[] = [];
  let workoutCounter = 0;

  for (let day = 0; day < 7; day++) {
    if (!selectedDays.has(day)) {
      plan.push({ day, type: "rest", items: [] });
      continue;
    }

    const items: PlanItem[] = [];
    if (allowed.length > 0) {
      const startIndex = (3 * workoutCounter) % allowed.length;
      for (let i = 0; i < 3; i++) {
        const ex = allowed[(startIndex + i) % allowed.length];
        items.push(createDefaultPlanItem(ex.id, preferences.goal));
      }
    }
    workoutCounter += 1;
    plan.push({ day, type: "workout", items });
  }

  return plan;
}
