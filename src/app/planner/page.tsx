"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getRecipeById } from "@/lib/recipes";
import {
  DAYS,
  type Day,
  type MealPlan,
  emptyPlan,
  loadPlan,
  savePlan,
  addRecipe,
  removeRecipeAt,
  moveRecipe,
  adjacentDay,
} from "@/lib/mealPlan";
import RecipePickerModal from "@/components/RecipePickerModal";
import { track } from "@/lib/analytics";

export default function PlannerPage() {
  // Start from an empty plan so server and first client render match, then
  // hydrate from localStorage in an effect to avoid a hydration mismatch.
  const [plan, setPlan] = useState<MealPlan>(emptyPlan);
  const [hydrated, setHydrated] = useState(false);
  const [pickerDay, setPickerDay] = useState<Day | null>(null);

  useEffect(() => {
    setPlan(loadPlan());
    setHydrated(true);
  }, []);

  // Persist on every change once we've loaded the stored plan.
  useEffect(() => {
    if (hydrated) savePlan(plan);
  }, [plan, hydrated]);

  const totalMeals = DAYS.reduce((sum, d) => sum + plan[d].length, 0);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <Link href="/" className="text-sm text-emerald-600 hover:underline">
              ← Appitte
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Weekly meal planner
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {totalMeals > 0 && (
              <Link
                href="/shopping-list"
                className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Shopping list →
              </Link>
            )}
            <div className="text-right text-sm text-zinc-500 dark:text-zinc-400">
              <div className="font-medium text-zinc-900 dark:text-zinc-50">
                {totalMeals} {totalMeals === 1 ? "meal" : "meals"} planned
              </div>
              {totalMeals > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Clear the whole week?")) setPlan(emptyPlan());
                  }}
                  className="mt-1 text-xs text-zinc-400 hover:text-red-500"
                >
                  Clear week
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-6">
        <p className="mb-5 text-sm text-zinc-500 dark:text-zinc-400">
          Plan what you&apos;ll cook this week. Add recipes to any day, then
          move or remove them as plans change. Your week is saved automatically
          on this device.
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DAYS.map((day) => (
            <section
              key={day}
              className="flex flex-col rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">
                  {day}
                </h2>
                <span className="text-xs text-zinc-400">
                  {plan[day].length}
                </span>
              </div>

              <ul className="flex flex-1 flex-col gap-2">
                {plan[day].length === 0 && (
                  <li className="rounded-lg border border-dashed border-zinc-200 px-3 py-4 text-center text-xs text-zinc-400 dark:border-zinc-800">
                    No meals yet
                  </li>
                )}
                {plan[day].map((recipeId, index) => {
                  const recipe = getRecipeById(recipeId);
                  return (
                    <li
                      key={`${recipeId}-${index}`}
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                          {recipe ? recipe.title : "Unknown recipe"}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${recipe?.title ?? "recipe"} from ${day}`}
                          onClick={() =>
                            setPlan((p) => removeRecipeAt(p, day, index))
                          }
                          className="shrink-0 rounded px-1 text-zinc-400 hover:text-red-500"
                        >
                          ✕
                        </button>
                      </div>
                      {recipe && (
                        <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                          {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
                          · serves {recipe.servings}
                        </div>
                      )}
                      <div className="mt-2 flex gap-1">
                        <button
                          type="button"
                          aria-label={`Move ${recipe?.title ?? "recipe"} to ${adjacentDay(day, -1)}`}
                          onClick={() =>
                            setPlan((p) =>
                              moveRecipe(p, day, index, adjacentDay(day, -1)),
                            )
                          }
                          className="rounded px-1.5 py-0.5 text-xs text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                          title={`Move to ${adjacentDay(day, -1)}`}
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${recipe?.title ?? "recipe"} to ${adjacentDay(day, 1)}`}
                          onClick={() =>
                            setPlan((p) =>
                              moveRecipe(p, day, index, adjacentDay(day, 1)),
                            )
                          }
                          className="rounded px-1.5 py-0.5 text-xs text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                          title={`Move to ${adjacentDay(day, 1)}`}
                        >
                          →
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                onClick={() => setPickerDay(day)}
                className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950"
              >
                + Add recipe
              </button>
            </section>
          ))}
        </div>
      </main>

      {pickerDay && (
        <RecipePickerModal
          day={pickerDay}
          onPick={(recipeId) => {
            setPlan((p) => addRecipe(p, pickerDay, recipeId));
            track("plan_updated", { day: pickerDay });
            setPickerDay(null);
          }}
          onClose={() => setPickerDay(null)}
        />
      )}
    </div>
  );
}
