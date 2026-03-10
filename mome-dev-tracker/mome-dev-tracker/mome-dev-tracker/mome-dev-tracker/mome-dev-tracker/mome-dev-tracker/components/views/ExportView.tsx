'use client'

import { useState } from 'react'
import { Task, Project, Meeting } from '@/lib/supabase'
import { PageHeader, CategoryBadge, ProgressBar } from '../ui'
import { exportToExcel, exportToPDF } from '@/lib/export'
import { Download, FileText, Table, CheckCircle2, Clock, AlertTriangle, XCircle } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'

interface Props {
  activeProject: Project | null
  tasks: Task[]
  meetings: Meeting[]
  [key: string]: any
}

export default function ExportView({ activeProject, tasks, meetings }: Props) {
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null)

  if (!activeProject) return <div className="p-8 text-surface-400">Select a project first.</div>

  const complete = tasks.filter(t => t.status === 'Complete').length
  const inProgress = tasks.filter(t => t.status === 'In Progress').length
  const overdue = tasks.filter(t => t.status === 'Overdue').length
  const blocked = tasks.filter(t => t.status === 'Blocked').length

  async function handleExportExcel() {
    setExporting('xlsx')
    try {
      exportToExcel(activeProject, tasks, meetings)
      toast.success('Excel file downloaded')
    } catch (err: any) {
      toast.error('Export failed: ' + err.message)
    } finally {
      setExporting(null)
    }
  }

  async function handleExportPDF() {
    setExporting('pdf')
    try {
      await exportToPDF(activeProject, tasks, meetings)
      toast.success('PDF downloaded')
    } catch (err: any) {
      toast.error('PDF export failed: ' + err.message)
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="p-8 animate-in">
      <PageHeader
        title="Export Design History"
        subtitle="Generate complete design history file for project closure and DHF inclusion"
      />

      <div className="px-8 max-w-4xl">
        {/* Preview card */}
        <div className="card p-6 mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-xl text-surface-900">{activeProject.name}</h2>
              {activeProject.product_code && (
                <div className="text-sm text-surface-400 font-mono mt-0.5">{activeProject.product_code}</div>
              )}
            </div>
            <span className={clsx(
              'text-sm font-medium px-3 py-1 rounded-full capitalize',
              activeProject.status === 'active' ? 'bg-emerald-50 text-emerald-700' :
              activeProject.status === 'completed' ? 'bg-brand-50 text-brand-700' :
              'bg-surface-100 text-surface-500'
            )}>
              {activeProject.status}
            </span>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              { label: 'Complete', value: complete, color: 'text-emerald-600', icon: <CheckCircle2 className="w-4 h-4" />, bg: 'bg-emerald-50' },
              { label: 'In Progress', value: inProgress, color: 'text-brand-600', icon: <Clock className="w-4 h-4" />, bg: 'bg-brand-50' },
              { label: 'Overdue', value: overdue, color: 'text-orange-600', icon: <AlertTriangle className="w-4 h-4" />, bg: 'bg-orange-50' },
              { label: 'Blocked', value: blocked, color: 'text-red-600', icon: <XCircle className="w-4 h-4" />, bg: 'bg-red-50' },
            ].map(s => (
              <div key={s.label} className={clsx('rounded-xl p-3', s.bg)}>
                <div className={clsx('flex items-center gap-1.5 mb-1', s.color)}>{s.icon}<span className="text-xs font-medium">{s.label}</span></div>
                <div className={clsx('text-2xl font-display font-bold', s.color)}>{s.value}</div>
              </div>
            ))}
          </div>

          <ProgressBar value={complete} max={tasks.length || 1} />
          <div className="text-xs text-surface-400 mt-1.5">
            {tasks.length > 0 ? Math.round((complete / tasks.length) * 100) : 0}% complete · {tasks.length} total tasks · {meetings.length} meetings
          </div>
        </div>

        {/* Export options */}
        <h3 className="font-display font-semibold text-surface-700 mb-3 text-sm uppercase tracking-wider">Export Format</h3>
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="card p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Table className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <div className="font-display font-semibold text-surface-900">Excel (.xlsx)</div>
                <div className="text-xs text-surface-400">Multi-sheet workbook</div>
              </div>
            </div>
            <ul className="text-xs text-surface-500 space-y-1 mb-4">
              <li>✓ Summary sheet with project stats</li>
              <li>✓ All tasks sheet</li>
              <li>✓ Separate sheet per category</li>
              <li>✓ Meeting history sheet</li>
            </ul>
            <button
              onClick={handleExportExcel}
              disabled={!!exporting}
              className="btn-primary w-full justify-center bg-emerald-600 hover:bg-emerald-700"
            >
              {exporting === 'xlsx' ? 'Exporting...' : <><Download className="w-4 h-4" /> Download Excel</>}
            </button>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                <FileText className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <div className="font-display font-semibold text-surface-900">PDF Report</div>
                <div className="text-xs text-surface-400">Formatted design history</div>
              </div>
            </div>
            <ul className="text-xs text-surface-500 space-y-1 mb-4">
              <li>✓ Professional cover page</li>
              <li>✓ Summary statistics</li>
              <li>✓ Tasks organized by category</li>
              <li>✓ Meeting history</li>
            </ul>
            <button
              onClick={handleExportPDF}
              disabled={!!exporting}
              className="btn-primary w-full justify-center bg-red-500 hover:bg-red-600"
            >
              {exporting === 'pdf' ? 'Generating PDF...' : <><Download className="w-4 h-4" /> Download PDF</>}
            </button>
          </div>
        </div>

        <p className="text-xs text-surface-400 text-center">
          Exports include all tasks, notes, statuses, assignments, and meeting history for the selected project.
        </p>
      </div>
    </div>
  )
}
