import { defineConfig } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: [".next/", "out/", "node_modules/", "next-env.d.ts", ".claude/"],
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Copied upstream files stay as shipped apart from imports (see components/ui/SOURCES.md), so two
    // React Compiler rules they break are named here, file by file, rather than patched in the copy.
    files: ["components/ui/sidebar.tsx"],
    rules: { "react-hooks/purity": "off" },
  },
  {
    files: ["hooks/use-mobile.ts"],
    rules: { "react-hooks/set-state-in-effect": "off" },
  },
]);
