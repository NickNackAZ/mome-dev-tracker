'use client'

import { useState } from 'react'
import { Task, CATEGORIES, STATUSES } from '@/lib/supabase'
import { Modal } from './ui'

interface TaskFormProps {
  projectId: string
  task?: Partial<Task>
  teamMembers?: string[]
  onSave: (task: Omit<Task, 'id' | 'created_at' | 'updated_at'>) => void
  onClose: () => void
}

export default function TaskForm({ projectId, task, teamMembers = [], onSave, onClose }: TaskFormProps) {
  const [form, setForm] = useState({
    category: task?.category || 'General',
    phase: task?.phase || '',
    title: task?.title || '',
    description: task?.description || '',
    due_date: task?.due_date || '',
    assigned_to: task?.assigned_to || '',
    status: task?.status || 'Not Started',
    notes: task?.notes || '',
    doc_reference: task?.doc_reference || '',
  })

  function set(key: string, value: string) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) return
    onSave({
      project_id: projectId,
      category: form.category as Task['category'],
      phase: form.phase || undefined,
      title: form.title.trim(),
      description: form.description || undefined,
      due_date: form.due_date || undefined,
      assigned_to: form.assigned_to || undefined,
      status: form.status as Task['status'],
      notes: form.notes || undefined,
      doc_reference: form.doc_reference || undefined,
      source: 'manual',
    })
    onClose()
  }

  return (
    <Modal title={task?.id ? 'Edit Task' : 'Add New Task'} onClose={onClose} size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Category *</label>
            <select className="input-base" value={form.category} onChange={e => set('category', e.target.value)}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Phase</label>
            <input className="input-base" value={form.phase} onChange={e => set('phase', e.target.value)}
              placeholder="Phase 1, Phase 2..." />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">Task / Document Title *</label>
          <input className="input-base" value={form.title} onChange={e => set('title', e.target.value)}
            placeholder="e.g. Risk Management Plan" required />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Assigned To</label>
            {teamMembers.length > 0 ? (
              <select className="input-base" value={form.assigned_to} onChange={e => set('assigned_to', e.target.value)}>
                <option value="">— Unassigned —</option>
                {teamMembers.map(m => <option key={m}>{m}</option>)}
                <option value="__custom">Enter name...</option>
              </select>
            ) : (
              <input className="input-base" value={form.assigned_to} onChange={e => set('assigned_to', e.target.value)}
                placeholder="Team member name" />
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Due Date</label>
            <input type="date" className="input-base" value={form.due_date} onChange={e => set('due_date', e.target.value)} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">Status</label>
          <select className="input-base" value={form.status} onChange={e => set('status', e.target.value)}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">Notes</label>
          <textarea className="input-base min-h-[80px] resize-none" value={form.notes}
            onChange={e => set('notes', e.target.value)} placeholder="Any relevant notes, doc numbers, context..." />
        </div>

        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">Doc Reference</label>
          <input className="input-base" value={form.doc_reference} onChange={e => set('doc_reference', e.target.value)}
            placeholder="e.g. Doc 10972A" />
        </div>

        <div className="flex gap-3 pt-2 border-t border-surface-100">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" className="btn-primary flex-1">
            {task?.id ? 'Save Changes' : 'Add Task'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
