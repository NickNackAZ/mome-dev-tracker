import * as XLSX from 'xlsx'
import { Task, Project, Meeting } from './supabase'

export function exportToExcel(
  project: Project,
  tasks: Task[],
  meetings: Meeting[]
): void {
  const wb = XLSX.utils.book_new()

  // Summary sheet
  const summaryData = [
    ['MoMe Development Tracking Agent - Design History Export'],
    [''],
    ['Project:', project.name],
    ['Product Code:', project.product_code || ''],
    ['Status:', project.status],
    ['Export Date:', new Date().toLocaleDateString()],
    [''],
    ['SUMMARY'],
    ['Total Tasks:', tasks.length],
    ['Complete:', tasks.filter(t => t.status === 'Complete').length],
    ['In Progress:', tasks.filter(t => t.status === 'In Progress').length],
    ['Overdue:', tasks.filter(t => t.status === 'Overdue').length],
    ['Blocked:', tasks.filter(t => t.status === 'Blocked').length],
  ]
  const summaryWs = XLSX.utils.aoa_to_sheet(summaryData)
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary')

  // All tasks sheet
  const categories = ['Regulatory', 'Engineering', 'Marketing', 'Software', 'General']
  
  const taskHeaders = ['Category', 'Phase', 'Task / Document', 'Assigned To', 'Due Date', 'Status', 'Notes', 'Doc Reference', 'Source', 'Created']
  const taskRows = tasks.map(t => [
    t.category,
    t.phase || '',
    t.title,
    t.assigned_to || '',
    t.due_date || '',
    t.status,
    t.notes || '',
    t.doc_reference || '',
    t.source,
    new Date(t.created_at).toLocaleDateString(),
  ])
  const allTasksWs = XLSX.utils.aoa_to_sheet([taskHeaders, ...taskRows])
  XLSX.utils.book_append_sheet(wb, allTasksWs, 'All Tasks')

  // Per-category sheets
  for (const cat of categories) {
    const catTasks = tasks.filter(t => t.category === cat)
    if (catTasks.length === 0) continue
    const rows = catTasks.map(t => [
      t.phase || '',
      t.title,
      t.assigned_to || '',
      t.due_date || '',
      t.status,
      t.notes || '',
      t.doc_reference || '',
    ])
    const ws = XLSX.utils.aoa_to_sheet([
      ['Phase', 'Task / Document', 'Assigned To', 'Due Date', 'Status', 'Notes', 'Doc Reference'],
      ...rows
    ])
    XLSX.utils.book_append_sheet(wb, ws, cat)
  }

  // Meetings sheet
  if (meetings.length > 0) {
    const meetingRows = meetings.map(m => [
      m.meeting_date,
      m.title,
      m.summary || '',
    ])
    const meetingWs = XLSX.utils.aoa_to_sheet([
      ['Date', 'Title', 'Summary'],
      ...meetingRows
    ])
    XLSX.utils.book_append_sheet(wb, meetingWs, 'Meetings')
  }

  XLSX.writeFile(wb, `${project.name.replace(/[^a-z0-9]/gi, '_')}_Design_History_${new Date().toISOString().split('T')[0]}.xlsx`)
}

export async function exportToPDF(
  project: Project,
  tasks: Task[],
  meetings: Meeting[]
): Promise<void> {
  const { default: jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  const primaryColor: [number, number, number] = [12, 135, 232]
  const darkColor: [number, number, number] = [16, 24, 40]
  const grayColor: [number, number, number] = [107, 118, 148]

  // Cover page
  doc.setFillColor(...primaryColor)
  doc.rect(0, 0, 297, 40, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('MoMe Development Tracking Agent', 14, 18)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'normal')
  doc.text('Design History File Export', 14, 28)

  doc.setTextColor(...darkColor)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(`Project: ${project.name}`, 14, 52)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...grayColor)
  doc.text(`Exported: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 14, 60)
  if (project.product_code) doc.text(`Product Code: ${project.product_code}`, 14, 68)

  // Stats bar
  const stats = [
    { label: 'Total Tasks', value: tasks.length },
    { label: 'Complete', value: tasks.filter(t => t.status === 'Complete').length },
    { label: 'In Progress', value: tasks.filter(t => t.status === 'In Progress').length },
    { label: 'Overdue', value: tasks.filter(t => t.status === 'Overdue').length },
  ]
  stats.forEach((s, i) => {
    const x = 14 + i * 70
    doc.setFillColor(248, 249, 252)
    doc.roundedRect(x, 80, 62, 24, 3, 3, 'F')
    doc.setTextColor(...primaryColor)
    doc.setFontSize(18)
    doc.setFont('helvetica', 'bold')
    doc.text(String(s.value), x + 8, 95)
    doc.setTextColor(...grayColor)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.text(s.label, x + 8, 101)
  })

  // Tasks by category
  const categories = ['Regulatory', 'Engineering', 'Marketing', 'Software', 'General']
  const catColors: Record<string, [number, number, number]> = {
    Regulatory: [139, 92, 246],
    Engineering: [12, 135, 232],
    Marketing: [16, 185, 129],
    Software: [245, 158, 11],
    General: [100, 116, 139],
  }

  for (const cat of categories) {
    const catTasks = tasks.filter(t => t.category === cat)
    if (catTasks.length === 0) continue

    doc.addPage()
    const color = catColors[cat]
    doc.setFillColor(...color)
    doc.rect(0, 0, 297, 14, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text(`${cat} Tasks`, 14, 10)

    autoTable(doc, {
      startY: 20,
      head: [['Phase', 'Task / Document', 'Assigned', 'Due Date', 'Status', 'Notes']],
      body: catTasks.map(t => [
        t.phase || '',
        t.title,
        t.assigned_to || '—',
        t.due_date || '—',
        t.status,
        (t.notes || '').slice(0, 80),
      ]),
      headStyles: { fillColor: color, textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: darkColor },
      alternateRowStyles: { fillColor: [248, 249, 252] },
      columnStyles: {
        0: { cellWidth: 25 },
        1: { cellWidth: 80 },
        2: { cellWidth: 25 },
        3: { cellWidth: 22 },
        4: { cellWidth: 22 },
        5: { cellWidth: 'auto' },
      },
      margin: { left: 14, right: 14 },
    })
  }

  // Meetings page
  if (meetings.length > 0) {
    doc.addPage()
    doc.setFillColor(...darkColor)
    doc.rect(0, 0, 297, 14, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('Meeting History', 14, 10)

    autoTable(doc, {
      startY: 20,
      head: [['Date', 'Title', 'Summary']],
      body: meetings.map(m => [m.meeting_date, m.title, m.summary || '']),
      headStyles: { fillColor: darkColor, textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 7.5 },
      margin: { left: 14, right: 14 },
    })
  }

  doc.save(`${project.name.replace(/[^a-z0-9]/gi, '_')}_Design_History_${new Date().toISOString().split('T')[0]}.pdf`)
}
