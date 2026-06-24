/**
 * Focused tests for the recipe data layer.
 * Run with: node --test src/lib/recipes.test.ts  (Node >= 22 strips TS types)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getAllRecipes,
  getRecipeById,
  getRecipeIngredients,
  searchByIngredients,
} from "./recipes.ts";

test("dataset loads a meaningful number of recipes", () => {
  const recipes = getAllRecipes();
  assert.ok(
    recipes.length >= 10,
    `expected >= 10 recipes, got ${recipes.length}`,
  );
});

test("every recipe has a unique id, non-empty ingredients and steps", () => {
  const ids = new Set<string>();
  for (const r of getAllRecipes()) {
    assert.ok(r.id, "recipe missing id");
    assert.ok(!ids.has(r.id), `duplicate id: ${r.id}`);
    ids.add(r.id);
    assert.ok(r.ingredients.length > 0, `recipe ${r.id} has no ingredients`);
    assert.ok(r.steps.length > 0, `recipe ${r.id} has no steps`);
  }
});

test("ingredients carry a canonical name and a quantity (number | null)", () => {
  const first = getAllRecipes()[0];
  const ingredients = getRecipeIngredients(first.id);
  assert.equal(ingredients.length, first.ingredients.length);
  for (const i of ingredients) {
    assert.equal(typeof i.name, "string");
    assert.ok(i.name.length > 0);
    assert.ok(i.quantity === null || typeof i.quantity === "number");
  }
});

test("unknown id returns undefined / empty ingredients", () => {
  assert.equal(getRecipeById("does-not-exist"), undefined);
  assert.deepEqual(getRecipeIngredients("does-not-exist"), []);
});

test("ingredient matching ranks fuller matches first", () => {
  const target = getAllRecipes()[0];
  const have = target.ingredients.map((i) => i.name);

  const results = searchByIngredients(have, 0);
  assert.ok(results.length > 0, "should return matches");
  const perfect = results.find((m) => m.recipe.id === target.id);
  assert.ok(perfect, "target recipe should appear in results");
  assert.equal(perfect?.matchRatio, 1);
  assert.deepEqual(perfect?.missing, []);
  for (let i = 1; i < results.length; i++) {
    assert.ok(
      results[i - 1].matchRatio >= results[i].matchRatio,
      "results not sorted by matchRatio",
    );
  }
});

test("matching is case-insensitive", () => {
  const target = getAllRecipes()[0];
  const have = target.ingredients.map((i) => i.name.toUpperCase());
  const results = searchByIngredients(have, 1);
  assert.ok(
    results.some((m) => m.recipe.id === target.id),
    "uppercase pantry should still match",
  );
});
