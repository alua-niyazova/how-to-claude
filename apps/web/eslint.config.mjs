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
    // Vendored Claude Code skill/agent scripts — not application code.
    ".claude/**",
    // Generated JMeter HTML report output — not application code.
    "tests/load/jmeter/reports/**",
    // Standalone dev helper scripts run via `node --env-file` — not app code,
    // and they use .ts-extension imports the app's tsconfig disallows.
    "scripts/**",
  ]),
]);

export default eslintConfig;
