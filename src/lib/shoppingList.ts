// Auto-generated shopping list (APP-7).
//
// Aggregates every ingredient across the week's planned recipes into a single
// de-duplicated list, tracks how many planned meals need each item, lets the
// user subtract things they already "have", and exports to plain text for a
// printable / copyable view.
//
// NOTE on quantities: the current Recipe model (src/data/recipes.ts) stores
// ingredients as plain names (`string[]`) with no amounts or units, so this
// list de-duplicates by name and reports the number of meals that need each
// item rather than summing quantities. When the recipe model gains structured
// quantities, this is the single seam to extend (see APP-7 follow-up note).
//
// Type-only imports keep this module free of runtime `@/` resolution so it can
// be unit-tested directly with `node --test`.
import type { Recipe } from "@/data/recipes";
import type { MealPlan } from "@/lib/mealPlan";

export type ShoppingListEntry = {
  /** De-duplication key: lowercased, whitespace-collapsed ingredient name. */
  key: string;
  /** Display name (Title Cased) for the UI and exports. */
  name: string;
  /** Number of planned meals that call for this ingredient. */
  mealCount: number;
  /** Distinct recipe titles that need this ingredient, in first-seen order. */
  recipes: string[];
};

/** Normalize an ingredient name for de-duplication across recipes. */
export function normalizeIngredient(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Title-case an ingredient name for display ("olive oil" -> "Olive Oil"). */
export function toDisplayName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/**
 * Build the aggregated shopping list for a week's plan.
 *
 * @param plan   The weekly meal plan (day -> recipe ids).
 * @param recipes The recipe pool used to resolve ids (e.g. the seed RECIPES).
 * @param have   Ingredient names the user already has; matched case-insensitively
 *               and excluded from the result.
 */
export function buildShoppingList(
  plan: MealPlan,
  recipes: Recipe[],
  have: Iterable<string> = [],
): ShoppingListEntry[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const haveKeys = new Set(
    Array.from(have, (h) => normalizeIngredient(h)).filter(Boolean),
  );

  const entries = new Map<string, ShoppingListEntry>();
  // Each recipe-id occurrence in the plan is one planned meal.
  for (const recipeIds of Object.values(plan)) {
    for (const id of recipeIds) {
      const recipe = byId.get(id);
      if (!recipe) continue; // unknown/removed recipe id — skip defensively
      for (const raw of recipe.ingredients) {
        const key = normalizeIngredient(raw);
        if (!key || haveKeys.has(key)) continue;
        let entry = entries.get(key);
        if (!entry) {
          entry = { key, name: toDisplayName(raw), mealCount: 0, recipes: [] };
          entries.set(key, entry);
        }
        entry.mealCount += 1;
        if (!entry.recipes.includes(recipe.title))
          entry.recipes.push(recipe.title);
      }
    }
  }

  return Array.from(entries.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}

/** Plain-text export: one ingredient per line, suitable for copy/print. */
export function toPlainText(entries: ShoppingListEntry[]): string {
  return entries.map((e) => `- ${e.name}`).join("\n");
}
