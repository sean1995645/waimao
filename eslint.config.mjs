import {defineConfig,globalIgnores} from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
export default defineConfig([...nextVitals,...nextTs,
// Webpack's synchronous build loader and its shared tooling use Node CommonJS.
{files:['scripts/*.cjs'],rules:{'@typescript-eslint/no-require-imports':'off'}},globalIgnores(['.next/**','out/**','.wrangler/**','reference/**','playwright-report/**','test-results/**','next-env.d.ts'])]);
