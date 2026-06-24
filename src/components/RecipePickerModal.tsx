"use client";

import { useMemo, useState } from "react";
import { getAllRecipes, type Recipe } from "@/lib/recipes";
import type { Day } from "@/lib/mealPlan";

type Props = {
  day: Day;
  // The pool of recipes to choose from. Defaults to the full seed set, but is
  // injectable so APP-4 (matches) / APP-5 (favorites) can pass a narrowed list.
  recipes?: Recipe[];
  onPick: (recipeId: string) => void;
  onClose: () => void;
};

export default function RecipePickerModal({
  day,
  recipes = getAllRecipes(),
  onPick,
  onClose,
}: Props) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter((r) => {
      const haystack = [r.title, ...r.tags, ...r.ingredients.map((i) => i.name)]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, recipes]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Add a recipe to ${day}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Add to {day}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-2 py-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="px-5 py-3">
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search recipes or ingredients…"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          />
        </div>

        <ul className="flex-1 overflow-y-auto px-3 pb-4">
          {filtered.length === 0 && (
            <li className="px-2 py-6 text-center text-sm text-zinc-500">
              No recipes match “{query}”.
            </li>
          )}
          {filtered.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onPick(r.id)}
                className="group flex w-full flex-col items-start gap-1 rounded-lg px-3 py-2 text-left hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                <span className="font-medium text-zinc-900 dark:text-zinc-50">
                  {r.title}
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  {r.prepTimeMinutes + r.cookTimeMinutes} min · serves{" "}
                  {r.servings} · {r.tags.slice(0, 3).join(", ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
