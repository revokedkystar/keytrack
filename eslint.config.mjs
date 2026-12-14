import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const FEATURES = ["photos", "diary", "projects", "progress", "home", "college"];

/** Feature folders may not import each other (CLAUDE.md): shared pieces get promoted to ui/. */
const featureIsolation = FEATURES.map((feature) => ({
  files: [`src/components/${feature}/**/*.{ts,tsx}`],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: FEATURES.filter((other) => other !== feature).map(
              (other) => `@/components/${other}/*`,
            ),
            message:
              "Feature folders must not import each other. Promote shared code to components/ui.",
          },
          {
            group: ["@/lib/db", "@/lib/db/index", "@/lib/db/queries/*", "!@/lib/db/queries/tags"],
            allowTypeImports: true,
            message: "Components never read the database. Fetch in the page and pass data down.",
          },
          {
            group: ["../*", "./*/../*"],
            message: "Use the @/ alias instead of relative parent imports.",
          },
        ],
      },
    ],
  },
}));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-console": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description" },
      ],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "TSEnumDeclaration",
          message: "Use string unions or Zod enums instead of enums.",
        },
      ],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}", "src/lib/**/*.{ts,tsx}", "src/actions/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "TSEnumDeclaration",
          message: "Use string unions or Zod enums instead of enums.",
        },
        {
          selector: "ExportDefaultDeclaration",
          message: "Use named exports outside Next.js special files.",
        },
      ],
    },
  },
  {
    files: [
      "src/components/ui/**/*.{ts,tsx}",
      "src/components/shell/**/*.{ts,tsx}",
      "src/components/charts/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/db", "@/lib/db/index", "@/lib/db/queries/*", "!@/lib/db/queries/tags"],
              allowTypeImports: true,
              message: "Components never read the database. Fetch in the page and pass data down.",
            },
            {
              group: FEATURES.map((feature) => `@/components/${feature}/*`),
              message: "Shared components must not depend on feature folders.",
            },
          ],
        },
      ],
    },
  },
  ...featureIsolation,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "drizzle/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
