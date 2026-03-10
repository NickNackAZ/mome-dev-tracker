#!/bin/bash
# ============================================================
# MoMe Development Tracking Agent — Setup Script
# GitHub: NickNackAZ | Vercel deployment
# ============================================================

set -e

REPO_NAME="mome-dev-tracker"
GITHUB_USER="NickNackAZ"
APP_DIR="$(pwd)/mome-dev-tracker"

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║     MoMe Development Tracking Agent — Setup         ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""

# ── 1. Check dependencies ────────────────────────────────────
echo "▶ Checking dependencies..."
command -v node >/dev/null 2>&1 || { echo "❌ Node.js not found. Install from https://nodejs.org"; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "❌ npm not found."; exit 1; }
command -v git >/dev/null 2>&1 || { echo "❌ git not found. Install from https://git-scm.com"; exit 1; }

echo "  ✓ Node $(node -v)"
echo "  ✓ npm $(npm -v)"
echo "  ✓ git $(git --version | awk '{print $3}')"

# ── 2. Install GitHub CLI if needed ──────────────────────────
if ! command -v gh >/dev/null 2>&1; then
  echo ""
  echo "⚠  GitHub CLI (gh) not found."
  echo "   Install from: https://cli.github.com"
  echo "   Then run: gh auth login"
  echo ""
  echo "   Alternatively, manually create a GitHub repo named '$REPO_NAME'"
  echo "   under your account ($GITHUB_USER) and run this script again."
  echo ""
  read -p "Press Enter to continue without auto-creating the repo..."
  SKIP_GITHUB=1
fi

# ── 3. Install Vercel CLI if needed ─────────────────────────
if ! command -v vercel >/dev/null 2>&1; then
  echo ""
  echo "▶ Installing Vercel CLI..."
  npm install -g vercel
fi

# ── 4. Copy app files ────────────────────────────────────────
echo ""
echo "▶ Setting up project directory..."
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$APP_DIR"
cp -r "$SCRIPT_DIR/." "$APP_DIR/"
cd "$APP_DIR"

# ── 5. Install npm packages ──────────────────────────────────
echo ""
echo "▶ Installing npm packages (this takes ~1 min)..."
npm install --silent

echo "  ✓ Dependencies installed"

# ── 6. Supabase setup ────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  STEP 1: SUPABASE SETUP"
echo "══════════════════════════════════════════════════════"
echo ""
echo "  1. Go to https://supabase.com and sign in"
echo "  2. Create a new project (name it 'mome-tracker')"
echo "  3. Once created, go to: Settings → API"
echo "  4. Copy your Project URL and anon/public key"
echo "  5. Go to: SQL Editor → paste the contents of supabase/schema.sql"
echo "     and click RUN"
echo ""
read -p "  Enter your Supabase Project URL: " SUPABASE_URL
read -p "  Enter your Supabase anon key: " SUPABASE_ANON_KEY

if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_ANON_KEY" ]; then
  echo ""
  echo "⚠  Supabase credentials not provided."
  echo "   Edit .env.local manually with your credentials before deploying."
  echo ""
else
  cat > .env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
NEXT_PUBLIC_APP_NAME=MoMe Development Tracking Agent
EOF
  echo "  ✓ .env.local created with Supabase credentials"
fi

# ── 7. GitHub repo setup ─────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  STEP 2: GITHUB REPOSITORY"
echo "══════════════════════════════════════════════════════"
echo ""

if [ -z "$SKIP_GITHUB" ]; then
  echo "▶ Creating GitHub repository..."
  if gh auth status >/dev/null 2>&1; then
    gh repo create "$GITHUB_USER/$REPO_NAME" --public --description "MoMe Development Tracking Agent" 2>/dev/null && echo "  ✓ GitHub repo created" || echo "  ⚠  Repo may already exist at https://github.com/$GITHUB_USER/$REPO_NAME"
  else
    echo "  ⚠  Not logged into GitHub CLI. Run: gh auth login"
    echo "  Then manually create: https://github.com/new"
    echo "  Repo name: $REPO_NAME"
  fi
fi

# Init git and push
git init -q
git add -A
git commit -q -m "Initial commit: MoMe Development Tracking Agent"
git branch -M main

echo ""
echo "  ▶ Connecting to GitHub remote..."
git remote remove origin 2>/dev/null || true
git remote add origin "https://github.com/$GITHUB_USER/$REPO_NAME.git"
git push -u origin main 2>&1 | tail -3 && echo "  ✓ Code pushed to GitHub" || echo "  ⚠  Push failed — ensure the repo exists at https://github.com/$GITHUB_USER/$REPO_NAME"

# ── 8. Vercel deployment ─────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  STEP 3: VERCEL DEPLOYMENT"
echo "══════════════════════════════════════════════════════"
echo ""
echo "  You'll be prompted to log into Vercel."
echo "  When asked:"
echo "    - Set up and deploy? → Y"
echo "    - Which scope? → your account"
echo "    - Link to existing project? → N"
echo "    - Project name? → mome-dev-tracker (or any name)"
echo "    - Directory? → ./ (default)"
echo ""
echo "  ⚠  IMPORTANT: After this script, add your environment variables"
echo "     in Vercel Dashboard → Project → Settings → Environment Variables:"
echo "     NEXT_PUBLIC_SUPABASE_URL = $SUPABASE_URL"
echo "     NEXT_PUBLIC_SUPABASE_ANON_KEY = (your anon key)"
echo ""
read -p "  Press Enter to start Vercel deployment..."

vercel --yes 2>&1 | tail -10

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║  ✓  SETUP COMPLETE                                   ║"
echo "╠══════════════════════════════════════════════════════╣"
echo "║                                                      ║"
echo "║  Local dev: cd mome-dev-tracker && npm run dev      ║"
echo "║  Opens at:  http://localhost:3000                    ║"
echo "║                                                      ║"
echo "║  GitHub:    https://github.com/$GITHUB_USER/$REPO_NAME  ║"
echo "║                                                      ║"
echo "║  Next steps:                                         ║"
echo "║  1. Add env vars in Vercel dashboard                 ║"
echo "║  2. Run supabase/schema.sql in Supabase SQL editor   ║"
echo "║  3. Redeploy: vercel --prod                          ║"
echo "║                                                      ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""
