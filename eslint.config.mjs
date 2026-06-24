import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    // Appitte persists state (meal plan, shopping "have" list, favorites) in
    // localStorage with no auth. The standard pattern is to render an empty
    // SSR-safe shell, then hydrate from localStorage in a mount effect guarded
    // by a `hydrated` flag — which necessarily calls setState inside an effect.
    // The Next preset's `set-state-in-effect` rule flags this deliberate
    // pattern as an error. We keep it as a warning so it still surfaces genuine
    // accidental cascades without failing CI on the intended hydration code.
    // Revisit if/when these pages migrate to `useSyncExternalStore`.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);

export default eslintConfig;
