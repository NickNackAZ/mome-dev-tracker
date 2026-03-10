'use client'

import { useState, useRef } from 'react'
import { Task, Project, CATEGORIES, STATUSES, CATEGORY_COLORS, STATUS_COLORS } from '@/lib/supabase'
import { PageHeader, CategoryBadge, StatusBadge, EmptyState, Modal } from '../ui'
import TaskForm from '../TaskForm'
import { parseExcelFile } from '@/lib/parser'
import { Plus, Upload, Search, Filter, Edit2, Trash2, CheckSquare, ChevronDown } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import clsx from 'clsx'
import toast from 'react-hot-toast'

interface Props {
  activeProject: Project | null
  tasks: Task[]
  onAddTask: (t: any) => Promise<any>
  onUpdateTask: (id: string, updates: Partial<Task>) => Promise<any>
  onDeleteTask: (id: string) => void
  onRefresh: () => void
  [key: string]: any
}

export default function TasksView({ activeProject, tasks, onAddTask, onUpdateTask, onDeleteTask, onRefresh }: Props) {
  const [activeCategory, setActiveCategory] = useState<string>('All')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!activeProject) return <div className="p-8 text-surface-400">Select a project to view tasks.</div>

  const filtered = tasks.filter(t => {
    if (activeCategory !== 'All' && t.category !== activeCategory) return false
    if (statusFilter !== 'All' && t.status !== statusFilter) return false
    if (search && !t.title.toLowerCase().includes(search.toLowerCase()) &&
        !t.notes?.toLowerCase().includes(search.toLowerCase()) &&
        !t.assigned_to?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const categoryCounts = ['All', ...CATEGORIES].map(c => ({
    label: c,
    count: c === 'All' ? tasks.length : tasks.filter(t => t.category === c).length,
  }))

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)
    try {
      const buf = await file.arrayBuffer()
      const { tasks: parsed } = parseExcelFile(buf)
      let added = 0
      for (const t of parsed) {
        await onAddTask({ ...t, project_id: activeProject.id })
        added++
      }
      toast.success(`Imported ${added} tasks from ${file.name}`)
      onRefresh()
      setShowImportModal(false)
    } catch (err: any) {
      toast.error('Import failed: ' + err.message)
    } finally {
      setImporting(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleStatusChange(task: Task, newStatus: string) {
    await onUpdateTask(task.id, { status: newStatus as Task['status'] })
  }

  const teamMembers = [...new Set(tasks.map(t => t.assigned_to).filter(Boolean))] as string[]

  return (
    <div className="p-8 animate-in">
      <PageHeader
        title="All Tasks"
        subtitle={`${filtered.length} task${filtered.length !== 1 ? 's' : ''} · ${activeProject.name}`}
        actions={
          <>
            <button onClick={() => setShowImportModal(true)} className="btn-secondary">
              <Upload className="w-4 h-4" /> Import Excel
            </button>
            <button onClick={() => setShowAddForm(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> Add Task
            </button>
          </>
        }
      />

      {/* Category tabs */}
      <div className="px-8 mb-5">
        <div className="flex items-center gap-1 bg-surface-100 p-1 rounded-xl w-fit">
          {categoryCounts.map(({ label, count }) => (
            count > 0 || label === 'All' ? (
              <button
                key={label}
                onClick={() => setActiveCategory(label)}
                className={clsx(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                  activeCategory === label
                    ? 'bg-white text-surface-900 shadow-sm'
                    : 'text-surface-500 hover:text-surface-700'
                )}
              >
                {label}
                <span className={clsx(
                  'ml-1.5 text-xs',
                  activeCategory === label ? 'text-surface-500' : 'text-surface-400'
                )}>
                  {count}
                </span>
              </button>
            ) : null
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="px-8 mb-5 flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
          <input
            className="input-base pl-9"
            placeholder="Search tasks..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-base w-44"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="px-8">
        <div className="card overflow-hidden">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="w-7 h-7" />}
              title="No tasks found"
              description="Try adjusting your filters or add a new task."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Phase</th>
                    <th>Task / Document</th>
                    <th>Assigned</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Notes</th>
                    <th className="w-20">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(task => (
                    <tr key={task.id} className={clsx(task.status === 'Overdue' && 'bg-orange-50/50')}>
                      <td><CategoryBadge category={task.category} /></td>
                      <td>
                        <span className="text-xs text-surface-400 font-mono">{task.phase || '—'}</span>
                      </td>
                      <td>
                        <div className="font-medium text-surface-800 max-w-xs">{task.title}</div>
                        {task.doc_reference && (
                          <div className="text-xs text-surface-400 font-mono mt-0.5">{task.doc_reference}</div>
                        )}
                      </td>
                      <td>
                        <span className="text-sm text-surface-600">{task.assigned_to || '—'}</span>
                      </td>
                      <td>
                        {task.due_date ? (
                          <span className={clsx('text-sm', task.status === 'Overdue' ? 'text-orange-600 font-medium' : 'text-surface-600')}>
                            {format(parseISO(task.due_date), 'MMM d, yyyy')}
                          </span>
                        ) : <span className="text-surface-300">—</span>}
                      </td>
                      <td>
                        <select
                          value={task.status}
                          onChange={e => handleStatusChange(task, e.target.value)}
                          className={clsx(
                            'text-xs font-medium px-2.5 py-1 rounded-full border-0 cursor-pointer focus:ring-2 focus:ring-brand-500/20',
                            STATUS_COLORS[task.status]?.bg,
                            STATUS_COLORS[task.status]?.text
                          )}
                        >
                          {STATUSES.map(s => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        <span className="text-xs text-surface-500 line-clamp-2 max-w-[200px]">{task.notes || '—'}</span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1">
                          <button onClick={() => setEditTask(task)} className="btn-ghost p-1.5" title="Edit">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setDeleteConfirm(task.id)} className="btn-ghost p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50" title="Delete">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add task form */}
      {showAddForm && (
        <TaskForm
          projectId={activeProject.id}
          teamMembers={teamMembers}
          onSave={onAddTask}
          onClose={() => setShowAddForm(false)}
        />
      )}

      {/* Edit form */}
      {editTask && (
        <TaskForm
          projectId={activeProject.id}
          task={editTask}
          teamMembers={teamMembers}
          onSave={(data) => onUpdateTask(editTask.id, data)}
          onClose={() => setEditTask(null)}
        />
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <Modal title="Delete Task" onClose={() => setDeleteConfirm(null)} size="sm">
          <p className="text-surface-600 mb-5">This action cannot be undone. Are you sure?</p>
          <div className="flex gap-3">
            <button onClick={() => setDeleteConfirm(null)} className="btn-secondary flex-1">Cancel</button>
            <button
              onClick={() => { onDeleteTask(deleteConfirm); setDeleteConfirm(null) }}
              className="flex-1 btn-primary bg-red-600 hover:bg-red-700"
            >
              Delete
            </button>
          </div>
        </Modal>
      )}

      {/* Import modal */}
      {showImportModal && (
        <Modal title="Import Excel Tracker" onClose={() => setShowImportModal(false)}>
          <div className="space-y-4">
            <p className="text-sm text-surface-600">
              Upload an Excel (.xlsx) tracker file. Tasks will be imported and categorized automatically. 
              Any new items will be added to the existing tracker.
            </p>
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-surface-200 rounded-xl p-8 text-center cursor-pointer hover:border-brand-300 hover:bg-brand-50/30 transition-all"
            >
              <Upload className="w-8 h-8 text-surface-300 mx-auto mb-2" />
              <div className="text-sm font-medium text-surface-600">Click to upload Excel file</div>
              <div className="text-xs text-surface-400 mt-1">.xlsx files only</div>
            </div>
            <input ref={fileRef} type="file" accept=".xlsx" className="hidden" onChange={handleImport} />
            {importing && (
              <div className="text-center text-sm text-brand-600 animate-pulse-soft">Importing tasks...</div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
