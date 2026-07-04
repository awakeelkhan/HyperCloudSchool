import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Download, Users, GraduationCap, DollarSign,
  UserCheck, TrendingUp, Printer, X, Search,
  FileText, ClipboardList, BookOpen, Filter
} from 'lucide-react'
import type { ClassItem } from '../../env.d'

type ReportTab = 'students' | 'staff' | 'fees' | 'attendance' | 'exams' | 'classes'

const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December']
const CUR_YEAR = String(new Date().getFullYear())
const CUR_MONTH = String(new Date().getMonth() + 1).padStart(2, '0')

const TAB_CONFIG: { id: ReportTab; label: string; icon: React.ElementType; color: string }[] = [
  { id: 'students', label: 'Students', icon: GraduationCap, color: '#3B82F6' },
  { id: 'staff', label: 'Staff', icon: Users, color: '#10B981' },
  { id: 'fees', label: 'Fee Collection', icon: DollarSign, color: '#EF4444' },
  { id: 'attendance', label: 'Attendance', icon: UserCheck, color: '#F59E0B' },
  { id: 'exams', label: 'Exam Results', icon: ClipboardList, color: '#8B5CF6' },
  { id: 'classes', label: 'Class Stats', icon: BookOpen, color: '#EC4899' },
]

function exportCSV(filename: string, headers: string[], rows: string[][]): void {
  const lines = [headers.join(','), ...rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename + '.csv'; a.click()
  URL.revokeObjectURL(url)
}

function printTable(title: string, headers: string[], rows: string[][]): void {
  const tableRows = rows.map(r =>
    `<tr>${r.map(c => `<td style="padding:6px 10px;border-bottom:1px solid #eee;font-size:12px">${c ?? ''}</td>`).join('')}</tr>`
  ).join('')
  const html = `<html><head><title>${title}</title><style>
    body{font-family:Arial,sans-serif;padding:20px}
    h2{color:#1B4F72;margin-bottom:4px}
    p{color:#888;font-size:12px;margin-bottom:16px}
    table{width:100%;border-collapse:collapse}
    th{background:#1B4F72;color:white;padding:8px 10px;font-size:11px;text-align:left;text-transform:uppercase;letter-spacing:.5px}
  </style></head><body>
    <h2>${title}</h2>
    <p>Generated on ${new Date().toLocaleString('en-PK')} · ${rows.length} records</p>
    <table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${tableRows}</tbody></table>
  </body></html>`
  const w = window.open('', '_blank')
  if (w) { w.document.write(html); w.document.close(); w.print() }
}

export default function ReportsPage(): React.JSX.Element {
  const [tab, setTab] = useState<ReportTab>('students')
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [data, setData] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  // Filters
  const [filterClass, setFilterClass] = useState<number | null>(null)
  const [filterGender, setFilterGender] = useState('all')
  const [filterStatus, setFilterStatus] = useState('active')
  const [filterRole, setFilterRole] = useState('all')
  const [filterMonth, setFilterMonth] = useState(CUR_MONTH)
  const [filterYear, setFilterYear] = useState(CUR_YEAR)
  const [filterExamType, setFilterExamType] = useState('all')

  // Stats
  const [stats, setStats] = useState({ students: 0, teachers: 0, classes: 0, feesThisMonth: 0, attendance: 0 })

  useEffect(() => {
    window.api.stats.overview().then(r => { if (r.success) setStats(r.data) })
    window.api.classes.list().then(r => { if (r.success) setClasses(r.data) })
  }, [])

  const loadReport = useCallback(async () => {
    setLoading(true)
    let res: { success: boolean; data: Record<string, unknown>[]; total?: number; error?: string }
    try {
      if (tab === 'students') {
        res = await window.api.reports.studentEnrollment({
          class_id: filterClass, gender: filterGender, status: filterStatus
        })
      } else if (tab === 'staff') {
        res = await window.api.reports.staffDirectory({ role: filterRole })
      } else if (tab === 'fees') {
        const r = await window.api.reports.feeCollection({ month: filterMonth, year: filterYear, class_id: filterClass })
        res = r
      } else if (tab === 'attendance') {
        res = await window.api.reports.attendanceSummary({ class_id: filterClass, month: `${filterYear}-${filterMonth}` })
      } else if (tab === 'exams') {
        res = await window.api.reports.examResults({ class_id: filterClass, academic_year: filterYear, exam_type: filterExamType })
      } else {
        res = await window.api.reports.classStats()
      }
      if (res.success) setData(res.data ?? [])
    } catch { setData([]) }
    setLoading(false)
  }, [tab, filterClass, filterGender, filterStatus, filterRole, filterMonth, filterYear, filterExamType])

  useEffect(() => { loadReport() }, [loadReport])

  const filtered = data.filter(row => {
    if (!search) return true
    return Object.values(row).some(v => String(v ?? '').toLowerCase().includes(search.toLowerCase()))
  })

  // --- Column / CSV definitions per tab ---
  const getTableConfig = (): { headers: string[]; keys: string[] } => {
    if (tab === 'students') return {
      headers: ['Adm. No', 'Name', 'Father', 'Class', 'Section', 'Gender', 'Phone', 'Adm. Date', 'Fee/Mo'],
      keys: ['admission_no', 'full_name', 'father_name', 'class_name', 'class_section', 'gender', 'phone', 'admission_date', 'monthly_fee']
    }
    if (tab === 'staff') return {
      headers: ['Emp ID', 'Name', 'Role', 'Designation', 'Subject', 'Phone', 'Email', 'Joining', 'Salary'],
      keys: ['employee_id', 'full_name', 'role', 'designation', 'subject', 'phone', 'email', 'joining_date', 'salary']
    }
    if (tab === 'fees') return {
      headers: ['Receipt', 'Student', 'Adm. No', 'Class', 'Month', 'Year', 'Amount', 'Method', 'Date'],
      keys: ['receipt_no', 'student_name', 'admission_no', 'class_name', 'month', 'year', 'amount', 'payment_method', 'payment_date']
    }
    if (tab === 'attendance') return {
      headers: ['Adm. No', 'Name', 'Class', 'Total Days', 'Present', 'Absent', 'Late', 'Rate'],
      keys: ['admission_no', 'full_name', 'class_name', 'total_days', 'present_days', 'absent_days', 'late_days', '_rate']
    }
    if (tab === 'exams') return {
      headers: ['Exam', 'Subject', 'Type', 'Class', 'Date', 'Total Stud.', 'Appeared', 'Passed', 'Avg Marks', 'Highest'],
      keys: ['title', 'subject', 'exam_type', 'class_name', 'exam_date', 'total_students', 'appeared', 'passed', '_avg', 'highest']
    }
    return {
      headers: ['Class', 'Section', 'Year', 'Students', 'Male', 'Female', 'Avg Fee/Mo'],
      keys: ['name', 'section', 'academic_year', 'student_count', 'male_count', 'female_count', '_avg_fee']
    }
  }

  const resolveCell = (row: Record<string, unknown>, key: string): string => {
    if (key === '_rate') {
      const total = Number(row.total_days ?? 0)
      const present = Number(row.present_days ?? 0)
      return total > 0 ? `${Math.round((present / total) * 100)}%` : '—'
    }
    if (key === '_avg') return row.avg_marks != null ? Number(row.avg_marks).toFixed(1) : '—'
    if (key === '_avg_fee') return row.avg_fee != null ? `PKR ${Number(row.avg_fee).toLocaleString()}` : '—'
    if (key === 'amount' || key === 'salary') return row[key] != null ? `PKR ${Number(row[key]).toLocaleString()}` : '—'
    return String(row[key] ?? '—')
  }

  const { headers, keys } = getTableConfig()
  const csvRows = filtered.map(row => keys.map(k => resolveCell(row, k)))
  const title = TAB_CONFIG.find(t => t.id === tab)?.label + ' Report'

  const feeTotal = tab === 'fees'
    ? filtered.reduce((s, r) => s + Number(r.amount ?? 0), 0)
    : 0

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Reports & Analytics</h1>
          <p className="text-gray-500 text-sm mt-0.5">View and export school data</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => exportCSV(title, headers, csvRows)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all">
            <Download size={14} /> CSV
          </button>
          <button onClick={() => printTable(title, headers, csvRows)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
            <Printer size={14} /> Print
          </button>
        </div>
      </div>

      {/* Stat strip */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        {[
          { label: 'Students', value: stats.students, icon: GraduationCap, color: '#3B82F6', bg: '#EFF6FF' },
          { label: 'Teachers', value: stats.teachers, icon: Users, color: '#10B981', bg: '#F0FDF4' },
          { label: 'Classes', value: stats.classes, icon: BookOpen, color: '#8B5CF6', bg: '#F5F3FF' },
          { label: 'Fees This Month', value: `PKR ${Number(stats.feesThisMonth).toLocaleString()}`, icon: DollarSign, color: '#EF4444', bg: '#FEF2F2' },
          { label: 'Avg Attendance', value: `${stats.attendance}%`, icon: TrendingUp, color: '#F59E0B', bg: '#FFFBEB' },
        ].map((c, i) => {
          const Icon = c.icon
          return (
            <motion.div key={c.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }} className="card p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: c.bg }}>
                <Icon size={16} style={{ color: c.color }} />
              </div>
              <div className="min-w-0">
                <p className="text-base font-extrabold leading-tight truncate" style={{ color: '#1A2332' }}>{c.value}</p>
                <p className="text-[11px] text-gray-500">{c.label}</p>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl overflow-x-auto flex-shrink-0">
        {TAB_CONFIG.map(t => {
          const Icon = t.icon
          return (
            <button key={t.id} onClick={() => { setTab(t.id); setSearch('') }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0
                ${tab === t.id ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}>
              <Icon size={13} style={{ color: tab === t.id ? t.color : undefined }} />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Filters */}
      <div className="card p-3.5 flex flex-wrap gap-3 items-end">
        <Filter size={14} className="text-gray-400 mt-1 flex-shrink-0" />

        {/* Search */}
        <div className="relative flex-1 min-w-[160px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Filter results…"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white" />
        </div>

        {/* Class filter */}
        {['students', 'fees', 'attendance', 'exams'].includes(tab) && (
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] font-semibold text-gray-400 uppercase">Class</label>
            <select value={filterClass ?? ''} onChange={e => setFilterClass(e.target.value ? Number(e.target.value) : null)}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}{c.section ? ` ${c.section}` : ''}</option>)}
            </select>
          </div>
        )}

        {/* Gender */}
        {tab === 'students' && (
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] font-semibold text-gray-400 uppercase">Gender</label>
            <select value={filterGender} onChange={e => setFilterGender(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
              <option value="all">All</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>
        )}

        {/* Status */}
        {tab === 'students' && (
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] font-semibold text-gray-400 uppercase">Status</label>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="all">All</option>
            </select>
          </div>
        )}

        {/* Role */}
        {tab === 'staff' && (
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] font-semibold text-gray-400 uppercase">Role</label>
            <select value={filterRole} onChange={e => setFilterRole(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
              <option value="all">All Roles</option>
              {['teacher','principal','admin','accountant','librarian','guard','peon'].map(r =>
                <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
              )}
            </select>
          </div>
        )}

        {/* Month / Year */}
        {['fees', 'attendance'].includes(tab) && (
          <>
            <div className="flex flex-col gap-0.5">
              <label className="text-[10px] font-semibold text-gray-400 uppercase">Month</label>
              <select value={filterMonth} onChange={e => setFilterMonth(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
                {MONTHS_FULL.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[10px] font-semibold text-gray-400 uppercase">Year</label>
              <select value={filterYear} onChange={e => setFilterYear(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
                {['2024','2025','2026'].map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
          </>
        )}

        {/* Year only for exams */}
        {tab === 'exams' && (
          <>
            <div className="flex flex-col gap-0.5">
              <label className="text-[10px] font-semibold text-gray-400 uppercase">Year</label>
              <select value={filterYear} onChange={e => setFilterYear(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
                {['2024','2025','2026'].map(y => <option key={y}>{y}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[10px] font-semibold text-gray-400 uppercase">Type</label>
              <select value={filterExamType} onChange={e => setFilterExamType(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
                <option value="all">All Types</option>
                {['midterm','final','unit','quarterly'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
          </>
        )}
      </div>

      {/* Results summary */}
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-500">{filtered.length} records</span>
        {tab === 'fees' && feeTotal > 0 && (
          <span className="text-sm font-bold text-green-700">Total: PKR {feeTotal.toLocaleString()}</span>
        )}
        {search && (
          <button onClick={() => setSearch('')} className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700">
            <X size={12} /> Clear filter
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-16 text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-400 text-sm">Loading report…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <FileText className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">No data found</p>
            <p className="text-gray-300 text-xs mt-1">Try adjusting the filters above</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#F7F9FC', borderBottom: '1px solid #E8EDF2' }}>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 w-8">#</th>
                  {headers.map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filtered.map((row, i) => (
                    <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.015, 0.3) }}
                      className="border-b border-gray-50 hover:bg-blue-50/30 transition-colors">
                      <td className="px-4 py-2.5 text-xs text-gray-300">{i + 1}</td>
                      {keys.map(k => {
                        const val = resolveCell(row, k)
                        const isAmount = (k === 'amount' || k === 'salary' || k === '_avg_fee') && val !== '—'
                        const isRate = k === '_rate' && val !== '—'
                        const pct = isRate ? parseInt(val) : 0
                        return (
                          <td key={k} className="px-4 py-2.5 text-gray-700 whitespace-nowrap">
                            {isAmount ? (
                              <span className="font-bold text-green-700">{val}</span>
                            ) : isRate ? (
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 80 ? '#10B981' : pct >= 60 ? '#F59E0B' : '#EF4444' }} />
                                </div>
                                <span className={`text-xs font-semibold ${pct >= 80 ? 'text-green-700' : pct >= 60 ? 'text-yellow-700' : 'text-red-600'}`}>{val}</span>
                              </div>
                            ) : (
                              <span className={k === 'admission_no' || k === 'employee_id' || k === 'receipt_no' ? 'font-mono text-xs text-purple-700' : ''}>{val}</span>
                            )}
                          </td>
                        )
                      })}
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
