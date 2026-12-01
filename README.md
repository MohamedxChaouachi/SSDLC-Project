# SSDLC-Project

A software factory for a small static blog. AI agents write, test, review and
deploy the code. Humans approve the deploys.

Live site: https://mohamedxchaouachi.github.io/SSDLC-Project/

## The blog

- Built with [Eleventy](https://www.11ty.dev/) 3.
- Posts are Markdown files in `src/posts/`. The home page (`src/index.njk`) lists them, newest first.
- `pathPrefix` is `/SSDLC-Project/`, so links work on GitHub Pages.

```sh
nvm use          # Node version from .nvmrc
npm ci           # install exactly what package-lock.json says
npm run build    # writes the site to _site/
npm start        # local dev server
```

## How a change flows

1. A human writes an issue with acceptance criteria and adds the `agent` label.
2. `agent.yml` starts the coding agent. It works on `agent/issue-<n>` and opens a PR with `Closes #<n>`.
3. `ci.yml` builds the PR, checks that dependencies are pinned and scans the git history for secrets.
4. `review.yml` starts a second agent with a fresh context. It checks the PR against the issue and posts a comment ending in `VERDICT: APPROVE` or `VERDICT: CHANGES REQUESTED`.
5. A human merges the PR into `main`.
6. `deploy.yml` builds the site and waits. A human approves the `github-pages` deployment, and the site goes live.
7. `audit-log.yml` records each of these steps as one JSON line on the `audit-log` branch.

## Harness

The harness is the set of rules that keeps the agents inside safe limits. Each rule is enforced by GitHub or by the workflows, not by trusting the agents.

### Least privilege

- Every workflow starts with `permissions: {}`, so the `GITHUB_TOKEN` can do nothing unless a job asks for a specific permission.
- Each job asks only for what it needs. CI and the build job only read the code. The review job can also write PR comments. The deploy job can write to Pages. Only the audit-log job can push, and it only pushes to the `audit-log` branch.
- The coding agent's workflow token is read-only. It pushes and opens PRs with the Claude GitHub App's token. That token is short-lived, scoped to this repository, and revoked when the job ends.
- Each agent gets a short list of allowed tools. The coding agent can edit files, run `npm install`, `npm ci` and `npm run build`, use a few git commands, view its own issue and run `gh pr create`. It can only push to its own `agent/issue-<n>` branch and cannot edit `.github/`. The reviewing agent can only read files, read the PR and issue, and comment on that one PR.
- Agents have turn limits (`--max-turns`) and job timeouts (15 minutes to code, 10 to review).

### Protected branch

- `main` is protected by a branch ruleset (see the setup steps below). Nobody can push to it directly or force-push it. Every change goes through a pull request, and the `ci` check must pass before merging.
- The coding agent is also blocked before it reaches GitHub. Its only allowed push commands are `git push origin agent/issue-<n>` and `git push -u origin agent/issue-<n>`.
- Agents may not change the harness. The coding agent cannot edit `.github/`, and the reviewer rejects any PR that does. The Claude action also skips its run on a PR whose copy of the workflow differs from the one on `main`.

### Human gate

- Agents never merge and never deploy. A human merges the PR after reading the review verdict.
- The deploy job uses the `github-pages` environment, which has a required reviewer. The job waits in the Actions tab until a human clicks **Approve and deploy**.

### Pinned dependencies

- `package.json` has exact versions only, and `.npmrc` sets `save-exact=true` so `npm install` keeps them exact.
- `package-lock.json` is committed. CI and deploy use `npm ci`, which installs exactly the locked versions and fails if the lock file is out of date.
- CI fails if any version in `package.json` is not exact (`^`, `~`, `*`, `latest`, ranges, URLs).
- The Node version is pinned in `.nvmrc`, and every workflow reads it from there.
- Every GitHub Action is pinned to a full commit SHA, with the version in a comment. A tag can be moved to point at other code; a SHA cannot.
- gitleaks is downloaded at a fixed release (8.30.1) and its SHA-256 checksum is verified before it runs.

### Secrets handling

- No secret is stored in any file. The only secret, `ANTHROPIC_API_KEY`, lives in GitHub Actions secrets and is passed only to the two agent steps.
- GitHub masks secrets in logs. The audit log copies only selected fields such as names, numbers, URLs and states, never tokens or free text.
- CI runs gitleaks over the full git history on every PR and every push to `main`, and fails the build on any finding. `--redact` keeps a found secret out of the CI log.
- `CLAUDE.md` tells agents never to add secrets, and the reviewer checks each diff for them.

### Audit log

- `audit-log.yml` runs on issue, PR, review, workflow-run and deployment events. For each one it appends a JSON line to `audit/audit-log.jsonl` on the `audit-log` branch.
- Each line records when (UTC timestamp), who (actor), what (event and action), which ticket the event served, and links to the issue, PR and run.
- The ticket number comes from the issue itself, from `Closes #N` in the PR body, or from the branch name `agent/issue-N`.
- Writes are serialized with a concurrency group that queues runs instead of dropping them. If another write lands first, the job refetches the branch and retries the push.
- The log lives on its own branch, so it never mixes with site code and never triggers a deploy.

Example line:

```json
{"timestamp":"2026-01-12T09:30:00Z","actor":"claude[bot]","event":"pull_request","action":"opened","ticket":5,"links":{"issue":"https://github.com/MohamedxChaouachi/SSDLC-Project/issues/5","pr":"https://github.com/MohamedxChaouachi/SSDLC-Project/pull/6","audit_run":"https://github.com/MohamedxChaouachi/SSDLC-Project/actions/runs/123"},"details":{"merged":false,"sha":"…"}}
```

## One-time GitHub setup

These settings live in GitHub, not in files, so they must be set by hand:

1. **Pages**: Settings → Pages → Source: **GitHub Actions**.
2. **Environment**: Settings → Environments → `github-pages` → Required reviewers (already set). Keep "Deployment branches" limited to `main`.
3. **Branch ruleset for `main`**: Settings → Rules → Rulesets → New branch ruleset, target `main`, enable "Restrict deletions", "Block force pushes", "Require a pull request before merging" and "Require status checks to pass" with the check `ci`. Leave the bypass list empty.
4. **Label**: create an issue label named `agent`.
5. **Secret**: `ANTHROPIC_API_KEY` in Settings → Secrets and variables → Actions (already set).
