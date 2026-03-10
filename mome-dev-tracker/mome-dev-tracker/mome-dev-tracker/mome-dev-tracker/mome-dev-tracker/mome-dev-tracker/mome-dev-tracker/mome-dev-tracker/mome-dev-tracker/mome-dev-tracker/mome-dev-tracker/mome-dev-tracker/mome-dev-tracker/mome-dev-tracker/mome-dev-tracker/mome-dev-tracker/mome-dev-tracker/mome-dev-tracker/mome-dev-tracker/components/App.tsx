'use client'

import { useState, useEffect } from 'react'
import { supabase, Project, Task, Meeting } from '@/lib/supabase'
import Sidebar from './Sidebar'
import Dashboard from './views/Dashboard'
import TasksView from './views/TasksView'
import MeetingMode from './views/MeetingMode'
import MeetingsView from './views/MeetingsView'
import ProjectsView from './views/ProjectsView'
import ExportView from './views/ExportView'
import toast from 'react-hot-toast'

export type View = 'dashboard' | 'tasks' | 'meeting-mode' | 'meetings' | 'projects' | 'export'

export default function App() {
  const [view, setView] = useState<View>('dashboard')
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProject, setActiveProject] = useState<Project | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    loadProjects()
  }, [])

  useEffect(() => {
    if (activeProject) {
      loadTasks()
      loadMeetings()
    }
  }, [activeProject])

  async function loadProjects() {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      setProjects(data || [])
      if (data && data.length > 0) setActiveProject(data[0])
    } catch (err: any) {
      toast.error('Failed to load projects. Check your Supabase connection.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function loadTasks() {
    if (!activeProject) return
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('project_id', activeProject.id)
        .order('created_at', { ascending: true })
      if (error) throw error

      // Auto-flag overdue
      const today = new Date().toISOString().split('T')[0]
      const processed = (data || []).map(t => ({
        ...t,
        status: t.status !== 'Complete' && t.due_date && t.due_date < today ? 'Overdue' : t.status
      }))
      setTasks(processed)
    } catch (err: any) {
      toast.error('Failed to load tasks.')
      console.error(err)
    }
  }

  async function loadMeetings() {
    if (!activeProject) return
    try {
      const { data, error } = await supabase
        .from('meetings')
        .select('*')
        .eq('project_id', activeProject.id)
        .order('meeting_date', { ascending: false })
      if (error) throw error
      setMeetings(data || [])
    } catch (err: any) {
      console.error(err)
    }
  }

  async function addTask(task: Omit<Task, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase.from('tasks').insert(task).select().single()
    if (error) { toast.error('Failed to add task.'); return }
    setTasks(prev => [...prev, data])
    toast.success('Task added successfully')
    return data
  }

  async function updateTask(id: string, updates: Partial<Task>) {
    const { data, error } = await supabase.from('tasks').update(updates).eq('id', id).select().single()
    if (error) { toast.error('Failed to update task.'); return }
    setTasks(prev => prev.map(t => t.id === id ? data : t))
    return data
  }

  async function deleteTask(id: string) {
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) { toast.error('Failed to delete task.'); return }
    setTasks(prev => prev.filter(t => t.id !== id))
    toast.success('Task deleted')
  }

  async function addProject(project: Omit<Project, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase.from('projects').insert(project).select().single()
    if (error) { toast.error('Failed to create project.'); return }
    setProjects(prev => [data, ...prev])
    setActiveProject(data)
    toast.success('Project created!')
    return data
  }

  async function addMeeting(meeting: Omit<Meeting, 'id' | 'created_at'>) {
    const { data, error } = await supabase.from('meetings').insert(meeting).select().single()
    if (error) { toast.error('Failed to save meeting.'); return }
    setMeetings(prev => [data, ...prev])
    toast.success('Meeting saved')
    return data
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface-50">
        <div className="text-center animate-in">
          <div className="w-12 h-12 rounded-2xl bg-brand-600 flex items-center justify-center mx-auto mb-4">
            <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7 text-white" stroke="currentColor" strokeWidth="2">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="text-surface-400 text-sm font-medium">Loading MoMe Tracker...</div>
        </div>
      </div>
    )
  }

  const commonProps = {
    projects,
    activeProject,
    tasks,
    meetings,
    onAddTask: addTask,
    onUpdateTask: updateTask,
    onDeleteTask: deleteTask,
    onAddProject: addProject,
    onAddMeeting: addMeeting,
    onProjectSelect: setActiveProject,
    onRefresh: loadTasks,
  }

  return (
    <div className="flex min-h-screen bg-surface-50">
      <Sidebar
        view={view}
        onViewChange={setView}
        activeProject={activeProject}
        projects={projects}
        onProjectSelect={(p) => { setActiveProject(p); setView('dashboard') }}
        tasks={tasks}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />
      
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'} min-h-screen overflow-auto`}>
        <div className="max-w-7xl mx-auto">
          {view === 'dashboard' && <Dashboard {...commonProps} onViewChange={setView} />}
          {view === 'tasks' && <TasksView {...commonProps} />}
          {view === 'meeting-mode' && <MeetingMode {...commonProps} />}
          {view === 'meetings' && <MeetingsView {...commonProps} />}
          {view === 'projects' && <ProjectsView {...commonProps} />}
          {view === 'export' && <ExportView {...commonProps} />}
        </div>
      </main>
    </div>
  )
}
