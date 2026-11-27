import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import project from './project.config.mjs';
import rehypeTodo from './src/lib/rehype-todo.mjs';

/** Preview builds (PREVIEW=true): drop the CMS from the output. */
const previewSafeguards = {
  name: 'preview-safeguards',
  hooks: {
    'astro:build:done': ({ dir, logger }) => {
      fs.rmSync(new URL('admin/', dir), { recursive: true, force: true });
      logger.info(`Preview build: removed /admin from ${fileURLToPath(dir)}`);
    },
  },
};

export default defineConfig({
  site: project.siteUrl,
  // "/<repo>/" on github.io, "/" on a custom domain. Worked out in project.config.mjs.
  base: project.base,
  trailingSlash: 'always',
  // Welsh can be added later by adding 'cy' here, content under */cy/,
  // UI strings in src/content/ui/cy.yaml and thin route files under src/pages/cy/.
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: project.preview
    ? [previewSafeguards]
    : [sitemap({ filter: (page) => !page.includes('/admin/') })],
  markdown: {
    // rehypeTodo turns placeholder tokens in Markdown bodies into visible boxes.
    processor: unified({ rehypePlugins: [rehypeTodo] }),
  },
});
