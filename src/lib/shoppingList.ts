// Auto-generated shopping list (APP-7).
//
// Aggregates every ingredient across the week's planned recipes into a single
// de-duplicated list, sums quantities (grouped by unit), tracks how many
// planned meals need each item, lets the user subtract things they already
// "have", and exports to plain text for a printable / copyable view.
//
// Quantities: the structured recipe model (src/lib/recipes) stores each
// ingredient as { name, quantity, unit }. We aggregate by canonical name and,
// within a name, sum amounts per unit (you can add 400 g + 200 g, but not
// "g" + "clove"), so the list reads "Garlic — 9 clove (3 meals)". Quantity-less
// ingredients ("to taste") still de-duplicate; they just carry no amount.
//
// Type-only imports keep this module free of runtime `@/` resolution so it can
// be unit-tested directly with `node --test`.
import type { Recipe } from "@/lib/recipes";
import type { MealPlan } from "@/lib/mealPlan";

export type ShoppingListEntry = {
  /** De-duplication key: lowercased, whitespace-collapsed ingredient name. */
  key: string;
  /** Display name (Title Cased) for the UI and exports. */
  name: string;
  /**
   * Summed amounts, one per distinct unit (e.g. `[{ quantity: 9, unit: "clove" }]`).
   * Empty when every occurrence was quantity-less. Use {@link formatQuantity}
   * to render.
   */
  amounts: { quantity: number; unit: string | null }[];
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
 * Render summed amounts as a short human string, e.g. "9 clove", "400 g + 2 can".
 * Returns "" when there are no quantified amounts.
 */
export function formatQuantity(amounts: ShoppingListEntry["amounts"]): string {
  return amounts
    .map(({ quantity, unit }) => (unit ? `${quantity} ${unit}` : `${quantity}`))
    .join(" + ");
}

/**
 * Build the aggregated shopping list for a week's plan.
 *
 * @param plan   The weekly meal plan (day -> recipe ids).
 * @param recipes The recipe pool used to resolve ids (e.g. getAllRecipes()).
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

  // Per ingredient: the entry plus a unit -> summed quantity accumulator. We
  // keep the accumulator separate so we can emit `amounts` in a stable order.
  type Acc = { entry: ShoppingListEntry; byUnit: Map<string | null, number> };
  const accs = new Map<string, Acc>();

  // Each recipe-id occurrence in the plan is one planned meal.
  for (const recipeIds of Object.values(plan)) {
    for (const id of recipeIds) {
      const recipe = byId.get(id);
      if (!recipe) continue; // unknown/removed recipe id — skip defensively
      for (const ing of recipe.ingredients) {
        const key = normalizeIngredient(ing.name);
        if (!key || haveKeys.has(key)) continue;
        let acc = accs.get(key);
        if (!acc) {
          acc = {
            entry: {
              key,
              name: toDisplayName(ing.name),
              amounts: [],
              mealCount: 0,
              recipes: [],
            },
            byUnit: new Map(),
          };
          accs.set(key, acc);
        }
        acc.entry.mealCount += 1;
        if (!acc.entry.recipes.includes(recipe.title))
          acc.entry.recipes.push(recipe.title);
        // Only quantified ingredients contribute to the summed amounts.
        if (typeof ing.quantity === "number") {
          const unit = ing.unit ?? null;
          acc.byUnit.set(unit, (acc.byUnit.get(unit) ?? 0) + ing.quantity);
        }
      }
    }
  }

  for (const { entry, byUnit } of accs.values()) {
    entry.amounts = [...byUnit.entries()]
      .map(([unit, quantity]) => ({ quantity, unit }))
      // Unit-less amounts last; otherwise alphabetical by unit for stable output.
      .sort((a, b) => (a.unit ?? "￿").localeCompare(b.unit ?? "￿"));
  }

  return Array.from(accs.values(), (a) => a.entry).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}

/**
 * Plain-text export: one ingredient per line with its summed quantity, suitable
 * for copy/print, e.g. "- Garlic (9 clove)".
 */
export function toPlainText(entries: ShoppingListEntry[]): string {
  return entries
    .map((e) => {
      const qty = formatQuantity(e.amounts);
      return qty ? `- ${e.name} (${qty})` : `- ${e.name}`;
    })
    .join("\n");
}
