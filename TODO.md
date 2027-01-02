# Mixtape Battle - TODO List

## Immediate Priorities

### Security Hardening
- [x] Password policy enforcement (v0.3.1)
- [x] Session security hardening (v0.3.1)
- [x] Admin role management (v0.3.1)
- [x] Account enumeration prevention (v0.3.2)
- [x] Error message sanitization (v0.3.2)
- [x] Input validation & XSS protection (v0.3.3)
- [x] ~~Email verification~~ (Not needed - invite system already verifies emails)

### Git Workflow Migration
- [x] Migrate `release/v0.3.0` to `main` branch ✅
- [x] Create `develop` branch ✅
- [x] Set GitHub default branch to `main` ✅
- [x] Clean up old release branches ✅
- [x] Update WORKFLOW.md documentation ✅

## Backlog (Prioritized)

### Deploy & Repo Cleanup (follow-ups from 2026-12-18)
- [x] Make `/api/health` a real health check: added to the public paths in `middleware.ts` and asserted in `scripts/smoke-test.mjs`
- [x] Added and enabled the `Protect main` ruleset (id 31077716): PR required, `All required checks` must pass and be up to date, no deletion or force pushes, no bypass; steps in `docs/CI-AND-REVIEW.md`
- [x] Delete the retired `develop` branch (it had no commits that `main` lacked; it was at `c7004277`)
- [x] Clean up Docker/self-hosted-runner leftovers: removed `QUICK_REFERENCE.md`, `SELF_HOSTED_RUNNER_SETUP.md`, `deploy.sh` (`deploy.ps1` was already gone)
- [x] Deleted `.github/workflows/deploy.yml`; no self-hosted runner is registered on the repo (the git-ignored local `actions-runner/` folder can be deleted from the machine)
- [x] CodeQL `js/http-to-file-access` alerts #8-#10 dismissed as false positives (cache filename is restricted to `[a-z0-9-_]` under a fixed directory)

### High Impact / Short Time
- [ ] Docker rootless mode (defer until cloud migration)
- [ ] Add monitoring/logging service
- [ ] Set up CI/CD pipeline

### Medium Impact / Short Time
- [ ] Add integration tests
- [ ] Database connection SSL/TLS (deprioritized for Docker-only network)

### Medium Impact / Longer Time
- [ ] **Battle System Revamp** (In Progress)
  - User settings for battle preferences (genre, decade, artist)
  - Weighted random selection based on preferences
  - Smart pairing algorithm (avoid repeat battles)
  - Battle history tracking
  - Skip functionality with cooldown
- [ ] **Voting to Expel Songs**
  - Community voting system to remove songs from battle pool
  - Threshold-based expulsion (e.g., 10+ expel votes)
  - Admin review interface for flagged songs
  - Prevent abuse with rate limiting

### Low Impact / Longer Time
- [ ] Battle vote limits (when user base grows)
  - 100 votes per day per user
  - 5-second cooldown between votes
  - 3 votes max per song pairing

### Cloud Planning
- [ ] Plan migration to cloud hosting (Render)

## Completed ✅

### Version 0.3.6 (February 6, 2026)
- ✅ Session token rotation (JWT `iat`/`exp` refresh on `updateAge`)

### Version 0.3.5 (February 6, 2026)
- ✅ CSRF protection for critical POST/DELETE actions
- ✅ CSRF token endpoint and client hook
- ✅ Admin-only protection for update-links
- ✅ Battle vote endpoint now requires auth

### Version 0.3.4 (February 6, 2026)
- ✅ Enhanced security headers (nginx)
- ✅ Content-Security-Policy with strict resource loading rules
- ✅ Referrer-Policy for privacy protection
- ✅ Permissions-Policy to restrict browser features

### Version 0.3.3 (February  6, 2026)
- ✅ XSS protection with DOMPurify
- ✅ Input validation and sanitization
- ✅ Song input validation (title, artist, album, year)
- ✅ HTML tag stripping from user inputs
- ✅ Results page expanded to show ALL songs
- ✅ Top 10 badges added to results page

### Version 0.3.2 (February 6, 2026)
- ✅ Account enumeration prevention (signup, password reset)
- ✅ Error message sanitization (6 API routes)
- ✅ Error handling utility library
- ✅ Nginx-based maintenance mode
- ✅ Maintenance mode toggle scripts (PowerShell + Bash)
- ✅ Custom branded maintenance page

### Version 0.3.1 (February 6, 2026)
- ✅ Admin role toggle functionality
- ✅ Password policy enforcement (8+ chars, upper, lower, number, special)
- ✅ Session security (7-day expiration, secure cookies)
- ✅ Comprehensive rate limiting
- ✅ Security testing suite

### Version 0.3.0 (Previous)
- ✅ Password reset feature
- ✅ Admin password reset UI
- ✅ Middleware authentication fixes
- ✅ Settings page token verification

---

**Last Updated:** February 10, 2026
