// Tests for the shopping-list aggregation (APP-7).
// Run with: node --test src/lib/shoppingList.test.ts  (Node >= 22 strips TS types)

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildShoppingList,
  normalizeIngredient,
  toDisplayName,
  toPlainText,
} from "./shoppingList.ts";

// Minimal recipe shapes — only the fields buildShoppingList reads.
const RECIPES = [
  {
    id: "pasta",
    title: "Garlic Pasta",
    ingredients: ["pasta", "garlic", "olive oil"],
  },
  {
    id: "stirfry",
    title: "Veg Stir-Fry",
    ingredients: ["garlic", "broccoli", "Soy Sauce"],
  },
  { id: "salad", title: "Greek Salad", ingredients: ["tomato", "olive  oil"] },
] as never[];

function planWith(...idsPerDay: string[][]) {
  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  const plan: Record<string, string[]> = {};
  days.forEach((d, i) => (plan[d] = idsPerDay[i] ?? []));
  return plan as never;
}

test("normalizeIngredient lowercases and collapses whitespace", () => {
  assert.equal(normalizeIngredient("  Olive   Oil "), "olive oil");
  assert.equal(normalizeIngredient("Soy Sauce"), "soy sauce");
});

test("toDisplayName title-cases", () => {
  assert.equal(toDisplayName("olive oil"), "Olive Oil");
  assert.equal(toDisplayName("garlic"), "Garlic");
});

test("aggregates and de-duplicates ingredients across the week", () => {
  const list = buildShoppingList(planWith(["pasta"], ["stirfry"]), RECIPES);
  const names = list.map((e) => e.name);
  // garlic appears in both recipes but only once on the list.
  assert.deepEqual(names, [
    "Broccoli",
    "Garlic",
    "Olive Oil",
    "Pasta",
    "Soy Sauce",
  ]);
});

test("counts how many meals need each ingredient and which recipes", () => {
  const list = buildShoppingList(planWith(["pasta", "stirfry"]), RECIPES);
  const garlic = list.find((e) => e.key === "garlic")!;
  assert.equal(garlic.mealCount, 2);
  assert.deepEqual(garlic.recipes, ["Garlic Pasta", "Veg Stir-Fry"]);
});

test("treats different spacings/casing as the same ingredient", () => {
  // "olive oil" (pasta) and "olive  oil" (salad) collapse to one entry.
  const list = buildShoppingList(planWith(["pasta", "salad"]), RECIPES);
  const oil = list.filter((e) => e.key === "olive oil");
  assert.equal(oil.length, 1);
  assert.equal(oil[0].mealCount, 2);
});

test("a recipe planned twice counts as two meals", () => {
  const list = buildShoppingList(planWith(["pasta", "pasta"]), RECIPES);
  assert.equal(list.find((e) => e.key === "garlic")!.mealCount, 2);
});

test("subtracts ingredients the user already has (case-insensitive)", () => {
  const list = buildShoppingList(planWith(["pasta"]), RECIPES, [
    "GARLIC",
    "olive oil",
  ]);
  assert.deepEqual(
    list.map((e) => e.name),
    ["Pasta"],
  );
});

test("skips unknown recipe ids defensively", () => {
  const list = buildShoppingList(
    planWith(["pasta", "does-not-exist"]),
    RECIPES,
  );
  assert.deepEqual(
    list.map((e) => e.name),
    ["Garlic", "Olive Oil", "Pasta"],
  );
});

test("plain-text export is one item per line", () => {
  const list = buildShoppingList(planWith(["salad"]), RECIPES);
  assert.equal(toPlainText(list), "- Olive Oil\n- Tomato");
});

test("empty plan yields empty list and empty export", () => {
  const list = buildShoppingList(planWith(), RECIPES);
  assert.deepEqual(list, []);
  assert.equal(toPlainText(list), "");
});
