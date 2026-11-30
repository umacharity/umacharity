# Charity website

Static website built with [Astro](https://astro.build). Staff edit content in a browser at `/admin`
([Sveltia CMS](https://github.com/sveltia/sveltia-cms)), and every save is a commit to this repo.
Hosting is **GitHub Pages**: `.github/workflows/deploy.yml` builds and publishes on every push to `main`.
It currently builds in **preview mode** (banner, noindex, no `/admin`). See **[DEPLOY.md](DEPLOY.md)**.

The design brief is kept privately and is not in this repository.

## Run it

Needs Node.js 22 or newer.

```sh
npm install
npm run dev          # http://localhost:4321  (editor at /admin)
npm run build        # builds static files into dist/
npm run preview      # serves dist/ locally
npm run build:preview  # build with the preview banner and noindex (as on GitHub Pages)
```

## Checks

| Command | What it does |
|---|---|
| `npm run todo` | Finds every content placeholder. Writes `content-status.json` and prints a table plus counts by owner and page. |
| `npm run check:launch` | **Pre-launch gate.** Fails if any placeholder remains, any image lacks alt text, any resource lacks a file size or URL, or `project.config.mjs` isn't set. |
| `npm run check:a11y` | Builds, then runs axe-core (WCAG 2.2 A/AA) on every page at desktop and 375 px mobile width, plus a horizontal-scroll check. Uses installed Edge or Chrome. |

## Placeholders

Missing content is never invented. Every gap uses one format:

```
{{TODO:<id> | <what is needed> | <format/length> | <owner>}}
{{IMG:<id> | <intended subject> | <recommended dimensions> | <owner>}}
```

The owner is one of `charity`, `safeguarding`, `designer` or `trustees`. On the page, each
placeholder shows as a dashed box with its id, so nothing unfinished can pass as real content.

## Where things live

```
project.config.mjs         The only place for the repo (owner/name), custom domain, CMS login URL
decisions.yaml             Decisions for the charity (Welsh version, domain, email, Padlet plan…)
src/content/               ALL editable content (YAML and Markdown). The CMS edits these files.
  settings/site.yaml       Charity name, number, address, emails, social links, logo
  ui/en.yaml               Interface wording: menus, buttons, headings
  home/ about/ youth/ portfolio/ contact/   One file per language (en.yaml)
  projects/ resources/ news/ team/ categories/ legal/   One file per entry, in en/
src/content.config.ts      Schema (field types) for every collection
src/views/                 Page layouts (take a `lang` prop)
src/pages/                 Thin route files that call the views
src/components/            Placeholder box, image, cards, badge gallery, header, footer
src/cms/config.ts          CMS fields. Served as /admin/config.yml
src/styles/global.css      Design tokens (colours, type, spacing) and all styles
scripts/                   todo, check-launch, check-a11y
```

## Design rules built in

- **Accessibility:** semantic landmarks, skip link, visible focus, 44 px targets, WCAG AA colour tokens, `prefers-reduced-motion`, and alt text required on every image (the schema rejects images without it).
- **No cookies, no tracking, no third-party requests** on public pages (system fonts, no analytics).
- **Large files** are links to external storage (GitHub Releases in a public `resources` repo). A resource's page address comes from its `slug` and never changes when the file is replaced.
- **Padlet:** private participant Padlets are **never embedded**, because Padlet's embed requires login restrictions to be turned off. Participants get secure links from staff. Only an anonymised example Padlet with fictional content may be embedded on `/youth-programme/portfolio/`.

## Adding Welsh later

Nothing needs restructuring:

1. Add `'cy'` to `locales` in `astro.config.mjs` and to `LANGS` in `src/lib/site.ts`.
2. Copy content: `src/content/*/en.yaml` → `cy.yaml`, and `src/content/*/en/` → `cy/`. Then translate.
3. Add `src/content/ui/cy.yaml` (same keys as `en.yaml`).
4. Copy the route files under `src/pages/` into `src/pages/cy/`, passing `lang="cy"`.
5. Add an `i18n` block to `src/cms/config.ts` so editors see both languages side by side, and a language switcher in the header.
