# Deploying the website (for later: nothing here has been done yet)

The site is static. It builds to plain HTML files in `dist/` and costs nothing to host on
Cloudflare's free tier. **The charity creates and owns every account below**, using a shared
charity email address rather than a personal one. The developer is invited as a member and
removed at handover.

> Free-tier limits are listed as they stood when this was written. Check Cloudflare's current
> pricing pages before relying on them.

## Accounts the charity needs

| Account | Cost | Used for |
|---|---|---|
| GitHub organisation (already exists) | Free | Holds the website code and content. The CMS saves edits here. |
| Cloudflare | Free | Pages (hosting), R2 (large files), DNS, Email Routing, Worker (CMS login) |
| Domain registrar | About £10 to £40 a year | The domain name. Cloudflare Registrar sells at cost, or use any UK registrar. |
| Form service (e.g. Formspree, Web3Forms, Basin) | Free tier | Sends contact form messages to the charity's inbox |
| Mailbox provider (only if staff need to *send* from the domain) | Free to low cost | See step 5 |

## 0. One setting to change first

Everything deployment-specific is in **`project.config.mjs`**:

```js
siteUrl: 'https://example.org',      // → the charity's real domain
repo: 'CHARITY-ORG/REPO-NAME',       // → the charity's GitHub repo, as owner/name
branch: 'main',
cmsAuthUrl: '',                      // → the Worker URL from step 4
filesBaseUrl: '',                    // → the R2 public URL from step 3 (optional hint for staff)
```

No other file names the repo, owner or domain. `npm run check:launch` fails until these are set.

## 1. Cloudflare account

1. Go to dash.cloudflare.com and sign up with the charity's shared email address.
2. Turn on two-factor authentication: **My Profile → Authentication**.
3. Add a second charity administrator: **Manage Account → Members → Invite**, with the role *Administrator*.
4. Invite the developer with a narrower role, and remove them at handover.

## 2. Cloudflare Pages (hosting)

1. **Workers & Pages → Create → Pages → Connect to Git.**
2. Authorise Cloudflare's GitHub app **for the charity's organisation only**, and choose the website repository.
3. Use these build settings:
   - Framework preset: **Astro**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `22` (or newer)
4. **Save and Deploy.** The first build gives a `*.pages.dev` address you can test.
5. Every commit to `main` (including CMS edits) rebuilds the site in about a minute. Other branches and pull requests get their own free preview addresses.
6. Free tier: 500 builds a month, unlimited bandwidth, and a 25 MB limit per file. That limit is why large documents go in R2 (step 3).

### Custom domain and DNS

1. Register the domain in the charity's own account. If it's registered elsewhere, add it to Cloudflare under **Websites → Add a site** (Free plan), then change the domain's nameservers at the registrar to the two Cloudflare gives you. This can take up to 24 hours.
2. In the Pages project: **Custom domains → Set up a domain**. Add `<domain>`, and also `www.<domain>` if you want it. Cloudflare creates the DNS records and the HTTPS certificate automatically.
3. Set `siteUrl` in `project.config.mjs` to `https://<domain>` and commit. Page links, the sitemap and sharing tags all use it.

## 3. R2 (large downloads)

Large PDFs and other documents live in R2, not in the website repo. Each resource in the CMS stores the full link to its file. The resource page address (`/resources/<slug>/`) never changes, even when the file is replaced.

1. **R2 Object Storage → Create bucket**, e.g. `charity-files`. Location: automatic (or Europe).
2. In the bucket's **Settings → Public access → Custom domains → Connect domain**, enter `files.<domain>`. This needs the domain on Cloudflare (step 2). Don't enable the `r2.dev` address for production, because it's rate-limited.
3. Optional: under **Settings → CORS policy**, allow `GET` from `https://<domain>`. This only matters if a future feature fetches files with JavaScript. The download button and the PDF preview work without it.
4. Set `filesBaseUrl` in `project.config.mjs` to `https://files.<domain>`.
5. **Uploading a file (staff):** open the bucket, choose **Upload**, then copy the file's public link (`https://files.<domain>/<file-name>`). Paste it into the resource's *File link* field in the CMS, and fill in *File size* (shown in the R2 file list).
6. **Replacing a file:** either upload with the **same file name** (the link stays the same, and nothing changes in the CMS), or upload a new name and paste the new link into the same CMS resource. Either way, the public page address stays the same.
7. Free tier: 10 GB of storage, and no charge for downloads (no egress fees). Individual files can be many GB through the dashboard, which is far more than a PDF needs.
8. Before launch, test the downloads with several large PDFs on a phone over mobile data (brief section 5).

## 4. Worker for CMS login (staff editing at /admin)

Staff edit the site at `https://<domain>/admin/` and log in with their GitHub account. GitHub needs a small "OAuth helper" to complete the login. Sveltia CMS provides a free one that runs as a Cloudflare Worker.

1. **Create a GitHub OAuth App owned by the charity organisation:** GitHub → the organisation's **Settings → Developer settings → OAuth Apps → New OAuth App**.
   - Application name: `<Charity> website editor`
   - Homepage URL: `https://<domain>`
   - Authorization callback URL: `https://<worker-name>.<account>.workers.dev/callback`. You'll know this after step 2. Put a temporary value in, then come back and update it.
   - Save, then **Generate a new client secret**. Keep the Client ID and the secret for step 3.
2. **Deploy the Worker:** open https://github.com/sveltia/sveltia-cms-auth and use its **Deploy to Cloudflare** button. Sign in with the charity's Cloudflare account. This creates a Worker such as `sveltia-cms-auth.<account>.workers.dev`.
3. **Add the secrets:** in Cloudflare, go to **Workers & Pages → (the Worker) → Settings → Variables and Secrets** and add:
   - `GITHUB_CLIENT_ID` = the Client ID
   - `GITHUB_CLIENT_SECRET` = the client secret (type: *Secret*)
   - `ALLOWED_DOMAINS` = `<domain>, *.pages.dev` (only these sites can use the login)
4. Update the OAuth App's callback URL to `https://<worker-url>/callback`.
5. Set `cmsAuthUrl` in `project.config.mjs` to `https://<worker-url>` and commit.
6. **Give staff access:** each editor needs a free GitHub account and **write** access to the repository (organisation **People → Invite**, then add them to a team with *Write* on the repo). Ask editors to turn on two-factor authentication. To remove an editor, remove them from the team.
7. **What staff see:** they go to `/admin/`, click **Sign in with GitHub**, approve once, and then edit. **Save / Publish** commits the change, and the live site updates about a minute later.

Free tier: 100,000 Worker requests a day. A login uses a handful.

For **local editing without any login** (developer only): run `npm run dev`, open `http://localhost:4321/admin/` in Chrome or Edge, and choose **Work with Local Repository**.

## 5. Email Routing (addresses on the domain)

1. **Websites → <domain> → Email → Email Routing → Get started.** Cloudflare adds the MX and SPF DNS records automatically.
2. **Destination addresses:** add the inbox(es) that should receive mail, and click the link in each verification email.
3. **Routing rules:** create `info@<domain>`, `projects@<domain>` and `resources@<domain>` (or whichever the charity chose), each forwarding to a destination inbox.
4. Send a test email to each address from an outside account.
5. **Limits:** Email Routing is **forwarding only**. It receives mail. It can't send or reply *as* `info@<domain>`. If staff need to send from the domain, add a mailbox provider, for example Google Workspace for Nonprofits (free for eligible charities), Microsoft 365 nonprofit grants, or Zoho Mail. Then:
   - follow that provider's DNS steps (MX, SPF, DKIM) and **turn off** Email Routing for any address the mailbox handles
   - add a DMARC record, starting at `v=DMARC1; p=none; rua=mailto:<an inbox>`, then tighten it to `quarantine` once reports look clean.
6. Test sending and receiving in both directions (brief section 6).

## 6. Contact form

1. The charity creates a free account with a form service (e.g. Formspree, Web3Forms or Basin) and sets the receiving address to a charity inbox.
2. Copy the form's endpoint URL into the CMS: **Site settings → Contact form → Form service endpoint**.
3. Send a test message. The form is disabled on the site until the endpoint is set.
4. Add the form provider to the privacy notice as a data processor.

## Handover checklist

- [ ] Confirm the website repo is in the **charity's GitHub organisation**, and `repo` in `project.config.mjs` points to it
- [ ] At least two charity staff are **owners** of the GitHub organisation, with two-factor authentication on
- [ ] Domain registered in the charity's own registrar account, with auto-renew on and renewal cost recorded
- [ ] Cloudflare account owned by the charity email, with a second charity admin and two-factor authentication on
- [ ] Pages project connected to the charity repo, and the custom domain serving over HTTPS
- [ ] R2 bucket on `files.<domain>`, with several large PDFs tested on desktop and mobile
- [ ] Email Routing (and mailbox provider, if used) tested sending and receiving; SPF, DKIM and DMARC in place
- [ ] Sveltia login Worker deployed in the charity's Cloudflare account; OAuth App owned by the charity org; `cmsAuthUrl` set
- [ ] Contact form account owned by the charity; endpoint set; test message received
- [ ] Padlet account owned by the charity (see the brief, section 8)
- [ ] `npm run check:launch` passes
- [ ] `npm run check:a11y` passes
- [ ] Developer removed from GitHub, Cloudflare, Padlet and the form service
- [ ] Summary of subscriptions, renewal dates and costs given to trustees
