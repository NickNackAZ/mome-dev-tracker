import * as XLSX from 'xlsx'
import { Task, CATEGORIES } from './supabase'

type ParsedTask = Omit<Task, 'id' | 'created_at' | 'updated_at' | 'project_id'>

function inferCategory(text: string): Task['category'] {
  const t = text?.toLowerCase() || ''
  if (t.includes('regulatory') || t.includes('risk') || t.includes('quality') || 
      t.includes('fda') || t.includes('510k') || t.includes('compliance') ||
      t.includes('validation') || t.includes('verification') || t.includes('protocol') ||
      t.includes('hazard') || t.includes('requirement') || t.includes('closure')) {
    return 'Regulatory'
  }
  if (t.includes('hardware') || t.includes('mechanical') || t.includes('pcb') ||
      t.includes('prototype') || t.includes('design') || t.includes('bom') ||
      t.includes('manufacturing') || t.includes('tooling') || t.includes('flex')) {
    return 'Engineering'
  }
  if (t.includes('marketing') || t.includes('label') || t.includes('brand') ||
      t.includes('patient guide') || t.includes('artwork') || t.includes('copy')) {
    return 'Marketing'
  }
  if (t.includes('software') || t.includes('sw ') || t.includes(' sw') || 
      t.includes('firmware') || t.includes('unit test') || t.includes('code')) {
    return 'Software'
  }
  return 'General'
}

function normalizeStatus(raw: string | null | undefined): Task['status'] {
  if (!raw) return 'Not Started'
  const s = raw.toLowerCase().trim()
  if (s.includes('complete') || s === 'done') return 'Complete'
  if (s.includes('progress') || s.includes('process') || s === 'wip') return 'In Progress'
  if (s.includes('block') || s.includes('hold')) return 'Blocked'
  if (s.includes('overdue') || s.includes('late')) return 'Overdue'
  return 'Not Started'
}

function excelSerialToDate(serial: number | string | Date | null): string | undefined {
  if (!serial) return undefined
  if (serial instanceof Date) {
    return serial.toISOString().split('T')[0]
  }
  if (typeof serial === 'string' && serial.includes('-')) return serial.split('T')[0]
  if (typeof serial === 'number') {
    const date = new Date((serial - 25569) * 86400 * 1000)
    return date.toISOString().split('T')[0]
  }
  return undefined
}

export function parseExcelFile(buffer: ArrayBuffer): {
  tasks: ParsedTask[]
  projectName: string
  teamMembers: string[]
} {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true })
  const tasks: ParsedTask[] = []
  const teamMembersSet = new Set<string>()
  let projectName = 'New Project'

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName]
    const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: false })

    if (rows.length === 0) continue

    // Try to find product name from first row
    const firstCell = rows[0]?.[0]?.toString() || ''
    if (firstCell.toLowerCase().includes('product:') || firstCell.length > 3) {
      const cleaned = firstCell.replace('Product:', '').replace(/\n/g, ' ').trim()
      if (cleaned) projectName = cleaned
    }

    // Find header row
    let headerRow = -1
    let headers: string[] = []
    for (let i = 0; i < Math.min(rows.length, 5); i++) {
      const row = rows[i]
      const rowStr = row.map(c => (c || '').toString().toLowerCase())
      if (rowStr.some(c => c.includes('task') || c.includes('document') || c.includes('activity'))) {
        headerRow = i
        headers = row.map(c => (c || '').toString().toLowerCase().trim())
        break
      }
    }

    if (headerRow === -1) continue

    // Map column indices
    const colMap = {
      category: headers.findIndex(h => h.includes('category') || h.includes('phase')),
      title: headers.findIndex(h => h.includes('task') || h.includes('document') || h.includes('activity')),
      dueDate: headers.findIndex(h => h.includes('due') || h.includes('completion') || h.includes('end date')),
      assigned: headers.findIndex(h => h.includes('assign') || h.includes('resp') || h.includes('person')),
      status: headers.findIndex(h => h === 'status'),
      notes: headers.findIndex(h => h.includes('note') || h.includes('comment')),
      phase: headers.findIndex(h => h === 'phases'),
      docRef: headers.findIndex(h => h.includes('doc')),
    }

    let currentPhase = ''
    let currentCategory = ''

    for (let i = headerRow + 1; i < rows.length; i++) {
      const row = rows[i]
      if (!row || row.every(c => !c)) continue

      const rawTitle = colMap.title >= 0 ? row[colMap.title]?.toString()?.trim() : null
      if (!rawTitle) continue

      // Track phase
      const phaseCell = colMap.phase >= 0 ? row[colMap.phase]?.toString()?.trim() : null
      if (phaseCell && phaseCell.toLowerCase().startsWith('phase')) {
        currentPhase = phaseCell
      }

      // Track category from Category column or infer from sheet name
      const rawCategory = colMap.category >= 0 ? row[colMap.category]?.toString()?.trim() : null
      if (rawCategory && rawCategory !== currentCategory) currentCategory = rawCategory

      const rawAssigned = colMap.assigned >= 0 ? row[colMap.assigned]?.toString()?.trim() : null
      if (rawAssigned && rawAssigned.length > 1) teamMembersSet.add(rawAssigned)

      const rawStatus = colMap.status >= 0 ? row[colMap.status]?.toString()?.trim() : null
      const rawDue = colMap.dueDate >= 0 ? row[colMap.dueDate] : null
      const rawNotes = colMap.notes >= 0 ? row[colMap.notes]?.toString()?.trim() : null

      // Infer category from sheet name and content
      const catSource = currentCategory || sheetName
      const category = inferCategory(catSource + ' ' + rawTitle)

      tasks.push({
        category,
        phase: currentPhase || undefined,
        title: rawTitle,
        due_date: excelSerialToDate(rawDue as any),
        assigned_to: rawAssigned || undefined,
        status: normalizeStatus(rawStatus),
        notes: rawNotes || undefined,
        source: 'import',
      })
    }
  }

  return {
    tasks,
    projectName,
    teamMembers: Array.from(teamMembersSet).filter(Boolean),
  }
}

export function parseMeetingNotes(text: string): {
  actionItems: Array<{
    description: string
    assigned_to?: string
    due_date?: string
  }>
  summary: string
} {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  const actionItems: Array<{ description: string; assigned_to?: string; due_date?: string }> = []
  
  // Patterns to detect action items
  const actionPatterns = [
    /^[-•*]\s*(?:action|ai|todo|follow.?up)?:?\s*(.+)/i,
    /^(?:action item|ai|todo|follow.?up)\s*[:\-#\d]*\s*(.+)/i,
    /^\d+[\.\)]\s*(.+)/,
    /^(?:will|need to|should|must|shall|assigned to)\s+(.+)/i,
  ]

  const assignedPatterns = [
    /(?:assigned to|owner|resp|responsible):\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i,
    /\b([A-Z][a-z]+)\s+(?:will|to|should|needs)/,
    /@([A-Za-z]+)/,
  ]

  const dueDatePatterns = [
    /(?:due|by|deadline|complete by):\s*([A-Za-z]+\s+\d+(?:,\s+\d{4})?|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/i,
  ]

  let inActionSection = false
  
  for (const line of lines) {
    const lowerLine = line.toLowerCase()
    
    // Detect action item section headers
    if (lowerLine.includes('action item') || lowerLine.includes('next step') || lowerLine.includes('follow-up')) {
      inActionSection = true
      continue
    }

    let isActionItem = inActionSection
    let description = line

    // Check action patterns
    for (const pattern of actionPatterns) {
      const match = line.match(pattern)
      if (match) {
        isActionItem = true
        description = match[1]
        break
      }
    }

    if (isActionItem && description.length > 10) {
      let assigned_to: string | undefined
      let due_date: string | undefined

      for (const p of assignedPatterns) {
        const m = description.match(p)
        if (m) { assigned_to = m[1]; break }
      }

      for (const p of dueDatePatterns) {
        const m = description.match(p)
        if (m) {
          const parsed = new Date(m[1])
          if (!isNaN(parsed.getTime())) {
            due_date = parsed.toISOString().split('T')[0]
          }
          break
        }
      }

      // Clean description
      description = description
        .replace(/assigned to:?\s*[A-Z][a-z]+(\s+[A-Z][a-z]+)?/gi, '')
        .replace(/due:?\s*[^\s]+/gi, '')
        .replace(/@[A-Za-z]+/g, '')
        .trim()

      if (description.length > 5) {
        actionItems.push({ description, assigned_to, due_date })
      }
    }
  }

  // Generate summary from first few non-action lines
  const summaryLines = lines.filter(l => {
    const lower = l.toLowerCase()
    return !lower.startsWith('action') && !lower.startsWith('-') && 
           !lower.startsWith('•') && l.length > 20
  }).slice(0, 5)
  
  const summary = summaryLines.join(' ').slice(0, 500)

  return { actionItems, summary }
}
