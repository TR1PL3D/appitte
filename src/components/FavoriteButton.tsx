"use client";

import { useEffect, useState } from "react";

import {
  FAVORITES_CHANGED_EVENT,
  isFavoriteInBrowser,
  toggleFavoriteInBrowser,
} from "@/lib/favorites";

/**
 * Save/unsave toggle for a recipe (APP-5). Hydration-safe: it renders the
 * "unsaved" state on the server and reads the real value from localStorage
 * after mount, then stays in sync with toggles elsewhere in the tab (custom
 * event) and in other tabs (native `storage` event).
 */
export default function FavoriteButton({
  recipeId,
  className = "",
}: {
  recipeId: string;
  className?: string;
}) {
  const [favorited, setFavorited] = useState(false);

  useEffect(() => {
    const sync = () => setFavorited(isFavoriteInBrowser(recipeId));
    sync();
    window.addEventListener(FAVORITES_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(FAVORITES_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [recipeId]);

  return (
    <button
      type="button"
      onClick={() => setFavorited(toggleFavoriteInBrowser(recipeId))}
      aria-pressed={favorited}
      aria-label={favorited ? "Remove from favorites" : "Save to favorites"}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
        favorited
          ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
          : "border-black/15 text-black/70 hover:border-emerald-400 hover:text-emerald-700 dark:border-white/20 dark:text-white/70"
      } ${className}`}
    >
      <span aria-hidden>{favorited ? "♥" : "♡"}</span>
      {favorited ? "Saved" : "Save"}
    </button>
  );
}
