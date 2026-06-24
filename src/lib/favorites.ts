// Favorites store for Appitte (APP-5).
//
// Lets an anonymous user save/unsave recipes that persist across reloads — no
// accounts, no auth (MVP). Persistence is the browser's localStorage, keyed by
// recipe id. The core logic is written against a small `FavoritesStorage`
// interface (the subset of the Storage API we use) so it stays pure and can be
// unit-tested with `node --test` without a browser, exactly like the matcher.

export const FAVORITES_STORAGE_KEY = "appitte:favorites";

/**
 * Fired on `window` after a favorite is toggled in the current tab. The native
 * `storage` event only fires in *other* tabs, so we dispatch this to keep
 * components in the same tab (e.g. the favorites view and a save button) in
 * sync.
 */
export const FAVORITES_CHANGED_EVENT = "appitte:favorites-changed";

/** The slice of the Web Storage API the favorites store relies on. */
export interface FavoritesStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Read the saved recipe ids. Tolerant of missing or corrupt data: anything
 * that isn't a JSON array of strings yields an empty list rather than throwing,
 * so a bad localStorage value can never break the app.
 */
export function loadFavorites(storage: FavoritesStorage): string[] {
  const raw = storage.getItem(FAVORITES_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

/** Persist the given ids, de-duplicated while preserving order. */
export function saveFavorites(storage: FavoritesStorage, ids: string[]): void {
  const unique = [...new Set(ids)];
  storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(unique));
}

/** Whether `recipeId` is currently saved. */
export function isFavorite(
  storage: FavoritesStorage,
  recipeId: string,
): boolean {
  return loadFavorites(storage).includes(recipeId);
}

/**
 * Save a recipe. Newest favorites go to the front so the favorites view shows
 * recently saved recipes first. No-op (returns the current list) if already
 * saved.
 */
export function addFavorite(
  storage: FavoritesStorage,
  recipeId: string,
): string[] {
  const current = loadFavorites(storage);
  if (current.includes(recipeId)) return current;
  const next = [recipeId, ...current];
  saveFavorites(storage, next);
  return next;
}

/** Unsave a recipe. No-op (returns the current list) if it wasn't saved. */
export function removeFavorite(
  storage: FavoritesStorage,
  recipeId: string,
): string[] {
  const current = loadFavorites(storage);
  const next = current.filter((id) => id !== recipeId);
  if (next.length === current.length) return current;
  saveFavorites(storage, next);
  return next;
}

/** Toggle a recipe's saved state, returning the new list and resulting flag. */
export function toggleFavorite(
  storage: FavoritesStorage,
  recipeId: string,
): { favorites: string[]; favorited: boolean } {
  if (isFavorite(storage, recipeId)) {
    return { favorites: removeFavorite(storage, recipeId), favorited: false };
  }
  return { favorites: addFavorite(storage, recipeId), favorited: true };
}

// --- Browser glue ---------------------------------------------------------
// Thin wrappers that bind the pure store above to `window.localStorage`, and
// no-op safely during SSR / when storage is unavailable (e.g. privacy mode).

function getBrowserStorage(): FavoritesStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    // Accessing localStorage can throw in some privacy configurations.
    return null;
  }
}

/** Read saved recipe ids in the browser (empty during SSR). */
export function readFavorites(): string[] {
  const storage = getBrowserStorage();
  return storage ? loadFavorites(storage) : [];
}

/** Whether `recipeId` is saved in the browser (false during SSR). */
export function isFavoriteInBrowser(recipeId: string): boolean {
  const storage = getBrowserStorage();
  return storage ? isFavorite(storage, recipeId) : false;
}

/**
 * Toggle a recipe in the browser and notify same-tab listeners. Returns the
 * resulting saved flag (false if storage is unavailable).
 */
export function toggleFavoriteInBrowser(recipeId: string): boolean {
  const storage = getBrowserStorage();
  if (!storage) return false;
  const { favorited } = toggleFavorite(storage, recipeId);
  window.dispatchEvent(new CustomEvent(FAVORITES_CHANGED_EVENT));
  return favorited;
}
