# Mandob GO — publish to GitHub (free hosting + releases)
# Usage:
#   ./infrastructure/publish.ps1 -RepoUrl https://github.com/USER/REPO.git
param(
  [Parameter(Mandatory = $true)]
  [string]$RepoUrl,
  [string]$Branch = "main"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Write-Error "git is not installed. Install Git first: https://git-scm.com/download/win"
}

if (-not (Test-Path ".git")) {
  git init
  git branch -M $Branch
}

git add -A
git commit -m "chore: Mandob GO product release" 2>$null
git remote remove origin 2>$null
git remote add origin $RepoUrl
git push -u origin $Branch

Write-Host ""
Write-Host "Published. Enable GitHub Pages: Settings -> Pages -> Source: GitHub Actions" -ForegroundColor Green
Write-Host "Landing page: https://USER.github.io/REPO/" -ForegroundColor Green
Write-Host "Create a tag to publish APK/desktop: git tag v1.0.0 && git push origin v1.0.0" -ForegroundColor Green