# Git Workflow & Development Process

How changes get from a branch to production for The Mixtape Band Manager. Deployment details are in [CICD.md](CICD.md).

## Branch Structure

```
main                  ← Production. Every push auto-deploys to Render.
  ├── feature/*       ← New features
  ├── security/*      ← Security improvements
  ├── bugfix/*        ← Bug fixes
  ├── chore/*, docs/*, test/*
  └── hotfix/*        ← Urgent production fixes
```

All work is done on a short-lived branch cut from `main`, reviewed through a pull request, and **squash-merged** to `main`. Nothing is committed directly to `main`. Dependabot opens its own `dependabot/*` branches, which follow the same PR flow.

> The old `develop` integration branch is retired. It stopped at 2026-02-10 and is 101 commits behind `main`. Don't branch from it or merge to it. It is safe to delete once you've confirmed nothing on it is still needed.

---

## Daily Workflow

```powershell
# Start work
git checkout main
git pull
git checkout -b feature/descriptive-name

# Work and commit regularly (Conventional Commits, see below)
git add <files>
git commit -m "feat(scope): description"

# Push and open a pull request
git push -u origin feature/descriptive-name
gh pr create --fill

# After CI is green: squash-merge, which also deploys to production
gh pr merge --squash --delete-branch

# Verify the Render deploy and the live site, then stop the dev environment
.\scripts\check-deploy.ps1 -StopDev
```

### Branch Naming Convention

| Prefix | Purpose | Example |
|--------|---------|---------|
| `feature/` | New features | `feature/admin-dashboard` |
| `security/` | Security improvements | `security/xss-protection` |
| `bugfix/` | Bug fixes | `bugfix/login-error` |
| `hotfix/` | Production emergencies | `hotfix/critical-crash` |
| `chore/` | Maintenance, dependencies, CI | `chore/eslint-10` |
| `docs/` | Documentation | `docs/api-guide` |
| `test/` | Testing additions | `test/auth-coverage` |

---

## Commit Message Convention

Use **Conventional Commits**. The PR title becomes the squash commit message, so it follows the same format and ends with the PR number (GitHub adds it).

### Format
```
<type>(<scope>): <subject>

[optional body]
```

### Types

| Type | Purpose | Example |
|------|---------|---------|
| `feat` | New feature | `feat(auth): Add password policy enforcement` |
| `fix` | Bug fix | `fix(setlist): Correct song ordering after a move` |
| `security` | Security improvement | `security(session): Reduce JWT expiration` |
| `refactor` | Code restructure | `refactor(api): Simplify rate limiting` |
| `docs` | Documentation only | `docs(README): Update deployment instructions` |
| `test` | Adding tests | `test(auth): Add password validation tests` |
| `chore` | Maintenance | `chore(deps): Update Next.js to 15.1.6` |
| `ci` | CI and tooling | `ci: run PR checks on Node 26` |
| `perf` | Performance | `perf(db): Add database indexes` |

### Examples

```bash
# Good commits
git commit -m "feat(songs): Add CSV import functionality"
git commit -m "fix(auth): Prevent duplicate user creation"
git commit -m "security(api): Add rate limiting to signup endpoint"

# Bad commits
git commit -m "fixed stuff"
git commit -m "WIP"
```

---

## Testing Before Merge

**Working rule: test locally, and if everything passes, ship it.** Run the checks below, open the PR, wait for CI, merge (which deploys to production) and verify the deploy, all without pausing for confirmation along the way. Only stop to explain when there is a question to answer or a problem to work out together, such as a failing check that is not clearly caused by the change.

Locally, before opening the PR:

```powershell
npm run lint
npx tsc --noEmit
npm test
npm run build
```

CI then runs the full set on the PR (lint, types, unit tests, dependency audit, secret scan, Semgrep, CodeQL, production build with smoke tests, Docker build). Wait for **All required checks** to pass before merging. See [docs/CI-AND-REVIEW.md](docs/CI-AND-REVIEW.md).

Changes that touch auth, sanitization, dependencies or the database should also be run against the dev environment (`.\start-dev.ps1`) before merging.

---

## Releases and Versioning

Production deploys on every merge, so a "release" is a version marker on `main`:

1. Bump `version` in `package.json` in a PR.
2. After it is merged and the deploy is verified, tag the merge commit:

```powershell
git checkout main
git pull
git tag -a v0.3.9 -m "Version 0.3.9"
git push origin v0.3.9
```

### Semantic Versioning

**Format:** `vMAJOR.MINOR.PATCH`

| Type | When to Increment | Example |
|------|-------------------|---------|
| **MAJOR** | Breaking changes | `v1.0.0` → `v2.0.0` |
| **MINOR** | New features (backward compatible) | `v0.3.0` → `v0.4.0` |
| **PATCH** | Bug fixes only | `v0.3.1` → `v0.3.2` |

The current version is the `version` field in `package.json`.

---

## Emergency Hotfix Process

For critical production bugs, use the same flow with less ceremony. It is still a PR, because CI is the safety net.

```powershell
git checkout main
git pull
git checkout -b hotfix/critical-bug-description

# Fix, test locally
git add <files>
git commit -m "fix(scope): Fix critical bug description"

git push -u origin hotfix/critical-bug-description
gh pr create --fill
# When checks pass:
gh pr merge --squash --delete-branch

.\scripts\check-deploy.ps1 -StopDev
```

If the problem was introduced by a recent merge, reverting is usually faster than fixing. See Rollback in [CICD.md](CICD.md#7-rollback).

---

## Branch Protection

`main` should be protected by a ruleset that requires pull requests and the **All required checks** status. The recommended configuration and the commands to create it are in [docs/CI-AND-REVIEW.md](docs/CI-AND-REVIEW.md#2-manual-steps-to-make-the-checks-mandatory). As of 2026-12-18 no ruleset is active on the repository, so the PR flow above is a convention rather than enforced.

---

## Quick Reference

| Task | Command |
|------|---------|
| Start work | `git checkout main && git pull && git checkout -b feature/name` |
| Open PR | `git push -u origin HEAD && gh pr create --fill` |
| Check PR status | `gh pr checks` |
| Merge (and deploy) | `gh pr merge --squash --delete-branch` |
| Verify deploy + live site, stop dev | `.\scripts\check-deploy.ps1 -StopDev` |
| Tag a release | `git tag -a v1.2.3 -m "Description"; git push origin v1.2.3` |
| Start / stop dev environment | `.\start-dev.ps1` / `.\stop-dev.ps1` |
| View branches | `git branch -a` |

---

## Resources

- [CICD.md](CICD.md) - deployment, verification, rollback
- [docs/CI-AND-REVIEW.md](docs/CI-AND-REVIEW.md) - CI checks and branch ruleset
- [Semantic Versioning](https://semver.org/)
- [Conventional Commits](https://www.conventionalcommits.org/)
