// Recipe matching / ranking — the core magic of Appitte (APP-4).
//
// Given the ingredients a user already has ("pantry"), rank the seed recipes by
// how many of their ingredients are already covered, and surface what's still
// missing. This module is pure and framework-free so it can be unit-tested in
// isolation and reused by any UI or API route.

// Type-only import: erased at compile/run time, so this module has no runtime
// dependency on the data layer. Callers pass the recipe list in explicitly
// (the UI imports recipes from @/lib/recipes and hands them over). Keeping the
// matcher data-free is what lets it be unit-tested with `node --test`.
import type { Recipe } from "@/lib/recipes";

export type RecipeMatch = {
  recipe: Recipe;
  /** Canonical names of recipe ingredients the user already has. */
  have: string[];
  /** Canonical names of recipe ingredients the user is missing. */
  missing: string[];
  /** Number of the recipe's ingredients the user has. */
  haveCount: number;
  /** Total ingredients the recipe calls for. */
  totalCount: number;
  /** haveCount / totalCount, in [0, 1]. */
  matchRatio: number;
};

/**
 * Canonicalize an ingredient name for comparison: lowercase, collapse internal
 * whitespace, and strip a simple trailing plural "s" (but not "ss", e.g.
 * "glass"). This lets "Tomatoes" match "tomato" and "Olive  Oil" match
 * "olive oil" without a full NLP stemmer.
 */
export function normalizeIngredient(name: string): string {
  const cleaned = name.trim().toLowerCase().replace(/\s+/g, " ");
  if (cleaned.endsWith("ss")) return cleaned;
  if (cleaned.endsWith("es") && cleaned.length > 3) return cleaned.slice(0, -2);
  if (cleaned.endsWith("s") && cleaned.length > 2) return cleaned.slice(0, -1);
  return cleaned;
}

/** Build a Set of normalized pantry ingredients, dropping blanks/dupes. */
function normalizePantry(pantry: string[]): Set<string> {
  const set = new Set<string>();
  for (const raw of pantry) {
    const n = normalizeIngredient(raw);
    if (n) set.add(n);
  }
  return set;
}

/**
 * Score a single recipe against a (pre-normalized) pantry set.
 */
export function scoreRecipe(recipe: Recipe, pantry: Set<string>): RecipeMatch {
  const have: string[] = [];
  const missing: string[] = [];
  for (const ingredient of recipe.ingredients) {
    if (pantry.has(normalizeIngredient(ingredient.name))) {
      have.push(ingredient.name);
    } else {
      missing.push(ingredient.name);
    }
  }
  const totalCount = recipe.ingredients.length;
  const haveCount = have.length;
  return {
    recipe,
    have,
    missing,
    haveCount,
    totalCount,
    matchRatio: totalCount === 0 ? 0 : haveCount / totalCount,
  };
}

/**
 * Rank recipes by how well the user's pantry covers them.
 *
 * Ordering (the literal acceptance criterion first, then sensible tie-breaks):
 *   1. more ingredients already on hand (haveCount desc)
 *   2. higher proportion covered (matchRatio desc)
 *   3. fewer missing ingredients (missingCount asc)
 *   4. title (asc) for stable, deterministic output
 *
 * Recipes with zero matching ingredients are omitted so results stay relevant.
 * An empty pantry yields an empty list.
 */
export function matchRecipes(
  pantry: string[],
  recipes: Recipe[],
): RecipeMatch[] {
  const pantrySet = normalizePantry(pantry);
  if (pantrySet.size === 0) return [];

  return recipes
    .map((recipe) => scoreRecipe(recipe, pantrySet))
    .filter((m) => m.haveCount > 0)
    .sort((a, b) => {
      if (b.haveCount !== a.haveCount) return b.haveCount - a.haveCount;
      if (b.matchRatio !== a.matchRatio) return b.matchRatio - a.matchRatio;
      if (a.missing.length !== b.missing.length)
        return a.missing.length - b.missing.length;
      return a.recipe.title.localeCompare(b.recipe.title);
    });
}

/**
 * The set of distinct ingredient names across all recipes, normalized-unique
 * but returned in their nicest original spelling, sorted alphabetically.
 * Powers ingredient autocomplete/suggestions in the UI.
 */
export function allIngredients(recipes: Recipe[]): string[] {
  const byNormalized = new Map<string, string>();
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      const key = normalizeIngredient(ingredient.name);
      if (!byNormalized.has(key)) byNormalized.set(key, ingredient.name);
    }
  }
  return [...byNormalized.values()].sort((a, b) => a.localeCompare(b));
}
