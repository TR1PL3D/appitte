/**
 * Focused tests for the favorites save/persist path (APP-5).
 * Run with: node --test  (Node >= 22 strips TS types natively)
 *
 * The store is tested against an in-memory backing object that mimics
 * localStorage. "Reload" is simulated by opening a second FavoritesStorage view
 * over the *same* backing data — proving that what one view saves, a fresh view
 * (i.e. the next page load) reads back.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  FAVORITES_STORAGE_KEY,
  type FavoritesStorage,
  addFavorite,
  isFavorite,
  loadFavorites,
  removeFavorite,
  toggleFavorite,
} from "./favorites.ts";

/** A FavoritesStorage view over a shared backing record (like localStorage). */
function storageOver(backing: Record<string, string>): FavoritesStorage {
  return {
    getItem: (key) => (key in backing ? backing[key] : null),
    setItem: (key, value) => {
      backing[key] = value;
    },
  };
}

test("starts empty with no stored data", () => {
  const storage = storageOver({});
  assert.deepEqual(loadFavorites(storage), []);
  assert.equal(isFavorite(storage, "garlic-butter-pasta"), false);
});

test("addFavorite persists and survives a reload", () => {
  const backing: Record<string, string> = {};
  const storage = storageOver(backing);

  addFavorite(storage, "garlic-butter-pasta");

  // A fresh view over the same backing == the next page load reading storage.
  const afterReload = storageOver(backing);
  assert.deepEqual(loadFavorites(afterReload), ["garlic-butter-pasta"]);
  assert.equal(isFavorite(afterReload, "garlic-butter-pasta"), true);
});

test("newest favorite is stored first", () => {
  const storage = storageOver({});
  addFavorite(storage, "veggie-stir-fry");
  addFavorite(storage, "chicken-fajitas");
  assert.deepEqual(loadFavorites(storage), [
    "chicken-fajitas",
    "veggie-stir-fry",
  ]);
});

test("saving the same recipe twice does not duplicate it", () => {
  const storage = storageOver({});
  addFavorite(storage, "egg-fried-rice");
  addFavorite(storage, "egg-fried-rice");
  assert.deepEqual(loadFavorites(storage), ["egg-fried-rice"]);
});

test("removeFavorite unsaves and persists the removal", () => {
  const backing: Record<string, string> = {};
  const storage = storageOver(backing);
  addFavorite(storage, "black-bean-tacos");
  addFavorite(storage, "tomato-basil-soup");

  removeFavorite(storage, "black-bean-tacos");

  assert.deepEqual(loadFavorites(storageOver(backing)), ["tomato-basil-soup"]);
  assert.equal(isFavorite(storage, "black-bean-tacos"), false);
});

test("toggleFavorite saves then unsaves the same recipe", () => {
  const storage = storageOver({});

  const first = toggleFavorite(storage, "chickpea-curry");
  assert.equal(first.favorited, true);
  assert.deepEqual(first.favorites, ["chickpea-curry"]);
  assert.equal(isFavorite(storage, "chickpea-curry"), true);

  const second = toggleFavorite(storage, "chickpea-curry");
  assert.equal(second.favorited, false);
  assert.deepEqual(second.favorites, []);
  assert.equal(isFavorite(storage, "chickpea-curry"), false);
});

test("corrupt or non-array stored data is treated as empty", () => {
  assert.deepEqual(
    loadFavorites(storageOver({ [FAVORITES_STORAGE_KEY]: "not json" })),
    [],
  );
  assert.deepEqual(
    loadFavorites(storageOver({ [FAVORITES_STORAGE_KEY]: '{"a":1}' })),
    [],
  );
  // Non-string entries are filtered out, valid ids kept.
  assert.deepEqual(
    loadFavorites(storageOver({ [FAVORITES_STORAGE_KEY]: '["ok", 1, null]' })),
    ["ok"],
  );
});
