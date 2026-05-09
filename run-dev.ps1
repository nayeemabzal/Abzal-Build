# run-dev.ps1 — helper to install deps and run dev server for Windows PowerShell
$cwd = Split-Path -Path $MyInvocation.MyCommand.Definition -Parent
Set-Location $cwd

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Host "npm is not found in PATH. Please install Node.js (which includes npm) and re-run this script." -ForegroundColor Yellow
  exit 1
}

Write-Host "Installing dependencies..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "npm install failed." -ForegroundColor Red; exit $LASTEXITCODE }

Write-Host "Starting Vite dev server..." -ForegroundColor Cyan
npm run dev
