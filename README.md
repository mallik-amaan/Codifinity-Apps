# Codifinity Apps website

A plain static site. There is no build step, framework, or database. Upload the contents of `files/` to your host and the pages work as they are.

## Structure

```text
files/
├── index.html                              Homepage
├── assets/
│   ├── site.css                            Shared styles for the blog and policy pages
│   └── favicon.svg
├── blog/
│   ├── index.html                          Blog listing
│   ├── why-we-built-budget-tracker/
│   │   └── index.html
│   ├── flash-blink-attention-without-sound/
│   │   └── index.html
│   └── nust-gpa-scale-explained/
│       └── index.html
├── privacy-policy/
│   └── index.html                          All app policies in one place
├── budget-tracker/
│   └── privacy-policy/
│       └── index.html                      /budget-tracker/privacy-policy/
├── flash-blink/
│   └── privacy-policy/
│       └── index.html                      /flash-blink/privacy-policy/
└── nust-gpa-calculator/
    └── privacy-policy/
        └── index.html                      /nust-gpa-calculator/privacy-policy/
```

The homepage and the shared page styles use the same tokens: Bricolage Grotesque for headings, DM Sans for body copy, `#F2F5F8` paper, `#12202F` ink, `#2A4BD7` blue, `#FFB020` amber.

## Preview locally

```bash
cd files
python3 -m http.server 8000
```

Open `http://localhost:8000`. Directory URLs such as `/budget-tracker/privacy-policy/` work because the server serves `index.html` from the folder.

## Add a privacy policy for a new app

1. Pick the URL slug for the app, for example `budget-tracker` or `flash-blink`.
2. Copy an existing policy folder:

   ```bash
   cp -r files/budget-tracker/privacy-policy files/my-app/privacy-policy
   ```

3. Edit `files/my-app/privacy-policy/index.html`:
   - Page title and meta description.
   - `h1` and the breadcrumb label.
   - Effective date and "Applies to" line.
   - Every section that describes data, permissions, and third-party services.
   - The policy links in the header and footer if the nesting depth changes.
4. Add the app to `files/privacy-policy/index.html` by copying one `<li>` block and changing the name, description, icon initials, colour, and link.
5. Add it to the "Privacy policies" section on `files/index.html` the same way.
6. Upload the new folder. The policy will be live at:

   ```text
   https://your-domain.com/my-app/privacy-policy/
   ```

Use that exact URL in the Google Play Console and in the app's settings screen.

## Add a blog post

1. Copy an existing post folder:

   ```bash
   cp -r files/blog/why-we-built-budget-tracker files/blog/my-new-post
   ```

2. Edit `files/blog/my-new-post/index.html`: title, description, category, date, read time, article body, and links.
3. Add a card to the `#blog` section on `files/index.html`.
4. Add a row to the `.post-list` on `files/blog/index.html`.
5. Upload the folder. The post will be live at:

   ```text
   https://your-domain.com/blog/my-new-post/
   ```

## Deployment

The site deploys to the existing Cloudflare Worker named `web`, served at:

```text
https://web.codifinityapps.workers.dev/
```

Configuration lives in `wrangler.jsonc`, which publishes the `files/` folder as static assets. There is no build step.

`.github/workflows/deploy.yml` runs on every push to `main` and can also be started manually from the Actions tab.

Before the first workflow run, add these two repository secrets in GitHub under **Settings → Secrets and variables → Actions**:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

The API token needs permission to edit Cloudflare Workers for the account that owns the `web` Worker.

## Email launch list (KV)

The Pakistan passport photo page signs people up for one launch email via `POST /api/notify`, which stores addresses in a Cloudflare KV namespace bound as `NOTIFY`.

One-time setup, from the repo root:

```bash
npx wrangler kv namespace create NOTIFY
```

Paste the returned id into `wrangler.jsonc` under a `kv_namespaces` block with binding `NOTIFY` (the commented-out example is already there), then commit and push.

Until that binding exists, `POST /api/notify` returns `503` JSON (`{"ok":false,"error":"Email signup is not configured yet"}`) and the site still deploys and serves fine.

## Before publishing

The Budget Tracker policy is the final text supplied for the app. The Flash Blink and NUST GPA policies are working drafts. Before publishing, check them against what each app actually does, especially if you add:

- Firebase, analytics, crash reporting, or another ad network.
- Cloud sync, user accounts, or a backend.
- Payments or subscriptions.
- Access to contacts, photos, health data, or location.

Budget Tracker currently uses Firebase Analytics, Crashlytics, Remote Config, and Cloud Messaging, with no ads, no cloud backup, and no paid plans. Backups are exported encrypted files that the user stores themselves. Keep its policy in sync if that setup changes.

Also make sure the policy matches the Data safety answers in the Google Play Console. This is not legal advice, so have the final text reviewed if you are unsure.
