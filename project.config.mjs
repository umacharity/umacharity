// Single place for deployment settings. Nothing else in the repo names the repo,
// owner or domain: everything is derived from the values below.

// ---- Edit these -------------------------------------------------------------

// The charity's GitHub repository, as "owner/name". The CMS saves edits here,
// and the github.io address is worked out from it. check:launch fails until it's set.
const repo = 'CHARITY-ORG/REPO-NAME';
const branch = 'main';

// Leave empty to publish at https://<owner>.github.io/<name>/.
// At launch, set to the custom domain, e.g. 'www.example.org.uk'. The site then
// moves to the domain root with no other changes (see DEPLOY.md, "Custom domain").
const customDomain = '';

// Optional: URL of an OAuth helper for "Sign in with GitHub" in the CMS.
// Leave empty to use token sign-in (see DEPLOY.md, "CMS login options").
const cmsAuthUrl = '';

// Optional: base URL for large downloads, shown as a hint in the CMS, e.g.
// 'https://github.com/<owner>/<files-repo>/releases/download/files'.
const filesBaseUrl = '';

// ---- Derived (don't edit) ---------------------------------------------------

const [owner = '', name = ''] = repo.split('/');
const userSite = name.toLowerCase() === `${owner.toLowerCase()}.github.io`;

export default {
  repo,
  branch,
  customDomain,
  cmsAuthUrl,
  filesBaseUrl,

  // Preview mode for sharing work in progress. ON only when the build runs with
  // PREVIEW=true (set in .github/workflows/deploy.yml, or `npm run build:preview`).
  // Adds a banner on every page, noindex/nofollow everywhere, robots.txt "Disallow: /",
  // and removes /admin from the build. A plain `npm run build` is never a preview.
  preview: process.env.PREVIEW === 'true',

  // Public origin and path prefix of the site.
  siteUrl: customDomain ? `https://${customDomain}` : `https://${owner.toLowerCase()}.github.io`,
  base: customDomain || userSite ? '/' : `/${name}/`,
};
