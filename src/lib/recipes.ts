/**
 * Recipe data layer for Appitte — the single source of truth for the recipe
 * corpus and the only seam between stored data and the rest of the app.
 *
 * ## Model
 * Ingredient `name` is a normalized canonical string (lowercase, no quantity or
 * descriptors) so a user's pantry list can be matched against recipes. The
 * `quantity`/`unit`/`display` fields carry the human-facing presentation and let
 * the shopping list sum real amounts (see `shoppingList.ts`).
 *
 * ## Persistence
 * For the v0 slice the corpus is an in-module constant: read-only, a few dozen
 * recipes, matching is an in-memory filter — a database would add infra for zero
 * benefit at this size. Callers depend only on the functions below and the
 * exported types, so swapping to a DB later is a change inside this file only.
 *
 * NOTE: This corpus was rebuilt during the APP-12 integration pass after an
 * uncommitted 50-recipe JSON dataset was lost to a shared-workspace race (see
 * APP-12 / APP-14). It currently carries the 12 converged seed recipes; growing
 * it back toward ~50 is tracked as follow-up.
 */

export interface Ingredient {
  /** Normalized canonical name used for matching, e.g. "chicken breast". */
  name: string;
  /** Numeric amount, or null for "to taste" style ingredients. */
  quantity: number | null;
  /** Short unit such as "g", "ml", "cup", "tbsp", "clove", "can", or null. */
  unit: string | null;
  /** Human-readable rendering, e.g. "3 cloves garlic, minced". */
  display?: string;
}

export interface Recipe {
  /** Stable kebab-case slug, unique across the dataset. */
  id: string;
  title: string;
  description: string;
  /** Ordered cooking steps. */
  steps: string[];
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  /** Lowercase tags: meal type, cuisine, and dietary flags. */
  tags: string[];
  ingredients: Ingredient[];
}

/** Result of matching a recipe against a set of on-hand ingredient names. */
export interface RecipeMatch {
  recipe: Recipe;
  /** Canonical ingredient names the user has that this recipe uses. */
  matched: string[];
  /** Canonical ingredient names the recipe needs but the user lacks. */
  missing: string[];
  /** matched / total recipe ingredients, in [0, 1]. */
  matchRatio: number;
}

// Small helper to keep the corpus terse and readable below.
function ing(
  name: string,
  quantity: number | null,
  unit: string | null,
  display: string,
): Ingredient {
  return { name, quantity, unit, display };
}

const RECIPES: Recipe[] = [
  {
    id: "garlic-butter-pasta",
    title: "Garlic Butter Pasta",
    description: "A fast weeknight pasta with garlic, butter and parmesan.",
    steps: [
      "Cook pasta in salted water until al dente.",
      "Melt butter with sliced garlic until fragrant.",
      "Toss drained pasta with the garlic butter and parmesan.",
      "Finish with parsley and a drizzle of olive oil.",
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 15,
    servings: 2,
    tags: ["vegetarian", "quick", "pasta"],
    ingredients: [
      ing("pasta", 200, "g", "200 g pasta"),
      ing("butter", 3, "tbsp", "3 tbsp butter"),
      ing("garlic", 3, "clove", "3 cloves garlic, sliced"),
      ing("parmesan", 30, "g", "30 g parmesan, grated"),
      ing("parsley", 2, "tbsp", "2 tbsp parsley, chopped"),
      ing("olive oil", 1, "tbsp", "1 tbsp olive oil"),
    ],
  },
  {
    id: "veggie-stir-fry",
    title: "Rainbow Veggie Stir-Fry",
    description: "Crisp vegetables in a quick soy-ginger sauce over rice.",
    steps: [
      "Cook rice and set aside.",
      "Stir-fry garlic and ginger in hot oil.",
      "Add chopped vegetables and stir-fry until crisp-tender.",
      "Add soy sauce, toss, and serve over rice.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 12,
    servings: 2,
    tags: ["vegetarian", "vegan", "quick"],
    ingredients: [
      ing("bell pepper", 1, null, "1 bell pepper, sliced"),
      ing("broccoli", 1, "head", "1 small head broccoli"),
      ing("carrot", 1, null, "1 carrot, julienned"),
      ing("soy sauce", 2, "tbsp", "2 tbsp soy sauce"),
      ing("ginger", 1, "tbsp", "1 tbsp ginger, grated"),
      ing("garlic", 2, "clove", "2 cloves garlic"),
      ing("rice", 150, "g", "150 g rice"),
    ],
  },
  {
    id: "chicken-fajitas",
    title: "Chicken Fajitas",
    description: "Sizzling chicken and peppers wrapped in warm tortillas.",
    steps: [
      "Slice chicken and toss with cumin and paprika.",
      "Sear chicken until cooked through, then set aside.",
      "Sauté peppers and onion until charred.",
      "Combine, squeeze lime, and serve in tortillas.",
    ],
    prepTimeMinutes: 15,
    cookTimeMinutes: 15,
    servings: 3,
    tags: ["chicken", "mexican"],
    ingredients: [
      ing("chicken breast", 400, "g", "400 g chicken breast"),
      ing("bell pepper", 2, null, "2 bell peppers, sliced"),
      ing("onion", 1, null, "1 onion, sliced"),
      ing("tortilla", 6, null, "6 tortillas"),
      ing("cumin", 1, "tsp", "1 tsp cumin"),
      ing("paprika", 1, "tsp", "1 tsp paprika"),
      ing("lime", 1, null, "1 lime"),
    ],
  },
  {
    id: "tomato-basil-soup",
    title: "Tomato Basil Soup",
    description: "Creamy roasted tomato soup with fresh basil.",
    steps: [
      "Sauté onion and garlic until soft.",
      "Add tomatoes and stock and simmer 20 minutes.",
      "Blend until smooth, stir in cream.",
      "Finish with torn basil.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 25,
    servings: 4,
    tags: ["vegetarian", "soup"],
    ingredients: [
      ing("canned tomatoes", 2, "can", "2 cans chopped tomatoes"),
      ing("onion", 1, null, "1 onion, diced"),
      ing("garlic", 2, "clove", "2 cloves garlic"),
      ing("basil", 1, "handful", "1 handful fresh basil"),
      ing("cream", 100, "ml", "100 ml cream"),
      ing("vegetable stock", 500, "ml", "500 ml vegetable stock"),
    ],
  },
  {
    id: "egg-fried-rice",
    title: "Egg Fried Rice",
    description: "Leftover rice transformed with egg, peas and scallions.",
    steps: [
      "Scramble eggs and set aside.",
      "Fry garlic, then add cold rice and peas.",
      "Return eggs, add soy sauce and sesame oil.",
      "Toss with sliced scallions.",
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    servings: 2,
    tags: ["vegetarian", "quick", "rice"],
    ingredients: [
      ing("rice", 300, "g", "300 g cooked rice"),
      ing("egg", 2, null, "2 eggs"),
      ing("peas", 100, "g", "100 g peas"),
      ing("scallion", 2, null, "2 scallions, sliced"),
      ing("soy sauce", 2, "tbsp", "2 tbsp soy sauce"),
      ing("sesame oil", 1, "tsp", "1 tsp sesame oil"),
      ing("garlic", 1, "clove", "1 clove garlic"),
    ],
  },
  {
    id: "black-bean-tacos",
    title: "Black Bean Tacos",
    description: "Smoky black beans with avocado and lime in soft tacos.",
    steps: [
      "Sauté onion, add beans and cumin, mash slightly.",
      "Warm tortillas.",
      "Fill with beans, sliced avocado and cilantro.",
      "Finish with a squeeze of lime.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 10,
    servings: 2,
    tags: ["vegetarian", "vegan", "mexican", "quick"],
    ingredients: [
      ing("black beans", 1, "can", "1 can black beans"),
      ing("tortilla", 4, null, "4 tortillas"),
      ing("avocado", 1, null, "1 avocado, sliced"),
      ing("lime", 1, null, "1 lime"),
      ing("cumin", 1, "tsp", "1 tsp cumin"),
      ing("onion", 1, null, "1 onion, diced"),
      ing("cilantro", 2, "tbsp", "2 tbsp cilantro, chopped"),
    ],
  },
  {
    id: "lemon-herb-salmon",
    title: "Lemon Herb Salmon",
    description: "Oven-baked salmon with lemon, garlic and herbs.",
    steps: [
      "Heat oven to 200°C / 400°F.",
      "Lay salmon and asparagus on a tray, drizzle with oil.",
      "Top with garlic, dill and lemon slices.",
      "Bake 12–15 minutes until salmon flakes.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 15,
    servings: 2,
    tags: ["fish", "healthy"],
    ingredients: [
      ing("salmon", 2, "fillet", "2 salmon fillets"),
      ing("lemon", 1, null, "1 lemon, sliced"),
      ing("garlic", 2, "clove", "2 cloves garlic"),
      ing("dill", 2, "tbsp", "2 tbsp dill, chopped"),
      ing("olive oil", 1, "tbsp", "1 tbsp olive oil"),
      ing("asparagus", 200, "g", "200 g asparagus"),
    ],
  },
  {
    id: "margherita-flatbread",
    title: "Margherita Flatbread",
    description: "Crisp flatbread with tomato, mozzarella and basil.",
    steps: [
      "Heat oven to 220°C / 425°F.",
      "Spread sauce over flatbread, add torn mozzarella.",
      "Bake 8–10 minutes until bubbling.",
      "Top with fresh basil and olive oil.",
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    servings: 2,
    tags: ["vegetarian", "quick", "pizza"],
    ingredients: [
      ing("flatbread", 2, null, "2 flatbreads"),
      ing("tomato sauce", 100, "ml", "100 ml tomato sauce"),
      ing("mozzarella", 125, "g", "125 g mozzarella"),
      ing("basil", 1, "handful", "1 handful fresh basil"),
      ing("olive oil", 1, "tbsp", "1 tbsp olive oil"),
    ],
  },
  {
    id: "chickpea-curry",
    title: "Chickpea Curry",
    description: "Hearty coconut chickpea curry with spinach.",
    steps: [
      "Sauté onion, garlic and ginger.",
      "Add curry powder, then chickpeas and coconut milk.",
      "Simmer 15 minutes, stir in spinach.",
      "Serve over rice.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 20,
    servings: 4,
    tags: ["vegetarian", "vegan", "curry"],
    ingredients: [
      ing("chickpeas", 2, "can", "2 cans chickpeas"),
      ing("coconut milk", 1, "can", "1 can coconut milk"),
      ing("onion", 1, null, "1 onion, diced"),
      ing("garlic", 3, "clove", "3 cloves garlic"),
      ing("ginger", 1, "tbsp", "1 tbsp ginger, grated"),
      ing("curry powder", 2, "tbsp", "2 tbsp curry powder"),
      ing("spinach", 150, "g", "150 g spinach"),
      ing("rice", 300, "g", "300 g rice"),
    ],
  },
  {
    id: "greek-salad-bowl",
    title: "Greek Salad Bowl",
    description: "Crunchy cucumber, tomato and feta with olive oil.",
    steps: [
      "Chop cucumber, tomato and red onion.",
      "Combine with olives and crumbled feta.",
      "Dress with olive oil and oregano.",
      "Toss and serve.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 0,
    servings: 2,
    tags: ["vegetarian", "salad", "no-cook"],
    ingredients: [
      ing("cucumber", 1, null, "1 cucumber, diced"),
      ing("tomato", 2, null, "2 tomatoes, chopped"),
      ing("red onion", 1, null, "1/2 red onion, sliced"),
      ing("feta", 100, "g", "100 g feta, crumbled"),
      ing("olives", 50, "g", "50 g olives"),
      ing("olive oil", 2, "tbsp", "2 tbsp olive oil"),
      ing("oregano", 1, "tsp", "1 tsp dried oregano"),
    ],
  },
  {
    id: "beef-chili",
    title: "Weeknight Beef Chili",
    description: "Rich beef and bean chili with warm spices.",
    steps: [
      "Brown the beef with onion and garlic.",
      "Add spices, tomatoes and beans.",
      "Simmer 25 minutes until thick.",
      "Season and serve.",
    ],
    prepTimeMinutes: 10,
    cookTimeMinutes: 30,
    servings: 4,
    tags: ["beef", "comfort"],
    ingredients: [
      ing("ground beef", 500, "g", "500 g ground beef"),
      ing("kidney beans", 1, "can", "1 can kidney beans"),
      ing("canned tomatoes", 1, "can", "1 can chopped tomatoes"),
      ing("onion", 1, null, "1 onion, diced"),
      ing("garlic", 2, "clove", "2 cloves garlic"),
      ing("chili powder", 2, "tbsp", "2 tbsp chili powder"),
      ing("cumin", 1, "tsp", "1 tsp cumin"),
    ],
  },
  {
    id: "banana-oat-pancakes",
    title: "Banana Oat Pancakes",
    description: "Fluffy three-ingredient pancakes for an easy brunch.",
    steps: [
      "Blend banana, oats, egg and milk into a batter.",
      "Stir in cinnamon.",
      "Cook spoonfuls on a greased pan until golden.",
      "Serve warm.",
    ],
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    servings: 2,
    tags: ["vegetarian", "breakfast", "quick"],
    ingredients: [
      ing("banana", 2, null, "2 ripe bananas"),
      ing("oats", 100, "g", "100 g rolled oats"),
      ing("egg", 2, null, "2 eggs"),
      ing("milk", 100, "ml", "100 ml milk"),
      ing("cinnamon", 1, "tsp", "1 tsp cinnamon"),
    ],
  },
];

/** Normalize an ingredient name for case-insensitive, whitespace-tolerant matching. */
export function normalizeIngredient(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

/** All recipes in the dataset. */
export function getAllRecipes(): Recipe[] {
  return RECIPES;
}

/** Look up a single recipe by its slug id. */
export function getRecipeById(id: string): Recipe | undefined {
  return RECIPES.find((r) => r.id === id);
}

/** The ingredient list for a recipe, or an empty array if the id is unknown. */
export function getRecipeIngredients(id: string): Ingredient[] {
  return getRecipeById(id)?.ingredients ?? [];
}

/** Every distinct canonical ingredient name across the dataset, sorted. */
export function getAllIngredientNames(): string[] {
  const names = new Set<string>();
  for (const r of RECIPES) {
    for (const i of r.ingredients) names.add(normalizeIngredient(i.name));
  }
  return [...names].sort();
}

/**
 * Match recipes against the ingredients a user has on hand.
 *
 * @param have     canonical ingredient names the user has (any casing)
 * @param minRatio only return recipes whose match ratio is >= this (default 0)
 * @returns matches sorted by descending match ratio, then fewest missing items
 */
export function searchByIngredients(
  have: string[],
  minRatio = 0,
): RecipeMatch[] {
  const pantry = new Set(have.map(normalizeIngredient));

  const matches: RecipeMatch[] = RECIPES.map((recipe) => {
    const matched: string[] = [];
    const missing: string[] = [];
    for (const i of recipe.ingredients) {
      const key = normalizeIngredient(i.name);
      if (pantry.has(key)) matched.push(key);
      else missing.push(key);
    }
    const total = recipe.ingredients.length;
    const matchRatio = total === 0 ? 0 : matched.length / total;
    return { recipe, matched, missing, matchRatio };
  });

  return matches
    .filter((m) => m.matchRatio >= minRatio)
    .sort(
      (a, b) =>
        b.matchRatio - a.matchRatio || a.missing.length - b.missing.length,
    );
}
