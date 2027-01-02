# CI/CD

Production is hosted on **Render** at https://themixtape.me.

| | |
|---|---|
| Service | `mixtape-battle-app` (`srv-d6c9k115pdvs73b8m5ag`), Docker runtime built from [Dockerfile](Dockerfile), Ohio |
| Database | Render managed PostgreSQL |
| Deploy trigger | Every push to `main` (auto-deploy on commit) |
| Render health check | `/api/health` |

The flow is: **feature branch → pull request → CI passes → squash-merge to `main` → Render builds and deploys → verify with `scripts/check-deploy.ps1`.**

Branching and commit conventions are in [WORKFLOW.md](WORKFLOW.md).

## 1. Develop locally

```powershell
git checkout -b feature/my-feature

.\start-dev.ps1          # dev Postgres + MailHog (Docker) and the Next.js dev server
# App at http://localhost:3000, MailHog at http://localhost:8025
```

`stop-dev.ps1` shuts it down (`-KeepRunner` leaves the GitHub Actions runner alone).

## 2. Check before opening a PR

```powershell
npm run lint
npx tsc --noEmit
npm test
npm run build
```

For a full black-box check of a production build (auth, CSRF, rate limiting, hostile input) against throwaway databases, see `scripts/ci-smoke.sh` and [docs/CI-AND-REVIEW.md](docs/CI-AND-REVIEW.md).

## 3. Pull request

Open a PR against `main`. GitHub Actions ([pr-checks.yml](.github/workflows/pr-checks.yml), [codeql.yml](.github/workflows/codeql.yml)) runs:

- lint, type check and unit tests
- dependency audit, Gitleaks secret scan, Semgrep and CodeQL
- production build with smoke tests
- Docker image build (no push)
- **All required checks**, the aggregate status to wait for

Details, and the recommended branch ruleset for `main`, are in [docs/CI-AND-REVIEW.md](docs/CI-AND-REVIEW.md). Merge with **squash** once everything is green.

## 4. Environment variables

Set in the Render dashboard (service → Environment); never commit real values. [.env.render.example](.env.render.example) lists them. Key ones:

- `DATABASE_URL` - from the Render PostgreSQL instance
- `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_CSRF_TOKEN_SECRET` (generate with `openssl rand -base64 32`)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`
- `LASTFM_API_KEY` (lookups are skipped if unset)
- Optional: `ALLOW_PUBLIC_SIGNUP` (off unless exactly `true`), `TRUSTED_PROXY_HOPS` (default 1), `LOG_LEVEL`

If a change adds or renames a variable, update the Render environment **before** merging.

## 5. Deploy

Merging to `main` is the deploy. Render builds the Docker image, then starts it with [scripts/start.sh](scripts/start.sh), which runs `prisma migrate deploy` before starting the app. If migrations fail the container exits and the deploy fails.

The self-hosted-runner workflow ([deploy.yml](.github/workflows/deploy.yml)) is disabled (manual `workflow_dispatch` only) and is the last remnant of the retired Docker-on-a-Windows-box path; the old `deploy.ps1`, `deploy.sh`, `QUICK_REFERENCE.md` and `SELF_HOSTED_RUNNER_SETUP.md` have been removed.

## 6. Verify the deploy

After every merge to `main`:

```powershell
.\scripts\check-deploy.ps1 -StopDev
```

1. Polls the Render API until the deploy for `origin/main` is `live`. Exits non-zero on `build_failed`, `update_failed`, `canceled`, or after 15 minutes.
2. Runs read-only checks against https://themixtape.me: login page renders, `/api/auth/csrf` responds, `/api/admin/users` and `/admin` reject anonymous requests, security headers present.
3. With `-StopDev`, and only if everything passed, shuts down the dev environment. On any failure the dev environment is left running for debugging.

Options: `-Sha <commit>` to check a specific commit, `-TimeoutMinutes <n>` to change the wait.

**One-time setup:** create a Render API key (Account Settings → API Keys) and store it as a user environment variable. Never commit it or paste it into chat:

```powershell
[Environment]::SetEnvironmentVariable('RENDER_API_KEY', 'PASTE_YOUR_KEY_HERE', 'User')
```

`RENDER_SERVICE_ID` is optional and defaults to the service above. Render does not report deploy status to GitHub, so this script (or the Render dashboard) is how to see it.

Then spot-check by hand when the change touches user-facing behaviour: sign in, load the songs and setlist pages.

## 7. Rollback

- **Preferred:** revert the PR (`git revert <squash-commit>` on a branch, PR, merge). Render redeploys the previous code, and the revert is in git history.
- **Fastest:** in the Render dashboard open the service, pick a previous successful deploy and roll back. Check afterwards whether Render turned auto-deploy off for the service and turn it back on once the fix is merged.

Rolling back code does **not** undo database migrations. For a migration problem, see below.

## 8. Logs and monitoring

- Render dashboard → service → **Logs** (live app and build output) and **Events** (deploy history).
- Deploy status from the command line: `.\scripts\check-deploy.ps1`, or `GET https://api.render.com/v1/services/<id>/deploys?limit=5` with `Authorization: Bearer $RENDER_API_KEY`.
- GitHub Actions runs: https://github.com/CapnSecurity/mixtape-battle/actions
- **Authentication events** are single-line JSON records ([lib/auth-log.ts](lib/auth-log.ts)). In the Render log search, filter on `"type":"auth"`, or on one event such as `login_failed`. Each has a timestamp, `event`, `user` (a keyed `u_xxxxxxxx` reference, never the address), client `ip`, `ua`, and a `reason` for failures. Events: `login_success`, `login_failed`, `logout`, `auth_rate_limited`, `signup_created`, `invite_accepted`, `invite_invalid`, `reset_requested`, `reset_email_sent`, `reset_target_not_found`, `reset_token_invalid`, `password_rejected`, `password_changed`. `ip` is only the real client address if `TRUSTED_PROXY_HOPS` matches the proxy chain in front of the app. Render's log retention is short, so ship logs elsewhere if you need history.

## Troubleshooting

**PR checks fail:** open the failing job in the Actions tab. Run the same checks locally (section 2); `docs/CI-AND-REVIEW.md` shows how to run Semgrep and Gitleaks locally.

**Render build fails (`build_failed`):** read the build log in Render. Reproduce with `docker build -t mixtape-battle-app:test .` locally.

**Deploy never goes live / container restarts:** check the service Logs. The usual causes are a failed migration (see below) or a missing or renamed environment variable.

**Migration issues:** migrations run from `scripts/start.sh` on every container start. To inspect or resolve one, open a Render shell for the service (or run locally against a copy of the database) and use `npx prisma migrate status` or `npx prisma migrate resolve --rolled-back <migration_name>`. `scripts/start.sh` also contains a one-off `migrate resolve` for `20260221023952_add_setlist_table`. See [SECURITY-HARDENING.md](SECURITY-HARDENING.md) for the known baseline-migration caveats.

**Live-site check fails after a deploy:** the script prints which check failed. Look at the Render logs for that time window before deciding to roll back.
