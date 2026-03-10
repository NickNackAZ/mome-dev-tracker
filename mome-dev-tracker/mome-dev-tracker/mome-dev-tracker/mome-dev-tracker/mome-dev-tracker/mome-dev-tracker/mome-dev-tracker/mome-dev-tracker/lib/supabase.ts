import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Task = {
  id: string
  project_id: string
  category: 'Regulatory' | 'Engineering' | 'Marketing' | 'Software' | 'General'
  phase?: string
  title: string
  description?: string
  due_date?: string
  assigned_to?: string
  status: 'Not Started' | 'In Progress' | 'Complete' | 'Blocked' | 'Overdue'
  notes?: string
  doc_reference?: string
  source: 'manual' | 'import' | 'meeting'
  meeting_id?: string
  created_at: string
  updated_at: string
}

export type Project = {
  id: string
  name: string
  description?: string
  product_code?: string
  status: 'active' | 'archived' | 'completed'
  created_at: string
  updated_at: string
}

export type Meeting = {
  id: string
  project_id: string
  title: string
  meeting_date: string
  raw_notes?: string
  summary?: string
  created_at: string
}

export type MeetingActionItem = {
  id: string
  meeting_id: string
  project_id: string
  task_id?: string
  description: string
  assigned_to?: string
  due_date?: string
  status: 'Not Started' | 'In Progress' | 'Complete' | 'Blocked' | 'Overdue'
  created_at: string
}

export type TeamMember = {
  id: string
  project_id?: string
  name: string
  role?: string
  email?: string
  is_global: boolean
  created_at: string
}

export const CATEGORIES = ['Regulatory', 'Engineering', 'Marketing', 'Software', 'General'] as const
export const STATUSES = ['Not Started', 'In Progress', 'Complete', 'Blocked', 'Overdue'] as const

export const CATEGORY_COLORS = {
  Regulatory: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', dot: 'bg-purple-500' },
  Engineering: { bg: 'bg-brand-50', text: 'text-brand-700', border: 'border-brand-200', dot: 'bg-brand-500' },
  Marketing: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  Software: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
  General: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', dot: 'bg-slate-400' },
}

export const STATUS_COLORS = {
  'Not Started': { bg: 'bg-slate-100', text: 'text-slate-600' },
  'In Progress': { bg: 'bg-blue-100', text: 'text-blue-700' },
  'Complete': { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  'Blocked': { bg: 'bg-red-100', text: 'text-red-700' },
  'Overdue': { bg: 'bg-orange-100', text: 'text-orange-700' },
}
