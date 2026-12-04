import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** ESLint en configuration plate (Next.js 16, ESLint 10). */
const config = [
  { ignores: [".pnpm-store/**", ".tools/**", "test-results/**", "playwright-report/**", "data/**"] },
  ...nextVitals, ...nextTs,
];
export default config;
