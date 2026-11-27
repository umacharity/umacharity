// Single place for deployment settings that change at handover.
// Nothing else in the repo should hard-code these values.
export default {
  // Final public URL of the site. Change when the charity's domain is agreed.
  // check:launch fails while this is still the example domain.
  siteUrl: 'https://example.org',

  // The charity's GitHub repository, as "owner/name". The CMS saves edits here.
  // This is the ONLY place the repo is named. Replace the placeholder with the
  // real value, e.g. 'charity-org/charity-website'. check:launch fails until you do.
  repo: 'CHARITY-ORG/REPO-NAME',
  branch: 'main',

  // URL of the free OAuth helper (Cloudflare Worker) that lets staff log in
  // to /admin with GitHub. Empty until it's deployed. See DEPLOY.md, "CMS login".
  cmsAuthUrl: '',

  // Public base URL of external file storage for large downloads
  // (planned: a Cloudflare R2 bucket on a subdomain such as files.<domain>).
  // Used only as a hint in the CMS. Each resource stores its own full fileUrl.
  filesBaseUrl: '',
};
