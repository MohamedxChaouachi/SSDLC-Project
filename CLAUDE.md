# Rules for AI agents in this repository

This repository is a software factory. AI agents write, review and ship a small
Eleventy blog. Humans approve deploys. These rules apply to every agent run.

## Work only on the ticket

- Your ticket is the GitHub issue you were started for. Do exactly what it asks
  and meet every acceptance criterion. Do nothing else.
- Do not refactor, reformat or "improve" files the ticket does not need.
- Work on the branch `agent/issue-<number>`. Never push to `main`.
- Open one pull request whose body contains `Closes #<number>`.
- If the ticket is unclear or asks for something these rules forbid, stop and
  say so in your output instead of guessing.

## Never touch `.github/`

- Do not create, edit or delete anything under `.github/` (workflows, actions,
  settings). The harness is maintained by humans only.
- A pull request that changes `.github/` is rejected by the reviewing agent.

## Never add secrets

- Never write API keys, tokens, passwords, private keys or credentials into any
  file, commit message, PR body or comment.
- Do not add `.env` files. Secrets live in GitHub Actions secrets only.
- CI runs gitleaks over the full git history and fails on any finding.

## Keep dependencies pinned

- Every version in `package.json` must be exact, for example `"3.1.8"`. Never use
  `^`, `~`, `*`, ranges, `latest`, URLs or git refs.
- Add a dependency only if the ticket needs it, with
  `npm install <name>@<exact-version>` (`.npmrc` sets `save-exact=true`).
- Always commit the updated `package-lock.json` with `package.json`.
- Do not change the Node version in `.nvmrc` unless the ticket asks for it.

## Project layout

- `src/posts/*.md`: blog posts (front matter: `title`, `date`).
- `src/index.njk`: home page listing posts.
- `src/_includes/layouts/`: page layouts.
- `eleventy.config.js`: Eleventy config. `pathPrefix` is `/SSDLC-Project/` for
  GitHub Pages. Use root-relative links (`/posts/...`); the HTML base plugin adds
  the prefix.
- Check your work with `npm run build`. Output goes to `_site/` (not committed).
