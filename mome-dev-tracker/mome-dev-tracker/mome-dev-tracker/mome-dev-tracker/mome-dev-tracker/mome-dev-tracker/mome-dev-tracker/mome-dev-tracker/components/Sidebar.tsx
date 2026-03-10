'use client'

import { View } from './App'
import { Project, Task, CATEGORY_COLORS } from '@/lib/supabase'
import { LayoutDashboard, CheckSquare, Users, FileText, FolderOpen, Download, ChevronLeft, ChevronRight, AlertCircle, Zap } from 'lucide-react'
import clsx from 'clsx'

interface SidebarProps {
  view: View
  onViewChange: (v: View) => void
  activeProject: Project | null
  projects: Project[]
  onProjectSelect: (p: Project) => void
  tasks: Task[]
  sidebarOpen: boolean
  onToggleSidebar: () => void
}

const navItems = [
  { id: 'dashboard' as View, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tasks' as View, label: 'All Tasks', icon: CheckSquare },
  { id: 'meeting-mode' as View, label: 'Meeting Mode', icon: Zap },
  { id: 'meetings' as View, label: 'Meetings', icon: Users },
  { id: 'projects' as View, label: 'Projects', icon: FolderOpen },
  { id: 'export' as View, label: 'Export', icon: Download },
]

export default function Sidebar({ view, onViewChange, activeProject, projects, onProjectSelect, tasks, sidebarOpen, onToggleSidebar }: SidebarProps) {
  const overdue = tasks.filter(t => t.status === 'Overdue').length
  const blocked = tasks.filter(t => t.status === 'Blocked').length

  return (
    <aside className={clsx(
      'fixed left-0 top-0 h-screen bg-surface-950 text-white flex flex-col z-40 transition-all duration-300',
      sidebarOpen ? 'w-64' : 'w-16'
    )}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center flex-shrink-0">
          <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-white" stroke="currentColor" strokeWidth="2.5">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        {sidebarOpen && (
          <div className="overflow-hidden">
            <div className="font-display font-bold text-sm leading-tight text-white">MoMe</div>
            <div className="text-xs text-white/50 leading-tight">Dev Tracker</div>
          </div>
        )}
        <button
          onClick={onToggleSidebar}
          className={clsx('ml-auto p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 flex-shrink-0', !sidebarOpen && 'mx-auto')}
        >
          {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      {/* Active project selector */}
      {sidebarOpen && (
        <div className="px-3 py-3 border-b border-white/10">
          <div className="text-xs font-semibold text-white/30 uppercase tracking-wider mb-2 px-1">Active Project</div>
          <div className="space-y-1">
            {projects.slice(0, 4).map(p => (
              <button
                key={p.id}
                onClick={() => onProjectSelect(p)}
                className={clsx(
                  'w-full text-left px-3 py-2 rounded-lg text-xs transition-all',
                  activeProject?.id === p.id
                    ? 'bg-brand-600/30 text-brand-300 font-medium'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                )}
              >
                <div className="truncate font-medium">{p.name}</div>
                <div className="text-white/30 text-[10px] mt-0.5 capitalize">{p.status}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(item => {
          const Icon = item.icon
          const isActive = view === item.id
          const showBadge = item.id === 'meeting-mode' && (overdue + blocked) > 0

          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              title={!sidebarOpen ? item.label : undefined}
              className={clsx(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all relative',
                isActive
                  ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/30'
                  : 'text-white/60 hover:text-white hover:bg-white/8',
                !sidebarOpen && 'justify-center'
              )}
            >
              <Icon className="w-4.5 h-4.5 flex-shrink-0" size={18} />
              {sidebarOpen && <span>{item.label}</span>}
              {showBadge && (
                <span className={clsx(
                  'flex-shrink-0 w-5 h-5 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center',
                  sidebarOpen ? 'ml-auto' : 'absolute -top-1 -right-1'
                )}>
                  {overdue + blocked}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Alert strip */}
      {sidebarOpen && overdue > 0 && (
        <div className="mx-3 mb-3 px-3 py-2.5 bg-orange-500/15 border border-orange-500/20 rounded-xl">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-orange-400 flex-shrink-0" />
            <div>
              <div className="text-xs font-semibold text-orange-300">{overdue} overdue task{overdue !== 1 ? 's' : ''}</div>
              <div className="text-[10px] text-orange-400/70">Needs attention</div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      {sidebarOpen && (
        <div className="px-4 py-3 border-t border-white/10">
          <div className="text-[10px] text-white/25 font-mono">v1.0.0 · MoMe DTA</div>
        </div>
      )}
    </aside>
  )
}
