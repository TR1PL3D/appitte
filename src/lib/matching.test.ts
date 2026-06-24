/**
 * Focused tests for the recipe matching / ranking core (APP-4).
 * Run with: node --test  (Node >= 22 strips TS types natively)
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import type { Recipe } from "./recipes.ts";
import { matchRecipes, normalizeIngredient, scoreRecipe } from "./matching.ts";

// Build a recipe from canonical ingredient names; quantity/unit are irrelevant
// to matching, so they default to null here.
function recipe(id: string, title: string, ingredients: string[]): Recipe {
  return {
    id,
    title,
    description: "",
    ingredients: ingredients.map((name) => ({
      name,
      quantity: null,
      unit: null,
    })),
    steps: [],
    prepTimeMinutes: 0,
    cookTimeMinutes: 0,
    servings: 1,
    tags: [],
  };
}

test("normalizeIngredient lowercases, trims, collapses spaces, depluralizes", () => {
  assert.equal(normalizeIngredient("Tomatoes"), "tomato");
  assert.equal(normalizeIngredient("  Olive   Oil "), "olive oil");
  assert.equal(normalizeIngredient("Eggs"), "egg");
  assert.equal(normalizeIngredient("Glass"), "glass"); // -ss preserved
});

test("scoreRecipe reports have / missing and counts", () => {
  const r = recipe("a", "A", ["pasta", "garlic", "butter", "parmesan"]);
  const m = scoreRecipe(r, new Set(["pasta", "garlic"]));
  assert.equal(m.haveCount, 2);
  assert.equal(m.totalCount, 4);
  assert.deepEqual(m.have, ["pasta", "garlic"]);
  assert.deepEqual(m.missing, ["butter", "parmesan"]);
  assert.equal(m.matchRatio, 0.5);
});

test("ranks by haveCount desc, then matchRatio desc, and surfaces X of Y", () => {
  const recipes = [
    recipe("few", "Few", ["egg", "milk"]), // have 2/2
    recipe("many", "Many", ["egg", "milk", "flour", "sugar"]), // have 3/4
    recipe("partial", "Partial", ["egg", "salt"]), // have 1/2
    recipe("none", "None", ["beef", "wine"]), // have 0/2 -> excluded
  ];
  const pantry = ["egg", "milk", "flour"];

  const ranked = matchRecipes(pantry, recipes);

  // "none" is dropped (zero matches); three relevant recipes remain.
  assert.deepEqual(
    ranked.map((m) => m.recipe.id),
    ["many", "few", "partial"],
  );

  // "you have X of Y" surface area is correct for the top result.
  const top = ranked[0];
  assert.equal(top.haveCount, 3);
  assert.equal(top.totalCount, 4);
  assert.deepEqual(top.missing, ["sugar"]);
});

test("tie on haveCount breaks toward the higher proportion covered", () => {
  const recipes = [
    recipe("big", "Big", ["egg", "milk", "flour", "sugar", "salt"]), // 2/5 = 0.4
    recipe("small", "Small", ["egg", "milk", "yeast"]), // 2/3 = 0.66
  ];
  const ranked = matchRecipes(["egg", "milk"], recipes);
  assert.deepEqual(
    ranked.map((m) => m.recipe.id),
    ["small", "big"],
  );
});

test("plural/casing differences still match between pantry and recipe", () => {
  const recipes = [recipe("x", "X", ["Tomatoes", "Onion"])];
  const ranked = matchRecipes(["tomato", "onions"], recipes);
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].haveCount, 2);
});

test("empty pantry yields no matches", () => {
  assert.deepEqual(matchRecipes([], [recipe("x", "X", ["egg"])]), []);
});
