import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import project from './project.config.mjs';
import rehypeTodo from './src/lib/rehype-todo.mjs';

export default defineConfig({
  site: project.siteUrl,
  trailingSlash: 'always',
  // Welsh can be added later by adding 'cy' here, content under */cy/,
  // UI strings in src/content/ui/cy.yaml and thin route files under src/pages/cy/.
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({ filter: (page) => !page.includes('/admin/') }),
  ],
  markdown: {
    // rehypeTodo turns placeholder tokens in Markdown bodies into visible boxes.
    processor: unified({ rehypePlugins: [rehypeTodo] }),
  },
});
