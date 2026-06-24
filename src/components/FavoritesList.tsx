"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { getAllRecipes, type Recipe } from "@/lib/recipes";
import { FAVORITES_CHANGED_EVENT, readFavorites } from "@/lib/favorites";
import FavoriteButton from "@/components/FavoriteButton";

/**
 * Client-rendered favorites view (APP-5). Favorites live in localStorage, so
 * this resolves the saved ids against the seed recipes on the client and stays
 * in sync as recipes are saved/unsaved here or elsewhere. `ids === null` means
 * "not read yet" (pre-hydration), distinct from "read and empty".
 */
export default function FavoritesList() {
  const [ids, setIds] = useState<string[] | null>(null);

  useEffect(() => {
    const sync = () => setIds(readFavorites());
    sync();
    window.addEventListener(FAVORITES_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(FAVORITES_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (ids === null) {
    return (
      <p className="text-center text-black/50 dark:text-white/50">Loading…</p>
    );
  }

  const recipeById = new Map<string, Recipe>(
    getAllRecipes().map((r) => [r.id, r]),
  );
  const recipes = ids
    .map((id) => recipeById.get(id))
    .filter((r): r is Recipe => r !== undefined);

  if (recipes.length === 0) {
    return (
      <div className="rounded-2xl border border-black/10 bg-white/60 p-8 text-center dark:border-white/15 dark:bg-white/5">
        <p className="text-black/60 dark:text-white/60">
          No saved recipes yet.
        </p>
        <Link
          href="/"
          className="mt-3 inline-block text-sm font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
        >
          Find recipes to save →
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {recipes.map((recipe) => (
        <li
          key={recipe.id}
          className="rounded-2xl border border-black/10 bg-white/60 p-5 dark:border-white/15 dark:bg-white/5"
        >
          <div className="flex items-start justify-between gap-4">
            <Link href={`/recipes/${recipe.id}`} className="group min-w-0">
              <h3 className="text-lg font-semibold group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                {recipe.title}
              </h3>
              <p className="mt-1 text-sm text-black/60 dark:text-white/60">
                {recipe.description}
              </p>
              <p className="mt-2 text-xs text-black/40 dark:text-white/40">
                {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min · serves{" "}
                {recipe.servings} · {recipe.tags.join(", ")}
              </p>
            </Link>
            <FavoriteButton recipeId={recipe.id} className="shrink-0" />
          </div>
        </li>
      ))}
    </ul>
  );
}
