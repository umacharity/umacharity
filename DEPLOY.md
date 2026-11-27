# Deploying the website

Hosting is **GitHub Pages**, built and published by GitHub Actions on every push to `main`.
The site is static (plain HTML in `dist/`), so hosting is free. **The charity owns every account
below**, using a shared charity email address rather than a personal one. The developer is
invited as a member and removed at handover.

> Limits and offers are listed as they stood when this was written. Check the provider's
> current terms before relying on them.

## Contents
1. [The one settings file](#1-the-one-settings-file)
2. [GitHub Pages](#2-github-pages)
3. [Preview mode](#3-preview-mode)
4. [Custom domain](#4-custom-domain)
5. [Large files via GitHub Releases](#5-large-files-via-github-releases)
6. [Email: Google Workspace or Microsoft 365 for nonprofits](#6-email)
7. [CMS login options](#7-cms-login-options)
8. [Contact form](#8-contact-form)
9. [Handover checklist](#handover-checklist)

## Accounts the charity needs

| Account | Cost | Used for |
|---|---|---|
| GitHub organisation | Free (see the private repo note in step 2) | Code, content, hosting (Pages), large files (Releases), CMS saves |
| Domain registrar | About £10 to £40 a year | The domain name and its DNS records |
| Google Workspace for Nonprofits *or* Microsoft 365 nonprofit | Free for eligible charities | Email on the domain (send and receive) |
| Form service (e.g. Formspree, Web3Forms, Basin) | Free tier | Contact form messages to a charity inbox |

## 1. The one settings file

Everything deployment-specific is in **`project.config.mjs`**:

```js
const repo = 'CHARITY-ORG/REPO-NAME';   // the charity's GitHub repo, as owner/name
const customDomain = '';                // empty = github.io address; at launch e.g. 'www.charity.org.uk'
const cmsAuthUrl = '';                  // only for "Sign in with GitHub" (option B or C in step 7)
const filesBaseUrl = '';                // optional hint for staff, see step 5
```

The site address and base path are worked out from these values:

| `customDomain` | Site address | Base path |
|---|---|---|
| empty | `https://<owner>.github.io/<repo>/` | `/<repo>/` |
| `www.charity.org.uk` | `https://www.charity.org.uk/` | `/` |

Every link, image, sitemap entry and CMS URL uses that base path, so changing `customDomain` is
the only code change needed to move to the domain. No other file names the repo, owner or domain.

## 2. GitHub Pages

1. **Repo → Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. Push to `main`, or run **Actions → Deploy to GitHub Pages → Run workflow**. The workflow is `.github/workflows/deploy.yml`. It installs, builds and publishes in about two minutes.
3. The address appears on the Pages settings screen and in the workflow run: `https://<owner>.github.io/<repo>/`.

**Private repositories:** GitHub Pages can only publish from a *private* repo on a paid plan (GitHub Team or Enterprise). Free organisations can publish only from public repos. The options are:
- **Apply for GitHub for Nonprofits.** Verified nonprofits get GitHub Team free, which allows Pages from private repos.
- **Make the repo public.** The website content is public anyway. Before doing this, check the history contains nothing private (it shouldn't: no keys or personal data are stored in it).
- **Note:** even from a private repo, the *published site* is public. Private Pages access control needs GitHub Enterprise Cloud.

Free limits: the published site can be up to 1 GB, with a soft limit of 100 GB of traffic a month. Individual files in the repo must be under 100 MB, which is why large documents go in Releases (step 5).

## 3. Preview mode

While the copy is being written, the workflow builds with `PREVIEW: 'true'`. That:
- shows a banner on every page: "Preview – placeholder content, not the live site"
- adds `<meta name="robots" content="noindex, nofollow">` to every page
- sets `robots.txt` to `Disallow: /`
- removes `/admin` from the published site

**At launch:** change `PREVIEW: 'true'` to `'false'` in `.github/workflows/deploy.yml` and push. `npm run check:launch` fails until you do.

On a `github.io/<repo>/` address, search engines read `robots.txt` only at the *root* of `<owner>.github.io`, not inside `/<repo>/`. The noindex tag on every page is what keeps the preview out of search results there. Both work fully once the custom domain is live.

Local preview build: `npm run build:preview`, then `npm run preview`.

## 4. Custom domain

1. Register the domain in the **charity's own registrar account**, with auto-renew on.
2. **Verify the domain with GitHub** (this stops anyone else claiming it): Organisation **Settings → Pages → Add a domain**. Add the TXT record GitHub shows at your registrar, then click **Verify**.
3. At the registrar's DNS settings, add:
   - Apex (`charity.org.uk`), **A** records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - Apex, **AAAA** records (optional, for IPv6): `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - `www`, **CNAME** → `<owner>.github.io`
4. **Repo → Settings → Pages → Custom domain:** enter the domain (e.g. `www.charity.org.uk`) and save. With Actions deployments this setting is used, and no `CNAME` file is needed.
5. Once the DNS check passes, tick **Enforce HTTPS**. The certificate can take up to an hour.
6. Set `customDomain` in `project.config.mjs` to the same domain and push. The base path changes to `/`, and all links follow.

## 5. Large files via GitHub Releases

Large PDFs and other documents are kept out of the website itself. Each resource in the CMS stores a link to its file. The resource page address (`/resources/<slug>/`) never changes, even when the file is replaced.

**Use a separate, public repository for files**, e.g. `<owner>/resources`. Release files in a *private* repo can't be downloaded by the public.

1. Create a public repo, e.g. `resources`, with a short README.
2. **Releases → Draft a new release.** Tag: `files`. Title: "Downloadable resources". Publish it.
3. **Edit the release → attach files** by dragging them in. Each file can be up to 2 GB.
4. The public link is `https://github.com/<owner>/resources/releases/download/files/<file-name>`. Copy it into the resource's **File link** in the CMS, and fill in **File size** (shown next to the file on the release).
5. **Replacing a file without changing the link:** edit the release, delete the old file, and upload the new one with the **same file name**. The link stays the same, so nothing needs changing in the CMS.
6. Optional: set `filesBaseUrl` in `project.config.mjs` to `https://github.com/<owner>/resources/releases/download/files` so the CMS shows staff the pattern.

| Pros | Cons |
|---|---|
| Free, with no stated storage or download caps for normal use | **No inline PDF preview.** GitHub always sends release files as downloads, so the site shows only the download button for them (handled automatically). |
| Files up to 2 GB each; reliable, fast global delivery | Uploading means using github.com, which is slightly technical for staff |
| Same GitHub account as the website, so nothing extra to own | The repo must be public |
| Stable links when replaced with the same file name | Link domain is github.com, not the charity's |

If inline PDF previews become important later, any storage that serves PDFs inline (e.g. a public bucket on a cloud storage service) can be swapped in. Only the **File link** values change, and the code stays the same.

Before launch, test several large PDFs on desktop and on a phone over mobile data (brief section 5).

## 6. Email

Both options give **full mailboxes** that send and receive as `info@<domain>`. Both are free for eligible registered charities, and both need the charity's registration details to apply.

### Option A: Google Workspace for Nonprofits
1. Apply at Google for Nonprofits (UK charities are verified through Google's partner, Goodstack). Approval can take a few days.
2. Activate **Google Workspace for Nonprofits** (the free edition), and verify the domain with a TXT record.
3. At the registrar, add Google's **MX** record(s), the **SPF** TXT record (`v=spf1 include:_spf.google.com ~all`), and **DKIM** (generate it in Admin console → Gmail → Authenticate email).
4. Create the users or groups, e.g. `info@`, `projects@`, `resources@`. Groups or aliases avoid paying for extra users.

### Option B: Microsoft 365 for nonprofits
1. Register at Microsoft for Nonprofits, using the charity number.
2. Claim the **Microsoft 365 Business Basic** grant (free for eligible nonprofits; check the current offer).
3. Add the domain in the Microsoft 365 admin centre. Add the **MX**, **SPF** (`v=spf1 include:spf.protection.outlook.com -all`), **autodiscover** CNAME and **DKIM** CNAME records it lists.
4. Create the mailboxes, or shared mailboxes for `info@` and others. Shared mailboxes are free.

| | Google Workspace | Microsoft 365 |
|---|---|---|
| Pros | Simple admin; Gmail is familiar; Drive and Docs included | Outlook, Word and Excel online included; shared mailboxes are free; strong Office compatibility |
| Cons | Free edition has fewer features than paid tiers; eligibility checks through a partner | Admin centre is more complex; desktop Office apps aren't in Business Basic |

### Both
- Add a **DMARC** record: `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:<an inbox>`. Tighten it to `p=quarantine` once reports look clean.
- Test sending and receiving in both directions, including to Gmail and Outlook addresses (brief section 6).
- A cheap stopgap: many registrars offer free **email forwarding**. It receives only, with no sending as the domain.

## 7. CMS login options

The CMS (Sveltia, at `<site>/admin/`) saves edits as commits to the repo, and needs each editor to prove they have write access. Each editor needs a free GitHub account with **Write** access to the repo (organisation **People → Invite**, then a team with *Write*). Two-factor authentication should be required for the organisation.

`/admin` is removed from preview builds, so editing on the live site starts when `PREVIEW` is `'false'`. Until then, edit locally (option D) or on github.com.

### A. Token sign-in (recommended to start)
Each editor creates a **fine-grained personal access token** on GitHub (Settings → Developer settings → Fine-grained tokens), limited to **this repo only** with **Contents: Read and write**. They paste it once at `/admin` using **Sign in with token**.
- **Pros:** works on GitHub Pages straight away; no extra service, account or cost; access is limited to one repo.
- **Cons:** each editor has to create a token (a one-off 5-minute task with a guide); tokens expire (at most a year) and need renewing; staff must treat the token like a password; the organisation may need to approve fine-grained tokens.

### B. "Sign in with GitHub" using Netlify's free login service
Create a free Netlify account and site used *only* for login, connect a GitHub OAuth App owned by the charity org, and set `cmsAuthUrl` to `https://api.netlify.com`.
- **Pros:** one-click login button; no tokens to manage; free.
- **Cons:** adds a third-party account to own and maintain; depends on Netlify keeping the service; a little more setup. Test it before relying on it.

### C. "Sign in with GitHub" using a self-hosted login helper
Deploy a small open-source helper (e.g. `sveltia-cms-auth`) to a free serverless host, with a GitHub OAuth App owned by the charity org, and set `cmsAuthUrl` to its address.
- **Pros:** one-click login; the charity controls the helper.
- **Cons:** another hosting account; someone must keep it updated; the most technical option.

### D. No web login: local editing or github.com
Editors use **GitHub Desktop** to get a copy of the repo, open `npm run dev` → `/admin` in Chrome or Edge, and choose **Work with Local Repository**. Then they commit and push. Or they edit files directly on github.com.
- **Pros:** nothing to set up or maintain.
- **Cons:** needs software installed and some Git knowledge; editing YAML on github.com risks breaking formatting (the build will fail safely and show the error).

**Recommendation:** start with **A**. If staff find tokens awkward, move to **B** (or **C** if the charity has technical support). Switching is a one-line change to `cmsAuthUrl`.

## 8. Contact form

1. The charity creates a free account with a form service (e.g. Formspree, Web3Forms or Basin), and sets the receiving address to a charity inbox.
2. Paste the form's endpoint URL into the CMS: **Site settings → Contact form → Form service endpoint**. The form is disabled on the site until then.
3. Send a test message.
4. Add the form provider to the privacy notice as a data processor.

## Handover checklist

- [ ] The website repo is in the **charity's GitHub organisation**, and `repo` in `project.config.mjs` matches it
- [ ] At least two charity staff are **owners** of the organisation; two-factor authentication required for all members
- [ ] Pages source set to **GitHub Actions**; the private repo question resolved (nonprofit plan, or public repo)
- [ ] Domain registered in the charity's account, verified with GitHub, DNS set, HTTPS enforced, `customDomain` set
- [ ] `PREVIEW` set to `'false'` in the workflow; live site has no banner and is indexable
- [ ] Public `resources` repo with a `files` release; several large PDFs tested on desktop and mobile
- [ ] Email (Google Workspace or Microsoft 365) set up with MX, SPF, DKIM and DMARC; sending and receiving tested
- [ ] CMS login option chosen and tested by a member of staff; editor guide given
- [ ] Contact form account owned by the charity; test message received
- [ ] Padlet account owned by the charity (brief section 8)
- [ ] `npm run check:launch` passes
- [ ] `npm run check:a11y` passes
- [ ] Developer removed from the GitHub organisation, Padlet and the form service
- [ ] Summary of subscriptions, renewal dates and costs given to trustees
