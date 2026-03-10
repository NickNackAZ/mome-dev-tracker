'use client'

import { Task, CATEGORY_COLORS, STATUS_COLORS } from '@/lib/supabase'
import clsx from 'clsx'
import { X } from 'lucide-react'
import { useEffect } from 'react'

export function CategoryBadge({ category }: { category: Task['category'] }) {
  const colors = CATEGORY_COLORS[category]
  return (
    <span className={clsx('category-pill', colors.bg, colors.text, colors.border)}>
      <span className={clsx('w-1.5 h-1.5 rounded-full', colors.dot)} />
      {category}
    </span>
  )
}

export function StatusBadge({ status }: { status: Task['status'] }) {
  const colors = STATUS_COLORS[status] || STATUS_COLORS['Not Started']
  return (
    <span className={clsx('status-badge', colors.bg, colors.text, status === 'Overdue' && 'overdue-pulse')}>
      {status}
    </span>
  )
}

interface ModalProps {
  title: string
  onClose: () => void
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

export function Modal({ title, onClose, children, size = 'md' }: ModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const sizeClass = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }[size]

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={clsx('card w-full animate-in', sizeClass)}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-100">
          <h2 className="font-display font-semibold text-surface-900 text-lg">{title}</h2>
          <button onClick={onClose} className="btn-ghost p-2">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  )
}

interface PageHeaderProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between px-8 pt-8 pb-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-surface-900 leading-tight">{title}</h1>
        {subtitle && <p className="text-surface-500 text-sm mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 ml-4 flex-shrink-0">{actions}</div>}
    </div>
  )
}

interface StatCardProps {
  label: string
  value: number | string
  color?: string
  icon?: React.ReactNode
  subtext?: string
}

export function StatCard({ label, value, color = 'text-surface-900', icon, subtext }: StatCardProps) {
  return (
    <div className="card p-5 animate-in">
      <div className="flex items-start justify-between">
        <div>
          <div className={clsx('text-3xl font-display font-bold', color)}>{value}</div>
          <div className="text-sm text-surface-500 font-medium mt-1">{label}</div>
          {subtext && <div className="text-xs text-surface-400 mt-0.5">{subtext}</div>}
        </div>
        {icon && <div className="text-surface-300 mt-0.5">{icon}</div>}
      </div>
    </div>
  )
}

interface ProgressBarProps {
  value: number
  max: number
  color?: string
}

export function ProgressBar({ value, max, color = 'bg-brand-500' }: ProgressBarProps) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100)
  return (
    <div className="progress-bar">
      <div className={clsx('progress-fill', color)} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function EmptyState({ icon, title, description, action }: {
  icon: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
      <div className="w-14 h-14 rounded-2xl bg-surface-100 flex items-center justify-center mb-4 text-surface-400">
        {icon}
      </div>
      <h3 className="font-display font-semibold text-surface-700 mb-1">{title}</h3>
      {description && <p className="text-sm text-surface-400 max-w-xs">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
