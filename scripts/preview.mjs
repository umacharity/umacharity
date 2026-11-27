// npm run build:preview → local preview build in dist/ (banner, noindex, robots Disallow, no /admin).
// Sets PREVIEW=true for this process only, so a plain `npm run build` is never a preview.
// The GitHub Pages workflow sets PREVIEW itself (see .github/workflows/deploy.yml).
import { spawnSync } from 'node:child_process';

const r = spawnSync('npx astro build', { stdio: 'inherit', shell: true, env: { ...process.env, PREVIEW: 'true' } });
process.exit(r.status ?? 1);
