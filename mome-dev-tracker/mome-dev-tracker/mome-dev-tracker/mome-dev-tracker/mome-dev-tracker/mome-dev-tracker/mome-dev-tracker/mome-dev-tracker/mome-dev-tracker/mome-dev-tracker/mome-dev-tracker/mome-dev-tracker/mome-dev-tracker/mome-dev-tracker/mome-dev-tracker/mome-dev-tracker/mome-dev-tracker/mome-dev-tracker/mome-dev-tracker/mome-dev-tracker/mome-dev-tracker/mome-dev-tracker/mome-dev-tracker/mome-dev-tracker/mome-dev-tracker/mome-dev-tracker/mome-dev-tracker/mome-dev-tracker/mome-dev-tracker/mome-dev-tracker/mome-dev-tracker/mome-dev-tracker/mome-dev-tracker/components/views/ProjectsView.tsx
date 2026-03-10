'use client'

import { useState, useRef } from 'react'
import { Task, Project } from '@/lib/supabase'
import { PageHeader, EmptyState, Modal, ProgressBar } from '../ui'
import { parseExcelFile } from '@/lib/parser'
import { FolderOpen, Plus, Upload, Archive, CheckCircle2, Copy, ChevronRight } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'

interface Props {
  projects: Project[]
  activeProject: Project | null
  tasks: Task[]
  onAddProject: (p: any) => Promise<any>
  onAddTask: (t: any) => Promise<any>
  onProjectSelect: (p: Project) => void
  onRefresh: () => void
  [key: string]: any
}

export default function ProjectsView({ projects, activeProject, tasks, onAddProject, onAddTask, onProjectSelect, onRefresh }: Props) {
  const [showCreate, setShowCreate] = useState(false)
  const [showGenerate, setShowGenerate] = useState(false)

  return (
    <div className="p-8 animate-in">
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} project${projects.length !== 1 ? 's' : ''}`}
        actions={
          <>
            <button onClick={() => setShowGenerate(true)} className="btn-secondary">
              <Copy className="w-4 h-4" /> Generate from Previous
            </button>
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> New Project
            </button>
          </>
        }
      />

      <div className="px-8">
        {projects.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="w-7 h-7" />}
            title="No projects yet"
            description="Create your first project or import an existing Excel tracker."
            action={<button onClick={() => setShowCreate(true)} className="btn-primary"><Plus className="w-4 h-4" />Create Project</button>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {projects.map(p => {
              const projectTasks = tasks.filter(t => t.project_id === p.id)
              const complete = projectTasks.filter(t => t.status === 'Complete').length
              const overdue = projectTasks.filter(t => t.status === 'Overdue').length
              const isActive = activeProject?.id === p.id

              return (
                <button
                  key={p.id}
                  onClick={() => onProjectSelect(p)}
                  className={clsx(
                    'card p-5 text-left hover:shadow-elevated hover:-translate-y-0.5 transition-all',
                    isActive && 'border-brand-300 ring-2 ring-brand-500/15'
                  )}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="font-display font-semibold text-surface-900 text-base">{p.name}</div>
                      {p.product_code && <div className="text-xs text-surface-400 font-mono mt-0.5">{p.product_code}</div>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isActive && (
                        <span className="text-xs font-medium text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200">
                          Active
                        </span>
                      )}
                      <span className={clsx(
                        'text-xs font-medium px-2 py-0.5 rounded-full capitalize',
                        p.status === 'active' ? 'bg-emerald-50 text-emerald-700' :
                        p.status === 'completed' ? 'bg-surface-100 text-surface-500' :
                        'bg-amber-50 text-amber-700'
                      )}>
                        {p.status}
                      </span>
                    </div>
                  </div>

                  {p.description && (
                    <p className="text-sm text-surface-500 mb-3 line-clamp-2">{p.description}</p>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-surface-500">
                      <span>{complete}/{projectTasks.length} tasks complete</span>
                      {overdue > 0 && <span className="text-orange-600 font-medium">{overdue} overdue</span>}
                    </div>
                    <ProgressBar
                      value={complete}
                      max={projectTasks.length || 1}
                    />
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateProjectModal
          onSave={onAddProject}
          onAddTask={onAddTask}
          onClose={() => { setShowCreate(false); onRefresh() }}
        />
      )}

      {showGenerate && (
        <GenerateProjectModal
          projects={projects}
          allTasks={tasks}
          onSave={onAddProject}
          onAddTask={onAddTask}
          onClose={() => { setShowGenerate(false); onRefresh() }}
        />
      )}
    </div>
  )
}

function CreateProjectModal({ onSave, onAddTask, onClose }: any) {
  const [form, setForm] = useState({ name: '', description: '', product_code: '', status: 'active' })
  const [importing, setImporting] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    const project = await onSave({
      name: form.name.trim(),
      description: form.description || undefined,
      product_code: form.product_code || undefined,
      status: form.status,
    })

    if (project && selectedFile) {
      setImporting(true)
      try {
        const buf = await selectedFile.arrayBuffer()
        const { tasks } = parseExcelFile(buf)
        for (const t of tasks) {
          await onAddTask({ ...t, project_id: project.id })
        }
        toast.success(`Project created with ${tasks.length} imported tasks`)
      } catch {
        toast.error('Project created but import failed.')
      } finally {
        setImporting(false)
      }
    } else if (project) {
      toast.success('Project created!')
    }
    onClose()
  }

  return (
    <Modal title="Create New Project" onClose={onClose} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">Project Name *</label>
          <input className="input-base" value={form.name}
            onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. USB Pod — MoMe ARC V2" required />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Product Code</label>
            <input className="input-base" value={form.product_code}
              onChange={e => setForm(prev => ({ ...prev, product_code: e.target.value }))}
              placeholder="e.g. USB-POD-001" />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1.5">Status</label>
            <select className="input-base" value={form.status}
              onChange={e => setForm(prev => ({ ...prev, status: e.target.value }))}>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">Description</label>
          <textarea className="input-base" value={form.description}
            onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Brief project description..." rows={2} />
        </div>
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">
            Import Tracker (optional)
          </label>
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-surface-200 rounded-xl p-4 text-center cursor-pointer hover:border-brand-300 hover:bg-brand-50/30 transition-all"
          >
            {selectedFile ? (
              <div className="text-sm text-brand-600 font-medium">✓ {selectedFile.name}</div>
            ) : (
              <>
                <Upload className="w-5 h-5 text-surface-300 mx-auto mb-1" />
                <div className="text-sm text-surface-400">Upload Excel tracker</div>
              </>
            )}
          </div>
          <input ref={fileRef} type="file" accept=".xlsx" className="hidden"
            onChange={e => setSelectedFile(e.target.files?.[0] || null)} />
        </div>
        <div className="flex gap-3 pt-2 border-t border-surface-100">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={importing} className="btn-primary flex-1">
            {importing ? 'Importing...' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function GenerateProjectModal({ projects, allTasks, onSave, onAddTask, onClose }: any) {
  const [sourceProject, setSourceProject] = useState(projects[0]?.id || '')
  const [name, setName] = useState('')
  const [productCode, setProductCode] = useState('')
  const [saving, setSaving] = useState(false)

  const sourceTasks = allTasks.filter((t: Task) => t.project_id === sourceProject)
  const templateCount = sourceTasks.length

  async function generate() {
    if (!name.trim() || !sourceProject) return
    setSaving(true)
    try {
      const project = await onSave({
        name: name.trim(),
        product_code: productCode || undefined,
        status: 'active',
        description: `Generated from project template`,
      })

      if (project) {
        for (const t of sourceTasks) {
          await onAddTask({
            project_id: project.id,
            category: t.category,
            phase: t.phase,
            title: t.title,
            assigned_to: t.assigned_to,
            status: 'Not Started',
            source: 'manual',
          })
        }
        toast.success(`Project generated with ${templateCount} tasks from template`)
      }
      onClose()
    } catch {
      toast.error('Failed to generate project')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Generate from Previous Project" onClose={onClose} size="md">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">Source Project (Template)</label>
          <select className="input-base" value={sourceProject} onChange={e => setSourceProject(e.target.value)}>
            {projects.map((p: Project) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {templateCount > 0 && (
            <p className="text-xs text-surface-400 mt-1">Will copy {templateCount} task templates (all reset to Not Started)</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">New Project Name *</label>
          <input className="input-base" value={name} onChange={e => setName(e.target.value)}
            placeholder="New project name" />
        </div>
        <div>
          <label className="block text-sm font-medium text-surface-700 mb-1.5">Product Code</label>
          <input className="input-base" value={productCode} onChange={e => setProductCode(e.target.value)}
            placeholder="e.g. PROD-002" />
        </div>
        <div className="flex gap-3 pt-2 border-t border-surface-100">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={generate} disabled={saving || !name.trim()} className="btn-primary flex-1">
            {saving ? 'Generating...' : 'Generate Project'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
