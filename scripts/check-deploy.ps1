#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Verify a production deploy on Render and smoke-check the live site.

.DESCRIPTION
    1. Polls the Render API until the deploy for the given commit is live (or failed/timed out).
    2. Runs read-only checks against the live site.
    3. With -StopDev, shuts down the local dev environment once everything passed.

    Requires RENDER_API_KEY (process or user environment variable; never commit it).
    RENDER_SERVICE_ID is optional and defaults to the mixtape-battle-app service.

.PARAMETER Sha
    Commit to wait for. Defaults to origin/main.

.PARAMETER TimeoutMinutes
    How long to wait for the deploy to go live. Default 15.

.PARAMETER StopDev
    Stop the dev Docker containers and dev server after all checks pass (keeps the Actions runner).

.EXAMPLE
    .\scripts\check-deploy.ps1 -StopDev
#>

param(
    [string]$Sha,
    [int]$TimeoutMinutes = 15,
    [string]$SiteUrl = 'https://themixtape.me',
    [switch]$StopDev
)

$ErrorActionPreference = 'Stop'

$apiKey = if ($env:RENDER_API_KEY) { $env:RENDER_API_KEY } else { [Environment]::GetEnvironmentVariable('RENDER_API_KEY', 'User') }
$serviceId = if ($env:RENDER_SERVICE_ID) { $env:RENDER_SERVICE_ID } else { 'srv-d6c9k115pdvs73b8m5ag' }
if (-not $apiKey) { Write-Host '❌ RENDER_API_KEY is not set' -ForegroundColor Red; exit 2 }

if (-not $Sha) {
    git fetch origin main --quiet
    $Sha = (git rev-parse origin/main).Trim()
}
$short = $Sha.Substring(0, 7)
$headers = @{ Authorization = "Bearer $apiKey" }

Write-Host "🔍 Waiting for Render deploy of $short (timeout ${TimeoutMinutes}m)" -ForegroundColor Cyan
$deadline = (Get-Date).AddMinutes($TimeoutMinutes)
$final = $null
$lastStatus = ''
while ((Get-Date) -lt $deadline) {
    $deploys = Invoke-RestMethod -Headers $headers "https://api.render.com/v1/services/$serviceId/deploys?limit=10"
    $match = $deploys | ForEach-Object { $_.deploy } | Where-Object { $_.commit.id -like "$short*" } | Select-Object -First 1
    $status = if ($match) { $match.status } else { 'not_started' }
    if ($status -ne $lastStatus) { Write-Host "   → $status"; $lastStatus = $status }
    if ($status -eq 'live') { $final = $match; break }
    if ($status -in @('build_failed', 'update_failed', 'canceled', 'pre_deploy_failed')) {
        Write-Host "❌ Deploy $short ended with status: $status" -ForegroundColor Red
        exit 1
    }
    Start-Sleep -Seconds 15
}
if (-not $final) { Write-Host "❌ Timed out waiting for $short to go live (last status: $lastStatus)" -ForegroundColor Red; exit 1 }
Write-Host "✅ Deploy $short is live (finished $($final.finishedAt))" -ForegroundColor Green

Write-Host "🌐 Checking $SiteUrl" -ForegroundColor Cyan
$failures = 0
function Test-Site($name, [scriptblock]$check) {
    try {
        $detail = & $check
        Write-Host "   ✅ $name $detail" -ForegroundColor Green
    } catch {
        Write-Host "   ❌ $name - $($_.Exception.Message)" -ForegroundColor Red
        $script:failures++
    }
}
function Get-Status($path) {
    $handler = [System.Net.Http.HttpClientHandler]::new()
    $handler.AllowAutoRedirect = $false
    $client = [System.Net.Http.HttpClient]::new($handler)
    try { [int]$client.GetAsync("$SiteUrl$path").GetAwaiter().GetResult().StatusCode }
    finally { $client.Dispose() }
}

Test-Site 'login page renders' {
    $r = Invoke-WebRequest "$SiteUrl/login" -UseBasicParsing -TimeoutSec 30
    if ($r.StatusCode -ne 200 -or $r.Content -notmatch 'Sign In') { throw "status $($r.StatusCode) or missing sign-in form" }
}
Test-Site 'auth API responds' {
    $r = Invoke-RestMethod "$SiteUrl/api/auth/csrf" -TimeoutSec 30
    if (-not $r.csrfToken) { throw 'no csrfToken' }
}
Test-Site 'admin API rejects anonymous requests' {
    $code = Get-Status '/api/admin/users'
    if ($code -eq 200) { throw "returned $code without a session" }
    "($code)"
}
Test-Site 'protected page redirects anonymous users' {
    $code = Get-Status '/admin'
    if ($code -eq 200) { throw "returned $code without a session" }
    "($code)"
}
Test-Site 'security headers present' {
    $h = (Invoke-WebRequest "$SiteUrl/login" -UseBasicParsing -TimeoutSec 30).Headers
    $missing = @('X-Content-Type-Options', 'X-Frame-Options') | Where-Object { -not $h.ContainsKey($_) }
    if ($missing) { throw "missing: $($missing -join ', ')" }
}

if ($failures -gt 0) {
    Write-Host "❌ $failures live-site check(s) failed - dev environment left running" -ForegroundColor Red
    exit 1
}
Write-Host '✅ All live-site checks passed' -ForegroundColor Green

if ($StopDev) {
    Write-Host '🛑 Shutting down dev environment' -ForegroundColor Cyan
    & "$PSScriptRoot\..\stop-dev.ps1" -KeepRunner
}
