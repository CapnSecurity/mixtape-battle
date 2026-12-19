# CI/CD Workflow Documentation

## Overview

This project uses a GitHub Actions workflow for automated builds and deployments.

**Two deployment modes:**
- **Automatic (Recommended)**: Set up a self-hosted runner for push-to-deploy automation
- **Manual**: Deploy on-demand using `deploy.ps1` script

See [SELF_HOSTED_RUNNER_SETUP.md](SELF_HOSTED_RUNNER_SETUP.md) for automatic deployment setup.

## Workflow Steps

### 1. Development (Local)

```bash
# Start new feature
git checkout -b feature/my-feature

# Start dev environment
docker compose up -d

# Application available at http://localhost:3000

# Make changes and test...
```

### 2. Testing & Verification

```bash
# Run tests (when available)
npm test

# Run linting
npm run lint

# Check build
npm run build
```

### 3. Production Baseline & Diff

Before pushing to main, compare your changes:

```bash
# See what changed
git diff main

# Review all changes
git log main..HEAD

# Check for environment variable changes
git diff main -- .env.example
```

### 4. Environment Variables Check

**Required environment variables for production:**
- `DATABASE_URL` - PostgreSQL connection string
- `NEXTAUTH_URL` - Production URL (https://mixtape.levesques.net)
- `NEXTAUTH_SECRET` - Secret for NextAuth (generate with: `openssl rand -base64 32`)
- `EMAIL_SERVER` - SMTP server details
- `EMAIL_FROM` - Sender email address

**Verify `.env.production` exists and is configured on production server**

### 5. Push to Main

```bash
# Merge feature to main
git checkout main
git merge feature/my-feature

# Push to trigger GitHub Actions
git push origin main
```

### 6. GitHub Actions Build & Deploy

> **Production is hosted on Render** ([themixtape.me](https://themixtape.me), service `mixtape-battle-app`, `srv-d6c9k115pdvs73b8m5ag`). Render auto-deploys every push to `main`; the self-hosted-runner `deploy.yml` is disabled (manual `workflow_dispatch` only). The Docker/runner steps below are the legacy path. After any merge to `main`, follow [Verify the Render deploy](#verify-the-render-deploy).

The workflow has two jobs:

**Job 1: Build Verification (GitHub servers)**
1. ✅ Checks out code
2. 🐳 Builds Docker image to verify it compiles
3. ✅ Confirms build succeeds
4. 📝 Generates build summary

**Job 2: Deployment (Self-hosted runner)**
- Only runs if build verification succeeds
- Requires self-hosted runner setup (see below)
- Executes `deploy.ps1` automatically
- Updates production with zero manual intervention

**Monitor at:** https://github.com/CapnSecurity/mixtape-battle/actions

### 7. Deploy to Production

#### Option A: Automatic Deployment (Recommended)

**One-time setup:**
1. Follow [SELF_HOSTED_RUNNER_SETUP.md](SELF_HOSTED_RUNNER_SETUP.md)
2. Install GitHub Actions runner on your production Windows machine
3. Runner automatically deploys when you push to main

**How it works:**
- Push to `main` → Build verifies → Runner deploys → Production updates
- Database migrations run automatically during deployment
- Completely automated, no manual commands needed
- Full logs available in GitHub Actions tab

**Deployment steps performed automatically:**
1. Pull latest code from GitHub
2. Build Docker image with latest changes
3. Stop current containers gracefully
4. Start new containers
5. Wait for health checks to pass
6. **Run database migrations (`prisma migrate deploy`)**
7. Verify deployment success
8. Display logs and status

#### Option B: Manual Deployment

If you haven't set up the self-hosted runner:

**On Windows (local production):**
```powershell
.\deploy.ps1
```

**On Linux server:**
```bash
chmod +x deploy.sh
./deploy.sh
```

### 8. Production Validation

#### Verify the Render deploy

After merging to `main`, run:

```powershell
.\scripts\check-deploy.ps1 -StopDev
```

It does the following:
1. Polls the Render API until the deploy for `origin/main` is `live`. It exits non-zero on `build_failed`, `update_failed`, `canceled`, or after a 15-minute timeout.
2. Runs read-only checks against https://themixtape.me: the login page renders, `/api/auth/csrf` responds, `/api/admin/users` and `/admin` reject anonymous requests, and security headers are present.
3. With `-StopDev`, and only if everything passed, shuts down the dev environment (`stop-dev.ps1 -KeepRunner`: dev Postgres, MailHog and the dev server). On any failure the dev environment is left running for debugging.

Use `-Sha <commit>` to check a specific commit and `-TimeoutMinutes` to change the wait.

**One-time setup:** create a Render API key (Account Settings → API Keys) and store it as a user environment variable. Never commit it or paste it into chat:

```powershell
[Environment]::SetEnvironmentVariable('RENDER_API_KEY', 'PASTE_YOUR_KEY_HERE', 'User')
```

`RENDER_SERVICE_ID` is optional and defaults to `srv-d6c9k115pdvs73b8m5ag`. Render's deploy status is not reported to GitHub, so this script (or the Render dashboard) is the way to see it.

#### Legacy canary tests (Docker production)

Run canary tests:

```powershell
# PowerShell
.\test-production.ps1

# Bash
./test-production.sh
```

Manual checks:
1. ✅ Visit https://mixtape.levesques.net
2. ✅ Test login functionality
3. ✅ Test battle page
4. ✅ Check /api/health endpoint
5. ✅ Verify database connectivity
6. ✅ Check recent logs

### 9. Rollback (if needed)

```bash
# Stop containers
docker compose -f docker-compose.production.yml down

# Revert to previous git commit
git revert HEAD
git push origin main

# Rebuild and redeploy
.\deploy.ps1
```

Or use tagged images:
```bash
# List recent images
docker images ghcr.io/capnsecurity/mixtape-battle

# Use specific tag
docker compose -f docker-compose.production.yml down
docker pull ghcr.io/capnsecurity/mixtape-battle:20260207-abc123
docker tag ghcr.io/capnsecurity/mixtape-battle:20260207-abc123 mixtape-battle-app:latest
docker compose -f docker-compose.production.yml up -d
```

## Environment Setup

### Production Server Setup

```bash
# Clone repository (if not already cloned)
git clone https://github.com/CapnSecurity/mixtape-battle.git
cd mixtape-battle

# Create .env.production file
cp .env.example .env.production
nano .env.production  # Edit with production values

# Make deploy script executable
chmod +x deploy.sh test-production.sh

# Run initial deployment
./deploy.sh
```

## Monitoring & Logs

```bash
# View logs
docker compose -f docker-compose.production.yml logs -f app

# View all container logs
docker compose -f docker-compose.production.yml logs -f

# Check container status
docker compose -f docker-compose.production.yml ps

# Check resource usage
docker stats
```

## Future Enhancements

- [ ] Automated testing in GitHub Actions
- [x] Automated deployment via self-hosted runner (see SELF_HOSTED_RUNNER_SETUP.md)
- [ ] Staging environment
- [ ] Automated rollback on test failures
- [ ] Performance monitoring
- [ ] Error tracking (Sentry integration)
- [ ] Automated database backups before deployment
- [ ] Blue-green deployments
- [ ] Load testing

## Troubleshooting

**Build fails in GitHub Actions:**
- Check the Actions tab for detailed logs
- Ensure all dependencies are in package.json
- Verify Dockerfile syntax

**Deployment fails:**
- Check Docker daemon is running
- Verify .env.production has all required variables
- Check disk space: `df -h`
- Check Docker logs: `docker compose logs`

**Application not responding after deployment:**
1. Check container status: `docker compose ps`
2. Check logs: `docker compose logs app`
3. Verify health endpoint: `curl http://localhost:3000/api/health`
4. Check database connectivity
5. Verify environment variables are loaded

**Database migration issues:**
- Migrations run automatically during deployment via `deploy.ps1`
- Migration command: `docker exec mixtape-app node node_modules/prisma/build/index.js migrate deploy`
- Check migration status: `docker exec mixtape-app node node_modules/prisma/build/index.js migrate status`
- Resolve failed migrations: `docker exec mixtape-app node node_modules/prisma/build/index.js migrate resolve --rolled-back <migration_name>`

**Note:** The deployment uses the direct Prisma binary path because the container runs as a read-only filesystem for security.
