import { Equipment, Exercise, Goal } from "../types/fitness";

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  none: "No equipment",
  dumbbells: "Dumbbells",
  band: "Resistance band",
};

export const GOAL_LABELS: Record<Goal, string> = {
  strength: "Build strength",
  stamina: "Improve stamina",
  stay_active: "Stay active",
};

export const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const EXERCISES: Exercise[] = [
  {
    id: "bodyweight-squat",
    name: "Bodyweight Squat",
    equipment: "none",
    instructions: [
      "Stand with feet shoulder-width apart, toes slightly out.",
      "Push your hips back and bend your knees as if sitting on a chair.",
      "Keep your chest up and your heels on the floor.",
      "Press through your feet to stand up.",
    ],
  },
  {
    id: "knee-push-up",
    name: "Knee Push-up",
    equipment: "none",
    instructions: [
      "Start on hands and knees, hands slightly wider than your shoulders.",
      "Walk your knees back so your body is a straight line from knees to head.",
      "Bend your elbows to lower your chest toward the floor.",
      "Push the floor away to return to the start.",
    ],
  },
  {
    id: "glute-bridge",
    name: "Glute Bridge",
    equipment: "none",
    instructions: [
      "Lie on your back with knees bent and feet flat on the floor.",
      "Press through your heels and lift your hips until your body is in a line from shoulders to knees.",
      "Squeeze your buttocks for a moment at the top.",
      "Lower slowly back down.",
    ],
  },
  {
    id: "plank",
    name: "Plank",
    equipment: "none",
    instructions: [
      "Place your forearms on the floor with elbows under your shoulders.",
      "Step your feet back and rest on your toes, or on your knees to make it easier.",
      "Keep your body in a straight line and breathe normally.",
      "Hold for the planned time, then rest.",
    ],
  },
  {
    id: "reverse-lunge",
    name: "Reverse Lunge",
    equipment: "none",
    instructions: [
      "Stand tall with feet hip-width apart.",
      "Step one foot back and bend both knees to lower gently.",
      "Keep your front knee over your ankle and your chest up.",
      "Push through the front foot to return, then switch legs.",
    ],
  },
  {
    id: "wall-sit",
    name: "Wall Sit",
    equipment: "none",
    instructions: [
      "Stand with your back against a wall and your feet about one step in front of you.",
      "Slide down until your knees are bent at a comfortable angle.",
      "Keep your back flat on the wall and breathe normally.",
      "Hold for the planned time, then slide back up.",
    ],
  },
  {
    id: "jumping-jacks",
    name: "Jumping Jacks",
    equipment: "none",
    instructions: [
      "Stand with feet together and arms by your sides.",
      "Jump your feet out wide while raising your arms overhead.",
      "Jump back to the start.",
      "Keep a steady, comfortable pace and land softly.",
    ],
  },
  {
    id: "mountain-climbers",
    name: "Mountain Climbers",
    equipment: "none",
    instructions: [
      "Start in a high plank position with hands under your shoulders.",
      "Bring one knee toward your chest.",
      "Switch legs in a steady, controlled rhythm.",
      "Keep your hips low, breathe normally, and slow down if you feel tired.",
    ],
  },
  {
    id: "goblet-squat",
    name: "Goblet Squat",
    equipment: "dumbbells",
    instructions: [
      "Hold one dumbbell upright against your chest with both hands.",
      "Stand with feet shoulder-width apart.",
      "Sit your hips back and down, keeping your chest up.",
      "Press through your feet to stand tall.",
    ],
  },
  {
    id: "dumbbell-row",
    name: "Dumbbell Row",
    equipment: "dumbbells",
    instructions: [
      "Place one hand on a sturdy chair or bench and hold a dumbbell in the other hand.",
      "Keep your back flat and let the dumbbell hang below your shoulder.",
      "Pull the dumbbell toward your hip, keeping your elbow close to your body.",
      "Lower it slowly, finish your reps, then switch sides.",
    ],
  },
  {
    id: "dumbbell-shoulder-press",
    name: "Dumbbell Shoulder Press",
    equipment: "dumbbells",
    instructions: [
      "Stand or sit tall holding a dumbbell in each hand at shoulder height.",
      "Keep your tummy gently tight and your ribs down.",
      "Press the dumbbells up until your arms are almost straight.",
      "Lower slowly back to shoulder height.",
    ],
  },
  {
    id: "dumbbell-bicep-curl",
    name: "Dumbbell Bicep Curl",
    equipment: "dumbbells",
    instructions: [
      "Stand tall with a dumbbell in each hand, palms facing forward.",
      "Keep your elbows close to your sides.",
      "Curl the dumbbells up toward your shoulders.",
      "Lower them slowly without swinging your body.",
    ],
  },
  {
    id: "band-row",
    name: "Band Row",
    equipment: "band",
    instructions: [
      "Sit on the floor with legs straight and loop a resistance band around your feet.",
      "Hold the ends with both hands and sit tall.",
      "Pull your elbows back, squeezing your shoulder blades together.",
      "Return slowly to the start.",
    ],
  },
  {
    id: "band-pull-apart",
    name: "Band Pull-Apart",
    equipment: "band",
    instructions: [
      "Stand tall holding a resistance band in front of you at chest height, hands shoulder-width apart.",
      "Keep your arms nearly straight.",
      "Pull the band apart by moving your hands out to the sides.",
      "Return slowly with control.",
    ],
  },
];
