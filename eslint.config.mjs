import { defineConfig, globalIgnores } from "eslint/config";
import markdown from "@eslint/markdown";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.md"],
    plugins: { markdown },
    extends: ["markdown/recommended"],
    language: "markdown/gfm",
    languageOptions: { frontmatter: "yaml" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Prototipo de referencia: no forma parte de la app.
    "references/**",
    // Skills de terceros.
    ".agents/**",
    ".claude/skills/**",
  ]),
]);

export default eslintConfig;
