# Fitness Dashboard

A private, single-user fitness/weight/nutrition tracker. Vite + React,
no backend — all data lives in `localStorage` in your browser. See
`~/Projects/CONVENTIONS.md` and the code comments for the reasoning
behind the layering (`data/` → `actions.js` → `components/` → `screens/`).

## Local development

```bash
npm install
npm run dev
```

## Deploying to Netlify

The repo is already set up for it (`netlify.toml`: build command
`npm run build`, publish directory `dist`). Two ways to actually put it
live — both need your own Netlify account, so this is on you to run:

**Option A — connect the Git repo (recommended, auto-deploys on push)**

1. Push this repo to GitHub (or GitLab/Bitbucket).
2. On [app.netlify.com](https://app.netlify.com), "Add new site" →
   "Import an existing project" → pick the repo. Netlify reads
   `netlify.toml` automatically — no settings to fill in.
3. Every push to `main` redeploys automatically.

**Option B — CLI deploy, no Git host needed**

```bash
npm install -g netlify-cli
netlify login          # opens a browser to authorize your account
netlify init            # links this folder to a new or existing Netlify site
npm run build
netlify deploy --prod   # ships the dist/ folder
```

## Sharing with someone else

Whoever opens the deployed URL gets their **own** fresh copy — the app
ships with neutral defaults, not your weight or goals, and their data
lives only in their own browser's `localStorage`. Nothing is shared
between users because there's no backend; two people on the same URL
never see each other's data.

If you want live integrations later (Strava, photo-to-macros via the
Claude API), those need real server-held secrets, which Netlify
Functions can provide — worth revisiting once the static app is live.
