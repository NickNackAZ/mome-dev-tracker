# MoMe Development Tracking Agent

A professional product development tracker for MoMe medical devices. Upload Excel trackers, manage tasks by category, run Meeting Mode for live standups, log AI meeting notes with auto-parsed action items, and export complete design history files.

---

## Quick Start

### Prerequisites
- [Node.js 18+](https://nodejs.org)
- [Git](https://git-scm.com)
- A [Supabase](https://supabase.com) account (free)
- A [Vercel](https://vercel.com) account (free)

### 1. Run the Setup Script

```bash
# Double-click setup.sh or run:
chmod +x setup.sh
./setup.sh
```

The script will:
- Install all dependencies
- Guide you through Supabase setup
- Create the GitHub repository
- Deploy to Vercel

---

## Manual Setup (if script fails)

### Step 1: Install dependencies
```bash
npm install
```

### Step 2: Set up Supabase

1. Go to [supabase.com](https://supabase.com) → New Project
2. Name it `mome-tracker`
3. Go to **SQL Editor** → paste the full contents of `supabase/schema.sql` → **Run**
4. Go to **Settings → API** and copy:
   - Project URL
   - `anon` / `public` key

### Step 3: Configure environment

Copy `.env.local` and fill in your values:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

### Step 4: Run locally
```bash
npm run dev
# Open http://localhost:3000
```

### Step 5: Deploy to Vercel

```bash
npm install -g vercel
vercel login
vercel --prod
```

In Vercel dashboard → your project → **Settings → Environment Variables**, add:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Then redeploy:
```bash
vercel --prod
```

### Step 6: Push to GitHub

```bash
git remote add origin https://github.com/NickNackAZ/mome-dev-tracker.git
git branch -M main
git push -u origin main
```

Connect the GitHub repo to Vercel for auto-deployments on every push.

---

## Features

### 📊 Dashboard
- Overall project progress with completion percentage
- Stats: Complete / In Progress / Overdue / Blocked
- Progress breakdown by category
- Tasks due this week
- Last meeting summary

### ✅ All Tasks
- Filter by category (Regulatory / Engineering / Marketing / Software / General)
- Filter by status with inline status-change dropdowns
- Search by title, notes, or assignee
- Add tasks manually with full form
- Import from Excel (.xlsx) — auto-categorizes based on content
- Edit and delete tasks

### ⚡ Meeting Mode
- Shows overdue items, due-this-week, and last meeting's action items
- Update status and notes in real-time during the meeting
- Batch save all changes at once

### 👥 Meetings
- Log meetings with date and title
- Paste or upload AI meeting notes (.txt, .docx)
- Auto-parses action items with assigned person and due date
- Select which action items to log as tasks
- View full meeting history and notes

### 📁 Projects
- Create new projects with optional Excel import
- Generate a new project from an existing project's task template
- Per-project progress tracking
- Switch between projects from the sidebar

### 📤 Export
- **Excel (.xlsx)**: Summary + All Tasks + per-category sheets + Meetings
- **PDF**: Formatted design history file with cover page, stats, and tables

---

## Excel Import Format

The importer accepts your existing tracker format. It reads:
- Sheets: Any sheet with column headers
- Auto-detects: Category, Phase, Task/Document title, Due Date, Assigned Person, Status, Notes
- Auto-categorizes tasks based on keywords

Works with your current `USB_Pod_Project_Tracker_Dec2025.xlsx` format.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, React, TypeScript |
| Styling | Tailwind CSS |
| Database | Supabase (PostgreSQL) |
| Hosting | Vercel |
| Repository | GitHub |
| Export | jsPDF + jsPDF-AutoTable, SheetJS |
| Fonts | Syne (display), Inter (body) |

---

## Project Structure

```
mome-dev-tracker/
├── app/                    # Next.js app router
│   ├── layout.tsx          # Root layout + fonts
│   ├── page.tsx            # Entry point
│   └── globals.css         # Global styles
├── components/
│   ├── App.tsx             # Main app shell + state
│   ├── Sidebar.tsx         # Navigation sidebar
│   ├── TaskForm.tsx        # Add/edit task modal
│   ├── ui.tsx              # Shared UI components
│   └── views/
│       ├── Dashboard.tsx   # Overview dashboard
│       ├── TasksView.tsx   # Task management
│       ├── MeetingMode.tsx # Live meeting mode
│       ├── MeetingsView.tsx # Meeting log
│       ├── ProjectsView.tsx # Project management
│       └── ExportView.tsx  # Export to PDF/Excel
├── lib/
│   ├── supabase.ts         # Supabase client + types
│   ├── parser.ts           # Excel + meeting notes parser
│   └── export.ts           # PDF + Excel export
├── supabase/
│   └── schema.sql          # Database schema (run once)
├── setup.sh                # One-click setup script
└── .env.local              # Environment variables (fill in)
```

---

## Updating the Tracker

To update tasks from a new Excel file (without losing existing data):
1. Go to **All Tasks** → **Import Excel**
2. Upload the updated file — new tasks will be added

To fully replace tasks: delete existing tasks first from the task list.

---

## Support

For issues: https://github.com/NickNackAZ/mome-dev-tracker/issues
