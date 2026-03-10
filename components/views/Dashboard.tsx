'use client'

import { Task, Project, Meeting, CATEGORY_COLORS, STATUS_COLORS, CATEGORIES } from '@/lib/supabase'
import { PageHeader, StatCard, CategoryBadge, StatusBadge, ProgressBar, EmptyState } from '../ui'
import { View } from '../App'
import { CheckCircle2, Clock, AlertTriangle, XCircle, TrendingUp, FolderOpen, ChevronRight, Plus } from 'lucide-react'
import { format, isThisWeek, isPast, parseISO } from 'date-fns'
import clsx from 'clsx'

interface Props {
  activeProject: Project | null
  tasks: Task[]
  meetings: Meeting[]
  onViewChange: (v: View) => void
  onAddTask?: any
  onUpdateTask?: any
  onDeleteTask?: any
  onAddProject?: any
  onAddMeeting?: any
  onProjectSelect?: any
  onRefresh?: any
  projects?: Project[]
}

export default function Dashboard({ activeProject, tasks, meetings, onViewChange }: Props) {
  if (!activeProject) {
    return (
      <div className="p-8">
        <EmptyState
          icon={<FolderOpen className="w-7 h-7" />}
          title="No projects yet"
          description="Create your first project to get started tracking development tasks."
          action={
            <button onClick={() => onViewChange('projects')} className="btn-primary">
              <Plus className="w-4 h-4" /> Create Project
            </button>
          }
        />
      </div>
    )
  }

  const total = tasks.length
  const complete = tasks.filter(t => t.status === 'Complete').length
  const inProgress = tasks.filter(t => t.status === 'In Progress').length
  const overdue = tasks.filter(t => t.status === 'Overdue').length
  const blocked = tasks.filter(t => t.status === 'Blocked').length
  const completePct = total > 0 ? Math.round((complete / total) * 100) : 0

  const dueThisWeek = tasks.filter(t =>
    t.due_date && isThisWeek(parseISO(t.due_date)) && t.status !== 'Complete'
  )

  const recentMeeting = meetings[0]

  const categoryStats = CATEGORIES.map(cat => {
    const catTasks = tasks.filter(t => t.category === cat)
    const catComplete = catTasks.filter(t => t.status === 'Complete').length
    return { cat, total: catTasks.length, complete: catComplete }
  }).filter(s => s.total > 0)

  return (
    <div className="p-8 animate-in">
      <PageHeader
        title={activeProject.name}
        subtitle={`Product development tracker · ${completePct}% complete`}
        actions={
          <button onClick={() => onViewChange('tasks')} className="btn-secondary text-sm">
            View All Tasks <ChevronRight className="w-4 h-4" />
          </button>
        }
      />

      {/* Progress banner */}
      <div className="mx-8 mb-8 card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-brand-500" />
            <span className="font-medium text-sm text-surface-700">Overall Progress</span>
          </div>
          <span className="font-display font-bold text-brand-600 text-lg">{completePct}%</span>
        </div>
        <ProgressBar value={complete} max={total} />
        <div className="flex items-center gap-4 mt-2 text-xs text-surface-400">
          <span>{complete} complete</span>
          <span>·</span>
          <span>{total - complete} remaining</span>
          <span>·</span>
          <span>{total} total tasks</span>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4 px-8 mb-8">
        <StatCard
          label="Complete"
          value={complete}
          color="text-emerald-600"
          icon={<CheckCircle2 className="w-6 h-6" />}
          subtext={`${completePct}% of all tasks`}
        />
        <StatCard
          label="In Progress"
          value={inProgress}
          color="text-brand-600"
          icon={<Clock className="w-6 h-6" />}
          subtext="Active tasks"
        />
        <StatCard
          label="Overdue"
          value={overdue}
          color={overdue > 0 ? "text-orange-600" : "text-surface-900"}
          icon={<AlertTriangle className="w-6 h-6" />}
          subtext={overdue > 0 ? "Needs attention" : "All on track"}
        />
        <StatCard
          label="Blocked"
          value={blocked}
          color={blocked > 0 ? "text-red-600" : "text-surface-900"}
          icon={<XCircle className="w-6 h-6" />}
          subtext={blocked > 0 ? "Requires action" : "None blocked"}
        />
      </div>

      <div className="grid grid-cols-3 gap-6 px-8">
        {/* Category breakdown */}
        <div className="col-span-2 card p-5">
          <h3 className="font-display font-semibold text-surface-900 mb-4">Progress by Category</h3>
          <div className="space-y-4">
            {categoryStats.length === 0 && (
              <p className="text-sm text-surface-400">No tasks yet. Import or add tasks to get started.</p>
            )}
            {categoryStats.map(({ cat, total: t, complete: c }) => {
              const pct = t > 0 ? Math.round((c / t) * 100) : 0
              const colors = CATEGORY_COLORS[cat as keyof typeof CATEGORY_COLORS]
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between mb-1.5">
                    <CategoryBadge category={cat as Task['category']} />
                    <div className="flex items-center gap-3 text-sm text-surface-500">
                      <span>{c}/{t}</span>
                      <span className="font-semibold text-surface-700 w-10 text-right">{pct}%</span>
                    </div>
                  </div>
                  <ProgressBar
                    value={c}
                    max={t}
                    color={colors.dot.replace('bg-', 'bg-')}
                  />
                </div>
              )
            })}
          </div>
        </div>

        {/* This week + recent meeting */}
        <div className="space-y-4">
          {/* Due this week */}
          <div className="card p-5">
            <h3 className="font-display font-semibold text-surface-900 mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-500" />
              Due This Week
              {dueThisWeek.length > 0 && (
                <span className="ml-auto text-xs font-mono bg-brand-50 text-brand-600 px-2 py-0.5 rounded-full">
                  {dueThisWeek.length}
                </span>
              )}
            </h3>
            {dueThisWeek.length === 0 ? (
              <p className="text-sm text-surface-400">Nothing due this week 🎉</p>
            ) : (
              <div className="space-y-2">
                {dueThisWeek.slice(0, 5).map(t => (
                  <div key={t.id} className="flex items-start gap-2 py-1.5 border-b border-surface-100 last:border-0">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-surface-800 truncate">{t.title}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <StatusBadge status={t.status} />
                        {t.assigned_to && <span className="text-xs text-surface-400">{t.assigned_to}</span>}
                      </div>
                    </div>
                    {t.due_date && (
                      <span className="text-xs text-surface-400 flex-shrink-0 mt-0.5">
                        {format(parseISO(t.due_date), 'MMM d')}
                      </span>
                    )}
                  </div>
                ))}
                {dueThisWeek.length > 5 && (
                  <button onClick={() => onViewChange('meeting-mode')} className="text-xs text-brand-600 hover:text-brand-700 font-medium">
                    +{dueThisWeek.length - 5} more →
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Last meeting */}
          <div className="card p-5">
            <h3 className="font-display font-semibold text-surface-900 mb-3">Last Meeting</h3>
            {!recentMeeting ? (
              <p className="text-sm text-surface-400">No meetings recorded yet.</p>
            ) : (
              <div>
                <div className="text-sm font-medium text-surface-800">{recentMeeting.title}</div>
                <div className="text-xs text-surface-400 mt-0.5">{recentMeeting.meeting_date}</div>
                {recentMeeting.summary && (
                  <p className="text-xs text-surface-500 mt-2 line-clamp-3">{recentMeeting.summary}</p>
                )}
                <button
                  onClick={() => onViewChange('meetings')}
                  className="mt-3 text-xs text-brand-600 hover:text-brand-700 font-medium"
                >
                  View all meetings →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
