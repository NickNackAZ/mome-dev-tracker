'use client'

import { useState } from 'react'
import { Task, Project, Meeting, MeetingActionItem, STATUS_COLORS, STATUSES } from '@/lib/supabase'
import { PageHeader, StatusBadge, CategoryBadge, EmptyState } from '../ui'
import { supabase } from '@/lib/supabase'
import { Zap, AlertTriangle, Clock, ChevronDown, CheckCircle2, RefreshCw, Save } from 'lucide-react'
import { format, parseISO, isThisWeek, isPast, startOfWeek, endOfWeek } from 'date-fns'
import clsx from 'clsx'
import toast from 'react-hot-toast'

interface Props {
  activeProject: Project | null
  tasks: Task[]
  meetings: Meeting[]
  onUpdateTask: (id: string, updates: Partial<Task>) => Promise<any>
  onRefresh: () => void
  [key: string]: any
}

export default function MeetingMode({ activeProject, tasks, meetings, onUpdateTask, onRefresh }: Props) {
  const [updates, setUpdates] = useState<Record<string, Partial<Task>>>({})
  const [saving, setSaving] = useState(false)
  const [expandedSection, setExpandedSection] = useState<string>('overdue')

  if (!activeProject) return <div className="p-8 text-surface-400">Select a project first.</div>

  const today = new Date()
  const weekStart = startOfWeek(today, { weekStartsOn: 1 })
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 })

  const overdueTasks = tasks.filter(t =>
    t.status === 'Overdue' || (t.status !== 'Complete' && t.due_date && t.due_date < today.toISOString().split('T')[0])
  )

  const thisWeekTasks = tasks.filter(t => {
    if (t.status === 'Complete') return false
    if (!t.due_date) return false
    const d = parseISO(t.due_date)
    return d >= weekStart && d <= weekEnd
  })

  const lastMeeting = meetings[0]
  const [lastMeetingActions, setLastMeetingActions] = useState<MeetingActionItem[]>([])
  const [loadedActions, setLoadedActions] = useState(false)

  async function loadLastMeetingActions() {
    if (!lastMeeting || loadedActions) return
    const { data } = await supabase
      .from('meeting_action_items')
      .select('*')
      .eq('meeting_id', lastMeeting.id)
    setLastMeetingActions(data || [])
    setLoadedActions(true)
  }

  function queueUpdate(taskId: string, field: string, value: string) {
    setUpdates(prev => ({
      ...prev,
      [taskId]: { ...prev[taskId], [field]: value }
    }))
  }

  async function saveAllUpdates() {
    setSaving(true)
    const entries = Object.entries(updates)
    try {
      for (const [id, patch] of entries) {
        await onUpdateTask(id, patch)
      }
      setUpdates({})
      toast.success(`Saved ${entries.length} update${entries.length !== 1 ? 's' : ''}`)
      onRefresh()
    } catch {
      toast.error('Some updates failed to save.')
    } finally {
      setSaving(false)
    }
  }

  function getTaskValue(task: Task, field: keyof Task): string {
    return (updates[task.id]?.[field] as string) ?? (task[field] as string) ?? ''
  }

  const hasUpdates = Object.keys(updates).length > 0

  const Section = ({ id, title, count, color, icon, children }: any) => (
    <div className="card overflow-hidden mb-4">
      <button
        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-surface-50 transition-colors"
        onClick={() => { setExpandedSection(expandedSection === id ? '' : id); if (id === 'lastmeeting') loadLastMeetingActions() }}
      >
        <div className={clsx('w-2 h-2 rounded-full flex-shrink-0', color)} />
        <span className={clsx('font-display font-semibold', icon)}>{icon}</span>
        <span className="font-display font-semibold text-surface-900">{title}</span>
        <span className="ml-2 text-xs font-mono text-surface-400 bg-surface-100 px-2 py-0.5 rounded-full">{count}</span>
        <ChevronDown className={clsx('w-4 h-4 text-surface-400 ml-auto transition-transform', expandedSection === id && 'rotate-180')} />
      </button>
      {expandedSection === id && (
        <div className="border-t border-surface-100">
          {children}
        </div>
      )}
    </div>
  )

  const TaskRow = ({ task }: { task: Task }) => {
    const currentStatus = (updates[task.id]?.status as string) || task.status
    const currentNotes = (updates[task.id]?.notes as string) ?? (task.notes || '')
    const isDirty = !!updates[task.id]

    return (
      <div className={clsx('px-5 py-3 border-b border-surface-100 last:border-0', isDirty && 'bg-brand-50/40')}>
        <div className="flex items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-surface-800 text-sm">{task.title}</span>
              <CategoryBadge category={task.category} />
              {task.phase && <span className="text-xs text-surface-400 font-mono">{task.phase}</span>}
              {isDirty && <span className="text-xs text-brand-600 font-medium">• unsaved</span>}
            </div>
            {task.assigned_to && (
              <div className="text-xs text-surface-400 mt-0.5">Assigned: {task.assigned_to}</div>
            )}
            {task.due_date && (
              <div className={clsx('text-xs mt-0.5', task.status === 'Overdue' ? 'text-orange-600 font-medium' : 'text-surface-400')}>
                Due: {format(parseISO(task.due_date), 'MMM d, yyyy')}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <select
              value={currentStatus}
              onChange={e => queueUpdate(task.id, 'status', e.target.value)}
              className={clsx(
                'text-xs font-medium px-2.5 py-1.5 rounded-full border-0 cursor-pointer',
                STATUS_COLORS[currentStatus as keyof typeof STATUS_COLORS]?.bg,
                STATUS_COLORS[currentStatus as keyof typeof STATUS_COLORS]?.text
              )}
            >
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-2">
          <input
            className="input-base text-xs py-1.5"
            placeholder="Add/update notes for this meeting..."
            value={currentNotes}
            onChange={e => queueUpdate(task.id, 'notes', e.target.value)}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 animate-in">
      <PageHeader
        title="Meeting Mode"
        subtitle={`Week of ${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d, yyyy')} · ${activeProject.name}`}
        actions={
          hasUpdates ? (
            <button onClick={saveAllUpdates} disabled={saving} className="btn-primary">
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save {Object.keys(updates).length} Update{Object.keys(updates).length !== 1 ? 's' : ''}
            </button>
          ) : null
        }
      />

      <div className="px-8">
        {/* Quick stats for meeting */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Overdue', val: overdueTasks.length, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' },
            { label: 'Due This Week', val: thisWeekTasks.length, color: 'text-brand-600', bg: 'bg-brand-50', border: 'border-brand-200' },
            { label: 'Last Meeting Actions', val: lastMeeting ? '—' : 0, color: 'text-surface-600', bg: 'bg-surface-50', border: 'border-surface-200' },
          ].map(s => (
            <div key={s.label} className={clsx('rounded-2xl border p-4', s.bg, s.border)}>
              <div className={clsx('text-2xl font-display font-bold', s.color)}>{s.val}</div>
              <div className="text-sm text-surface-500 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Overdue section */}
        <Section
          id="overdue"
          title="Overdue Items"
          count={overdueTasks.length}
          color="bg-orange-500"
          icon=""
        >
          {overdueTasks.length === 0 ? (
            <div className="px-5 py-6 text-center text-sm text-surface-400">
              <CheckCircle2 className="w-8 h-8 text-emerald-300 mx-auto mb-2" />
              No overdue items — great work!
            </div>
          ) : (
            overdueTasks.map(t => <TaskRow key={t.id} task={t} />)
          )}
        </Section>

        {/* Due this week */}
        <Section
          id="thisweek"
          title="Due This Week"
          count={thisWeekTasks.length}
          color="bg-brand-500"
          icon=""
        >
          {thisWeekTasks.length === 0 ? (
            <div className="px-5 py-6 text-center text-sm text-surface-400">Nothing due this week.</div>
          ) : (
            thisWeekTasks.map(t => <TaskRow key={t.id} task={t} />)
          )}
        </Section>

        {/* Previous meeting actions */}
        <Section
          id="lastmeeting"
          title={lastMeeting ? `Last Meeting: ${lastMeeting.title}` : 'Previous Meeting Actions'}
          count={lastMeetingActions.length || (lastMeeting ? '—' : 0)}
          color="bg-surface-400"
          icon=""
        >
          {!lastMeeting ? (
            <div className="px-5 py-6 text-center text-sm text-surface-400">No meetings logged yet.</div>
          ) : lastMeetingActions.length === 0 ? (
            <div className="px-5 py-6 text-center text-sm text-surface-400">
              {loadedActions ? 'No action items from last meeting.' : 'Loading...'}
            </div>
          ) : (
            <div className="divide-y divide-surface-100">
              {lastMeetingActions.map(item => (
                <div key={item.id} className="px-5 py-3">
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <div className="text-sm font-medium text-surface-800">{item.description}</div>
                      {item.assigned_to && <div className="text-xs text-surface-400 mt-0.5">{item.assigned_to}</div>}
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        {hasUpdates && (
          <div className="sticky bottom-4 card p-4 border-brand-200 bg-brand-50/90 backdrop-blur-sm flex items-center justify-between">
            <div className="text-sm font-medium text-brand-700">
              {Object.keys(updates).length} unsaved change{Object.keys(updates).length !== 1 ? 's' : ''}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setUpdates({})} className="btn-secondary text-sm">Discard</button>
              <button onClick={saveAllUpdates} disabled={saving} className="btn-primary text-sm">
                {saving ? 'Saving...' : 'Save All Updates'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
