'use client'

import { useState, useRef } from 'react'
import { Task, Project, Meeting, supabase } from '@/lib/supabase'
import { PageHeader, EmptyState, Modal } from '../ui'
import { parseMeetingNotes } from '@/lib/parser'
import { Users, Plus, Upload, FileText, Calendar, ChevronRight, Trash2, CheckCircle2, AlertCircle } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import clsx from 'clsx'
import toast from 'react-hot-toast'

interface Props {
  activeProject: Project | null
  tasks: Task[]
  meetings: Meeting[]
  onAddMeeting: (m: any) => Promise<any>
  onAddTask: (t: any) => Promise<any>
  onRefresh: () => void
  [key: string]: any
}

export default function MeetingsView({ activeProject, tasks, meetings, onAddMeeting, onAddTask, onRefresh }: Props) {
  const [showAdd, setShowAdd] = useState(false)
  const [viewMeeting, setViewMeeting] = useState<Meeting | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!activeProject) return <div className="p-8 text-surface-400">Select a project first.</div>

  return (
    <div className="p-8 animate-in">
      <PageHeader
        title="Meetings"
        subtitle={`${meetings.length} meeting${meetings.length !== 1 ? 's' : ''} · ${activeProject.name}`}
        actions={
          <button onClick={() => setShowAdd(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Log Meeting
          </button>
        }
      />

      <div className="px-8">
        {meetings.length === 0 ? (
          <EmptyState
            icon={<Users className="w-7 h-7" />}
            title="No meetings logged"
            description="Log your weekly touchpoint meetings and AI-generated notes to track action items."
            action={<button onClick={() => setShowAdd(true)} className="btn-primary"><Plus className="w-4 h-4" /> Log First Meeting</button>}
          />
        ) : (
          <div className="space-y-3">
            {meetings.map(m => (
              <button
                key={m.id}
                onClick={() => setViewMeeting(m)}
                className="card w-full p-5 text-left hover:shadow-elevated hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-5 h-5 text-brand-500" />
                    </div>
                    <div>
                      <div className="font-display font-semibold text-surface-900">{m.title}</div>
                      <div className="text-sm text-surface-400 mt-0.5">{m.meeting_date}</div>
                      {m.summary && (
                        <p className="text-sm text-surface-500 mt-2 line-clamp-2">{m.summary}</p>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-surface-300 flex-shrink-0 mt-1" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {showAdd && (
        <AddMeetingModal
          projectId={activeProject.id}
          onSave={onAddMeeting}
          onAddTask={onAddTask}
          onClose={() => { setShowAdd(false); onRefresh() }}
        />
      )}

      {viewMeeting && (
        <MeetingDetailModal
          meeting={viewMeeting}
          onClose={() => setViewMeeting(null)}
        />
      )}
    </div>
  )
}

function AddMeetingModal({ projectId, onSave, onAddTask, onClose }: any) {
  const [step, setStep] = useState<'form' | 'actions'>('form')
  const [form, setForm] = useState({
    title: `Weekly Touchpoint — ${format(new Date(), 'MMM d, yyyy')}`,
    meeting_date: new Date().toISOString().split('T')[0],
    notes: '',
  })
  const [parsedActions, setParsedActions] = useState<any[]>([])
  const [selectedActions, setSelectedActions] = useState<Set<number>>(new Set())
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    setForm(prev => ({ ...prev, notes: text }))
  }

  function parseNotes() {
    if (!form.notes.trim()) { toast.error('Please add meeting notes first.'); return }
    const { actionItems, summary } = parseMeetingNotes(form.notes)
    setParsedActions(actionItems.map((a, i) => ({ ...a, id: i })))
    setSelectedActions(new Set(actionItems.map((_, i) => i)))
    setStep('actions')
  }

  async function saveMeeting() {
    setSaving(true)
    try {
      const { actionItems, summary } = parseMeetingNotes(form.notes)
      const meeting = await onSave({
        project_id: projectId,
        title: form.title,
        meeting_date: form.meeting_date,
        raw_notes: form.notes,
        summary,
      })

      if (meeting && selectedActions.size > 0) {
        const selected = parsedActions.filter(a => selectedActions.has(a.id))
        for (const action of selected) {
          // Add as task
          await onAddTask({
            project_id: projectId,
            category: 'General',
            title: action.description,
            assigned_to: action.assigned_to,
            due_date: action.due_date,
            status: 'Not Started',
            source: 'meeting',
            meeting_id: meeting.id,
          })
          // Also save as action item
          await supabase.from('meeting_action_items').insert({
            meeting_id: meeting.id,
            project_id: projectId,
            description: action.description,
            assigned_to: action.assigned_to,
            due_date: action.due_date,
            status: 'Not Started',
          })
        }
        toast.success(`Meeting saved with ${selected.length} action items logged`)
      } else {
        toast.success('Meeting saved')
      }
      onClose()
    } catch (err: any) {
      toast.error('Failed to save meeting: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Log Meeting" onClose={onClose} size="xl">
      {step === 'form' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Meeting Title</label>
              <input className="input-base" value={form.title}
                onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1.5">Meeting Date</label>
              <input type="date" className="input-base" value={form.meeting_date}
                onChange={e => setForm(prev => ({ ...prev, meeting_date: e.target.value }))} />
            </div>
            <div className="flex items-end">
              <button onClick={() => fileRef.current?.click()} className="btn-secondary w-full">
                <Upload className="w-4 h-4" /> Upload Notes File
              </button>
              <input ref={fileRef} type="file" accept=".txt,.docx,.md" className="hidden" onChange={handleFileUpload} />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Meeting Notes</label>
            <textarea
              className="input-base min-h-[200px] resize-none font-mono text-xs"
              value={form.notes}
              onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
              placeholder={`Paste AI-generated meeting notes here...\n\nThe tool will automatically detect action items like:\n• Action Item: Nick to complete Risk Analysis Report by Feb 28\n• Follow-up: Konstantin to send SW Verification Protocol\n- TODO: Team to confirm manufacturing ramp-up needs`}
            />
          </div>

          <div className="flex gap-3 pt-2 border-t border-surface-100">
            <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            {form.notes.trim() ? (
              <button onClick={parseNotes} className="btn-primary flex-1">
                Parse Action Items →
              </button>
            ) : (
              <button onClick={saveMeeting} disabled={saving} className="btn-primary flex-1">
                {saving ? 'Saving...' : 'Save Meeting'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 p-3 bg-brand-50 rounded-xl border border-brand-200">
            <CheckCircle2 className="w-4 h-4 text-brand-500 flex-shrink-0" />
            <span className="text-sm text-brand-700">
              Found <strong>{parsedActions.length}</strong> action item{parsedActions.length !== 1 ? 's' : ''}. 
              Select which to log as tasks.
            </span>
          </div>

          {parsedActions.length === 0 ? (
            <div className="p-6 text-center text-sm text-surface-400">
              <AlertCircle className="w-8 h-8 text-surface-300 mx-auto mb-2" />
              No action items detected. You can still save the meeting notes.
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {parsedActions.map(action => (
                <label key={action.id} className={clsx(
                  'flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all',
                  selectedActions.has(action.id)
                    ? 'border-brand-300 bg-brand-50'
                    : 'border-surface-200 bg-white hover:bg-surface-50'
                )}>
                  <input
                    type="checkbox"
                    checked={selectedActions.has(action.id)}
                    onChange={e => {
                      const next = new Set(selectedActions)
                      e.target.checked ? next.add(action.id) : next.delete(action.id)
                      setSelectedActions(next)
                    }}
                    className="mt-0.5 accent-brand-600"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-surface-800">{action.description}</div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-surface-400">
                      {action.assigned_to && <span>👤 {action.assigned_to}</span>}
                      {action.due_date && <span>📅 {action.due_date}</span>}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-2 border-t border-surface-100">
            <button onClick={() => setStep('form')} className="btn-secondary">← Back</button>
            <button onClick={saveMeeting} disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : `Save Meeting + ${selectedActions.size} Action Item${selectedActions.size !== 1 ? 's' : ''}`}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function MeetingDetailModal({ meeting, onClose }: { meeting: Meeting; onClose: () => void }) {
  return (
    <Modal title={meeting.title} onClose={onClose} size="xl">
      <div className="space-y-4">
        <div className="text-sm text-surface-400">{meeting.meeting_date}</div>
        {meeting.summary && (
          <div className="p-3 bg-surface-50 rounded-xl">
            <div className="text-xs font-semibold text-surface-500 uppercase mb-1">Summary</div>
            <p className="text-sm text-surface-700">{meeting.summary}</p>
          </div>
        )}
        {meeting.raw_notes && (
          <div>
            <div className="text-xs font-semibold text-surface-500 uppercase mb-1">Full Notes</div>
            <pre className="text-xs text-surface-600 bg-surface-50 rounded-xl p-4 overflow-y-auto max-h-80 whitespace-pre-wrap font-mono">
              {meeting.raw_notes}
            </pre>
          </div>
        )}
      </div>
    </Modal>
  )
}
