// Auto-generated shopping list (APP-7).
//
// Aggregates every ingredient across the week's planned recipes into a single
// de-duplicated list, sums quantities (grouped by unit), tracks how many
// planned meals need each item, lets the user subtract things they already
// "have", and exports to plain text for a printable / copyable view.
//
// Quantities: the structured recipe model (src/lib/recipes) stores each
// ingredient as { name, quantity, unit }. We aggregate by canonical name and,
// within a name, sum amounts — merging anything that shares a physical
// dimension (400 g + 1 kg -> "1.4 kg", 250 ml + 1 l -> "1.25 l") via
// `mergeAmounts`, while cooking/count units (cup, tbsp, clove, can…) sum per
// distinct unit. Quantity-less ingredients ("to taste") still de-duplicate;
// they just carry no amount.
//
// "Have" items can be plain names (drop the whole ingredient) or carry a
// quantity (subtract it — you only need to buy the shortfall).
//
// Type-only imports keep this module free of runtime `@/` resolution so it can
// be unit-tested directly with `node --test`.
import type { Recipe } from "@/lib/recipes";
import type { MealPlan } from "@/lib/mealPlan";
import { type Amount, mergeAmounts, subtractAmounts } from "./units.ts";

export type ShoppingListEntry = {
  /** De-duplication key: lowercased, whitespace-collapsed ingredient name. */
  key: string;
  /** Display name (Title Cased) for the UI and exports. */
  name: string;
  /**
   * Summed amounts after unit merging, e.g. `[{ quantity: 9, unit: "clove" }]`
   * or `[{ quantity: 1.4, unit: "kg" }]`. Empty when every occurrence was
   * quantity-less. Use {@link formatQuantity} to render.
   */
  amounts: Amount[];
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
 * An ingredient the user already has. A bare string (or an object without a
 * quantity) drops the whole ingredient from the list. An object with a quantity
 * subtracts that amount, so the list shows only the shortfall you must buy.
 */
export type HaveItem =
  | string
  | { name: string; quantity?: number | null; unit?: string | null };

/**
 * Build the aggregated shopping list for a week's plan.
 *
 * @param plan   The weekly meal plan (day -> recipe ids).
 * @param recipes The recipe pool used to resolve ids (e.g. getAllRecipes()).
 * @param have   Ingredients the user already has; names are matched
 *               case-insensitively. Bare names (or quantity-less items) are
 *               dropped entirely; quantified items are subtracted from the
 *               summed total and only the shortfall remains.
 */
export function buildShoppingList(
  plan: MealPlan,
  recipes: Recipe[],
  have: Iterable<HaveItem> = [],
): ShoppingListEntry[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));

  // Partition "have" into whole-item drops and per-ingredient subtractions.
  const dropKeys = new Set<string>();
  const subtractKeys = new Map<string, Amount[]>();
  for (const item of have) {
    if (typeof item === "string") {
      const key = normalizeIngredient(item);
      if (key) dropKeys.add(key);
      continue;
    }
    const key = normalizeIngredient(item.name);
    if (!key) continue;
    if (typeof item.quantity === "number") {
      const list = subtractKeys.get(key) ?? [];
      list.push({ quantity: item.quantity, unit: item.unit ?? null });
      subtractKeys.set(key, list);
    } else {
      dropKeys.add(key);
    }
  }

  // Per ingredient: the entry plus the raw amounts seen, merged at the end.
  type Acc = { entry: ShoppingListEntry; raw: Amount[] };
  const accs = new Map<string, Acc>();

  // Each recipe-id occurrence in the plan is one planned meal.
  for (const recipeIds of Object.values(plan)) {
    for (const id of recipeIds) {
      const recipe = byId.get(id);
      if (!recipe) continue; // unknown/removed recipe id — skip defensively
      for (const ing of recipe.ingredients) {
        const key = normalizeIngredient(ing.name);
        if (!key || dropKeys.has(key)) continue;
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
            raw: [],
          };
          accs.set(key, acc);
        }
        acc.entry.mealCount += 1;
        if (!acc.entry.recipes.includes(recipe.title))
          acc.entry.recipes.push(recipe.title);
        // Only quantified ingredients contribute to the summed amounts.
        if (typeof ing.quantity === "number") {
          acc.raw.push({ quantity: ing.quantity, unit: ing.unit ?? null });
        }
      }
    }
  }

  const out: ShoppingListEntry[] = [];
  for (const { entry, raw } of accs.values()) {
    const merged = mergeAmounts(raw);
    const sub = subtractKeys.get(entry.key);
    if (sub) {
      const remaining = subtractAmounts(merged, sub);
      // Had quantified needs but the user has enough — fully covered, drop it.
      if (merged.length > 0 && remaining.length === 0) continue;
      entry.amounts = remaining;
    } else {
      entry.amounts = merged;
    }
    out.push(entry);
  }

  return out.sort((a, b) => a.name.localeCompare(b.name));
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
