// Weekly meal plan model + persistence for the anonymous/local user (APP-6).
//
// The plan is stored in localStorage so it survives reloads without any
// account/auth. When real auth lands, this is the seam to swap for a
// server-backed store keyed by user id.

export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type Day = (typeof DAYS)[number];

// A plan maps each day to an ordered list of recipe ids.
export type MealPlan = Record<Day, string[]>;

const STORAGE_KEY = "appitte.mealPlan.v1";

export function emptyPlan(): MealPlan {
  return DAYS.reduce((plan, day) => {
    plan[day] = [];
    return plan;
  }, {} as MealPlan);
}

// Defensively merge whatever we read from storage onto a fresh empty plan so a
// partial/old payload can never leave a day undefined.
function normalize(raw: unknown): MealPlan {
  const plan = emptyPlan();
  if (!raw || typeof raw !== "object") return plan;
  const obj = raw as Record<string, unknown>;
  for (const day of DAYS) {
    const value = obj[day];
    if (Array.isArray(value)) {
      plan[day] = value.filter((id): id is string => typeof id === "string");
    }
  }
  return plan;
}

export function loadPlan(): MealPlan {
  if (typeof window === "undefined") return emptyPlan();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyPlan();
    return normalize(JSON.parse(raw));
  } catch {
    return emptyPlan();
  }
}

export function savePlan(plan: MealPlan): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // Storage may be unavailable (private mode, quota). Failing to persist
    // should never break the in-memory planning experience.
  }
}

// --- Pure plan transforms (kept side-effect free for easy testing) -----------

export function addRecipe(
  plan: MealPlan,
  day: Day,
  recipeId: string,
): MealPlan {
  return { ...plan, [day]: [...plan[day], recipeId] };
}

export function removeRecipeAt(
  plan: MealPlan,
  day: Day,
  index: number,
): MealPlan {
  return { ...plan, [day]: plan[day].filter((_, i) => i !== index) };
}

// Move a recipe from one day to another (appends to the target day).
export function moveRecipe(
  plan: MealPlan,
  fromDay: Day,
  index: number,
  toDay: Day,
): MealPlan {
  const recipeId = plan[fromDay][index];
  if (recipeId === undefined || fromDay === toDay) return plan;
  const next = removeRecipeAt(plan, fromDay, index);
  return addRecipe(next, toDay, recipeId);
}

export function adjacentDay(day: Day, direction: -1 | 1): Day {
  const idx = DAYS.indexOf(day);
  const nextIdx = (idx + direction + DAYS.length) % DAYS.length;
  return DAYS[nextIdx];
}
