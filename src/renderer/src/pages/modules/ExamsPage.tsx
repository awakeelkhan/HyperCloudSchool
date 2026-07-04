import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ClipboardList, Plus, X, Calendar, Clock, BookOpen, CheckCircle, AlertCircle,
  ChevronLeft, Users, Edit3, Trash2, FileText, Save
} from 'lucide-react'
import type { Exam, ExamDetail, ClassItem } from '../../env.d'

const STATUS_META: Record<string, { bg: string; color: string; label: string; border: string }> = {
  scheduled: { bg: '#eff6ff', color: '#2563eb', label: 'Scheduled', border: '#bfdbfe' },
  ongoing:   { bg: '#fffbeb', color: '#d97706', label: 'Ongoing',   border: '#fde68a' },
  completed: { bg: '#f0fdf4', color: '#16a34a', label: 'Completed', border: '#bbf7d0' },
  cancelled: { bg: '#fef2f2', color: '#dc2626', label: 'Cancelled', border: '#fecaca' },
}

const EXAM_TYPES = ['midterm', 'final', 'unit_test', 'monthly', 'quarterly', 'mock', 'practice']
const GRADE_COLORS: Record<string, string> = {
  'A+': '#7c3aed', A: '#16a34a', B: '#2563eb', C: '#d97706', D: '#ea580c', E: '#ef4444', F: '#dc2626', '—': '#9ca3af'
}

function fmtDate(d?: string): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })
}

function gradeColor(g?: string): string { return GRADE_COLORS[g ?? '—'] ?? '#9ca3af' }

export default function ExamsPage(): React.JSX.Element {
  const [view, setView] = useState<'list' | 'detail' | 'markEntry'>('list')
  const [exams, setExams] = useState<Exam[]>([])
  const [selectedExam, setSelectedExam] = useState<ExamDetail | null>(null)
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [filter, setFilter] = useState<string>('all')
  const [scheduleModal, setScheduleModal] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const [markEntries, setMarkEntries] = useState<Record<number, { marks: string; absent: boolean; remarks: string }>>({})

  const [form, setForm] = useState({
    title: '', exam_type: 'midterm', class_id: '', subject: '',
    exam_date: '', start_time: '', duration_min: '120',
    total_marks: '100', passing_marks: '40',
    academic_year: '2025-2026', term: 'Term 1', venue: '', notes: ''
  })

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg }); setTimeout(() => setToast(null), 3500)
  }

  const loadExams = async () => {
    setLoading(true)
    const r = await window.api.exams.list({ status: filter === 'all' ? undefined : filter })
    if (r.success) setExams(r.data)
    setLoading(false)
  }

  useEffect(() => {
    loadExams()
  }, [filter])

  useEffect(() => {
    window.api.classes.list().then(r => { if (r.success) setClasses(r.data) })
  }, [])

  const openDetail = async (exam: Exam) => {
    setDetailLoading(true)
    const r = await window.api.exams.getById(exam.id)
    if (r.success) {
      setSelectedExam(r.data)
      setView('detail')
    } else {
      showToast('error', 'Failed to load exam details.')
    }
    setDetailLoading(false)
  }

  const openMarkEntry = (exam: ExamDetail) => {
    const init: Record<number, { marks: string; absent: boolean; remarks: string }> = {}
    exam.results.forEach(r => {
      init[r.student_id] = {
        marks: r.marks_obtained !== null ? String(r.marks_obtained) : '',
        absent: Boolean(r.is_absent),
        remarks: r.remarks ?? ''
      }
    })
    setMarkEntries(init)
    setView('markEntry')
  }

  const handleSchedule = async () => {
    if (!form.title || !form.subject || !form.exam_date) {
      showToast('error', 'Title, subject and date are required.'); return
    }
    setSaving(true)
    const r = await window.api.exams.schedule({
      ...form,
      class_id: form.class_id ? Number(form.class_id) : null,
      duration_min: Number(form.duration_min),
      total_marks: Number(form.total_marks),
      passing_marks: Number(form.passing_marks),
    })
    setSaving(false)
    if (r.success) {
      showToast('success', 'Exam scheduled successfully.')
      setScheduleModal(false)
      setForm({ title: '', exam_type: 'midterm', class_id: '', subject: '', exam_date: '', start_time: '', duration_min: '120', total_marks: '100', passing_marks: '40', academic_year: '2025-2026', term: 'Term 1', venue: '', notes: '' })
      loadExams()
    } else {
      showToast('error', r.error ?? 'Failed to schedule exam.')
    }
  }

  const handleSaveResults = async () => {
    if (!selectedExam) return
    setSaving(true)
    const results = selectedExam.results.map(r => ({
      student_id: r.student_id,
      marks_obtained: markEntries[r.student_id]?.absent ? null : (markEntries[r.student_id]?.marks ? Number(markEntries[r.student_id].marks) : null),
      is_absent: markEntries[r.student_id]?.absent ?? false,
      remarks: markEntries[r.student_id]?.remarks ?? ''
    }))
    const res = await window.api.exams.saveResults(selectedExam.id, results)
    setSaving(false)
    if (res.success) {
      showToast('success', 'Results saved successfully.')
      const reload = await window.api.exams.getById(selectedExam.id)
      if (reload.success) { setSelectedExam(reload.data); setView('detail') }
    } else {
      showToast('error', res.error ?? 'Failed to save results.')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this exam and all its results? This cannot be undone.')) return
    await window.api.exams.delete(id)
    showToast('success', 'Exam deleted.')
    setView('list')
    setSelectedExam(null)
    loadExams()
  }

  const counts = {
    scheduled: exams.filter(e => e.status === 'scheduled').length,
    ongoing: exams.filter(e => e.status === 'ongoing').length,
    completed: exams.filter(e => e.status === 'completed').length,
    total: exams.length
  }

  // ─── LOADING SPINNER ────────────────────────────────────────────────────
  if (detailLoading) return (
    <div className="flex-1 flex items-center justify-center h-64">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-500 text-sm">Loading exam…</p>
      </div>
    </div>
  )

  // ─── MARK ENTRY VIEW ────────────────────────────────────────────────────
  if (view === 'markEntry' && selectedExam) {
    return (
      <div className="w-full flex flex-col min-h-0">
        <div className="flex items-center gap-2 mb-4">
          <button onClick={() => setView('detail')} className="flex items-center gap-1 text-gray-400 hover:text-gray-700 text-sm transition-colors">
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <span className="text-gray-300">/</span>
          <span className="text-gray-700 text-sm font-semibold">{selectedExam.title} — Mark Entry</span>
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between"
            style={{ background: 'linear-gradient(135deg,#1B2A4A,#0d3558)' }}>
            <div>
              <p className="text-white font-bold">{selectedExam.title}</p>
              <p className="text-blue-200 text-xs mt-0.5">{selectedExam.subject} · {fmtDate(selectedExam.exam_date)} · Total: {selectedExam.total_marks} marks · Pass: {selectedExam.passing_marks}</p>
            </div>
            <button onClick={handleSaveResults} disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60">
              <Save className="w-4 h-4" />{saving ? 'Saving…' : 'Save Results'}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {['#', 'Student', 'Roll No', 'Absent?', `Marks / ${selectedExam.total_marks}`, 'Grade Preview', 'Remarks'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedExam.results.map((r, i) => {
                  const entry = markEntries[r.student_id] ?? { marks: '', absent: false, remarks: '' }
                  const pct = entry.absent ? null : (entry.marks ? (Number(entry.marks) / selectedExam.total_marks) * 100 : null)
                  const grade = pct === null ? '—' : pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : pct >= 40 ? 'E' : 'F'
                  return (
                    <tr key={r.student_id} className={`border-b border-gray-50 transition-colors ${entry.absent ? 'bg-red-50/40' : 'hover:bg-blue-50/20'}`}>
                      <td className="px-4 py-3 text-gray-400 text-xs">{i + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-800 text-xs">{r.full_name}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{r.admission_no}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{r.roll_no || '—'}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => setMarkEntries(p => ({ ...p, [r.student_id]: { ...entry, absent: !entry.absent, marks: !entry.absent ? '' : entry.marks } }))}
                          className={`w-9 h-5 rounded-full transition-colors relative ${entry.absent ? 'bg-red-400' : 'bg-gray-200'}`}>
                          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${entry.absent ? 'left-4' : 'left-0.5'}`} />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        {entry.absent
                          ? <span className="text-xs text-red-400 font-medium">Absent</span>
                          : <input type="number" min={0} max={selectedExam.total_marks}
                              value={entry.marks}
                              onChange={e => setMarkEntries(p => ({ ...p, [r.student_id]: { ...entry, marks: e.target.value } }))}
                              className="w-20 px-2 py-1.5 border border-gray-200 rounded-lg text-sm focus:border-blue-400 outline-none" />
                        }
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: gradeColor(grade) + '20', color: gradeColor(grade) }}>{grade}</span>
                      </td>
                      <td className="px-4 py-3">
                        <input type="text" value={entry.remarks}
                          onChange={e => setMarkEntries(p => ({ ...p, [r.student_id]: { ...entry, remarks: e.target.value } }))}
                          placeholder="Optional note…"
                          className="w-32 px-2 py-1.5 border border-gray-200 rounded-lg text-xs focus:border-blue-400 outline-none" />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {selectedExam.results.length === 0 && (
              <div className="py-12 text-center text-gray-400">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p className="text-sm font-medium">No students enrolled in this class</p>
                <p className="text-xs mt-1 text-gray-300">Assign students to the class first</p>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ─── DETAIL VIEW ────────────────────────────────────────────────────────
  if (view === 'detail' && selectedExam) {
    const s = STATUS_META[selectedExam.status] ?? STATUS_META.scheduled
    const st = selectedExam.stats
    const passRate = st.appeared > 0 ? Math.round((st.passed / st.appeared) * 100) : 0

    return (
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}
        className="w-full flex flex-col min-h-0">
        <div className="flex items-center gap-2 mb-4">
          <button onClick={() => { setView('list'); setSelectedExam(null) }}
            className="flex items-center gap-1 text-gray-400 hover:text-gray-700 text-sm transition-colors">
            <ChevronLeft className="w-4 h-4" /> Examinations
          </button>
          <span className="text-gray-300">/</span>
          <span className="text-gray-700 text-sm font-semibold truncate max-w-xs">{selectedExam.title}</span>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col flex-1 min-h-0">
          {/* Header */}
          <div className="px-6 pt-5 pb-5 flex-shrink-0" style={{ background: 'linear-gradient(135deg,#1B2A4A 0%,#0d3558 100%)' }}>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 text-2xl font-black text-white"
                  style={{ background: 'rgba(255,255,255,0.15)' }}>
                  <BookOpen className="w-7 h-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-white text-xl font-bold">{selectedExam.title}</h2>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold border" style={{ background: s.bg, color: s.color, borderColor: s.border }}>{s.label}</span>
                    <span className="text-[10px] px-2 py-0.5 bg-white/10 text-blue-200 rounded-full font-semibold capitalize">{selectedExam.exam_type.replace('_', ' ')}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
                    <span className="text-blue-200 text-xs flex items-center gap-1"><BookOpen className="w-3 h-3" />{selectedExam.subject}</span>
                    <span className="text-blue-200 text-xs flex items-center gap-1"><Calendar className="w-3 h-3" />{fmtDate(selectedExam.exam_date)}</span>
                    {selectedExam.start_time && <span className="text-blue-200 text-xs flex items-center gap-1"><Clock className="w-3 h-3" />{selectedExam.start_time}</span>}
                    {selectedExam.class_name && <span className="text-blue-200 text-xs flex items-center gap-1"><Users className="w-3 h-3" />{selectedExam.class_name}{selectedExam.class_section ? ` — ${selectedExam.class_section}` : ''}</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {selectedExam.status !== 'completed' && (
                  <button onClick={() => openMarkEntry(selectedExam)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-xl text-xs font-semibold transition-colors">
                    <Edit3 className="w-3.5 h-3.5" /> Enter Marks
                  </button>
                )}
                <button onClick={() => handleDelete(selectedExam.id)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-red-500/80 hover:bg-red-600 text-white rounded-xl text-xs font-semibold transition-colors">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>

            {/* Stats strip */}
            <div className="grid grid-cols-5 gap-2">
              {[
                { label: 'Total Marks', value: String(selectedExam.total_marks), color: '#93c5fd' },
                { label: 'Pass Marks', value: String(selectedExam.passing_marks), color: '#6ee7b7' },
                { label: 'Appeared', value: String(st.appeared), color: '#fcd34d' },
                { label: 'Passed', value: String(st.passed), color: '#86efac' },
                { label: 'Pass Rate', value: `${passRate}%`, color: passRate >= 80 ? '#86efac' : passRate >= 50 ? '#fcd34d' : '#fca5a5' },
              ].map(k => (
                <div key={k.label} className="bg-white/10 rounded-xl px-2 py-2 text-center">
                  <p className="text-base font-black" style={{ color: k.color }}>{k.value}</p>
                  <p className="text-[9px] uppercase tracking-wide text-blue-200 mt-0.5">{k.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Results table */}
          <div className="flex-1 overflow-y-auto">
            {selectedExam.results.length > 0 ? (
              <>
                {/* Summary analytics */}
                <div className="grid grid-cols-3 gap-4 p-5">
                  <div className="rounded-2xl p-4 bg-blue-50 border border-blue-100">
                    <p className="text-2xl font-black text-blue-700">{st.average > 0 ? st.average.toFixed(1) : '—'}</p>
                    <p className="text-xs font-semibold text-blue-600 mt-0.5">Class Average</p>
                    <p className="text-[10px] text-gray-400 mt-1">out of {selectedExam.total_marks}</p>
                  </div>
                  <div className="rounded-2xl p-4 bg-green-50 border border-green-100">
                    <p className="text-2xl font-black text-green-700">{st.highest > 0 ? st.highest : '—'}</p>
                    <p className="text-xs font-semibold text-green-600 mt-0.5">Highest Marks</p>
                    <p className="text-[10px] text-gray-400 mt-1">Top performer</p>
                  </div>
                  <div className="rounded-2xl p-4 bg-amber-50 border border-amber-100">
                    <p className="text-2xl font-black text-amber-700">{st.absent}</p>
                    <p className="text-xs font-semibold text-amber-600 mt-0.5">Absent</p>
                    <p className="text-[10px] text-gray-400 mt-1">of {st.total} students</p>
                  </div>
                </div>

                {/* Grade distribution */}
                <div className="px-5 pb-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Grade Distribution</p>
                  <div className="flex gap-2 flex-wrap">
                    {['A+', 'A', 'B', 'C', 'D', 'E', 'F'].map(g => {
                      const cnt = selectedExam.results.filter(r => r.grade === g).length
                      if (cnt === 0) return null
                      return (
                        <div key={g} className="px-3 py-1.5 rounded-xl text-center border" style={{ background: gradeColor(g) + '15', borderColor: gradeColor(g) + '40' }}>
                          <p className="text-sm font-black" style={{ color: gradeColor(g) }}>{g}</p>
                          <p className="text-[10px] text-gray-500">{cnt} student{cnt !== 1 ? 's' : ''}</p>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Results table */}
                <div className="px-5 pb-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Student Results</p>
                  <div className="overflow-hidden rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          {['Rank', 'Student', 'Roll', 'Marks', '% Score', 'Grade', 'Status', 'Remarks'].map(h => (
                            <th key={h} className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wide text-gray-500 whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {[...selectedExam.results]
                          .sort((a, b) => (b.marks_obtained ?? -1) - (a.marks_obtained ?? -1))
                          .map((r, i) => {
                            const pct = r.marks_obtained !== null ? Math.round((r.marks_obtained / selectedExam.total_marks) * 100) : null
                            const passed = !r.is_absent && r.marks_obtained !== null && r.marks_obtained >= selectedExam.passing_marks
                            return (
                              <tr key={r.student_id} className={`border-b border-gray-50 transition-colors ${r.is_absent ? 'bg-red-50/30' : 'hover:bg-gray-50/50'}`}>
                                <td className="px-4 py-2.5">
                                  {r.is_absent ? <span className="text-gray-300 text-xs">—</span>
                                    : <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black text-white inline-flex`}
                                        style={{ background: i === 0 ? '#f59e0b' : i === 1 ? '#9ca3af' : i === 2 ? '#cd7c47' : '#e5e7eb', color: i < 3 ? 'white' : '#6b7280' }}>
                                        {i + 1}
                                      </span>
                                  }
                                </td>
                                <td className="px-4 py-2.5">
                                  <p className="font-semibold text-gray-800 text-xs">{r.full_name}</p>
                                  <p className="text-[10px] text-gray-400 font-mono">{r.admission_no}</p>
                                </td>
                                <td className="px-4 py-2.5 text-gray-500 text-xs">{r.roll_no || '—'}</td>
                                <td className="px-4 py-2.5 text-sm font-bold text-gray-800">
                                  {r.is_absent ? <span className="text-red-400 text-xs">Absent</span> : r.marks_obtained ?? '—'}
                                </td>
                                <td className="px-4 py-2.5">
                                  {pct !== null && !r.is_absent
                                    ? <div className="flex items-center gap-2">
                                        <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 60 ? '#16a34a' : pct >= 40 ? '#d97706' : '#dc2626' }} />
                                        </div>
                                        <span className="text-xs font-semibold text-gray-600">{pct}%</span>
                                      </div>
                                    : <span className="text-gray-300 text-xs">—</span>}
                                </td>
                                <td className="px-4 py-2.5">
                                  <span className="px-2 py-0.5 rounded-full text-xs font-bold"
                                    style={{ background: gradeColor(r.grade) + '20', color: gradeColor(r.grade) }}>
                                    {r.grade || '—'}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5">
                                  {r.is_absent
                                    ? <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-500 border border-red-100">Absent</span>
                                    : passed
                                      ? <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-600 border border-green-100">Pass</span>
                                      : <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-500 border border-red-100">Fail</span>}
                                </td>
                                <td className="px-4 py-2.5 text-xs text-gray-400">{r.remarks || '—'}</td>
                              </tr>
                            )
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-16 text-center text-gray-400 flex flex-col items-center">
                <FileText className="w-12 h-12 mb-4 opacity-20" />
                <p className="font-semibold">No results entered yet</p>
                <p className="text-xs mt-1 text-gray-300">Click "Enter Marks" to add student results</p>
                <button onClick={() => openMarkEntry(selectedExam)}
                  className="mt-4 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
                  <Edit3 className="w-4 h-4" /> Enter Marks Now
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    )
  }

  // ─── LIST VIEW ──────────────────────────────────────────────────────────
  return (
    <div className="w-full">
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${toast.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Examinations</h1>
          <p className="text-gray-500 text-sm mt-0.5">Schedule, conduct, and analyse exam results</p>
        </div>
        <button onClick={() => setScheduleModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-all"
          style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
          <Plus size={15} /> Schedule Exam
        </button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        {[
          { label: 'Total Exams', value: counts.total, color: '#2563eb', bg: '#eff6ff', icon: ClipboardList },
          { label: 'Scheduled', value: counts.scheduled, color: '#2563eb', bg: '#dbeafe', icon: Calendar },
          { label: 'Ongoing', value: counts.ongoing, color: '#d97706', bg: '#fffbeb', icon: Clock },
          { label: 'Completed', value: counts.completed, color: '#16a34a', bg: '#f0fdf4', icon: CheckCircle },
        ].map((c, i) => {
          const Icon = c.icon
          return (
            <motion.div key={c.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className="rounded-2xl p-4 border flex items-center gap-3" style={{ background: c.bg }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-white/60">
                <Icon className="w-5 h-5" style={{ color: c.color }} />
              </div>
              <div>
                <p className="text-2xl font-black" style={{ color: c.color }}>{c.value}</p>
                <p className="text-xs font-semibold text-gray-600">{c.label}</p>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        {['all', 'scheduled', 'ongoing', 'completed', 'cancelled'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize"
            style={filter === f
              ? { background: '#1B4F72', color: 'white' }
              : { background: 'white', color: '#6B7A8D', border: '1px solid #E5E7EB' }}>
            {f === 'all' ? `All (${counts.total})` : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Exam list */}
      {loading ? (
        <div className="card p-12 text-center text-gray-400">Loading exams…</div>
      ) : exams.length === 0 ? (
        <div className="card p-16 flex flex-col items-center text-center">
          <ClipboardList className="w-12 h-12 text-gray-200 mb-4" />
          <p className="text-gray-400 font-semibold text-lg mb-1">No exams found</p>
          <p className="text-gray-300 text-sm mb-4">Schedule your first exam to get started</p>
          <button onClick={() => setScheduleModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
            style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
            <Plus size={14} /> Schedule Exam
          </button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="grid px-5 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 bg-gray-50"
            style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr 1fr' }}>
            {['Exam / Subject', 'Class', 'Date', 'Marks', 'Results', 'Type', 'Status'].map(h => <span key={h}>{h}</span>)}
          </div>
          {exams.map((exam, i) => {
            const s = STATUS_META[exam.status] ?? STATUS_META.scheduled
            const resultProgress = exam.class_size && exam.class_size > 0
              ? Math.round(((exam.results_entered ?? 0) / exam.class_size) * 100)
              : 0
            return (
              <motion.div key={exam.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                onClick={() => openDetail(exam)}
                className="grid px-5 py-4 border-b border-gray-50 last:border-0 hover:bg-blue-50/20 transition-colors items-center cursor-pointer"
                style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr 1fr' }}>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800 leading-tight">{exam.title}</p>
                    <p className="text-xs text-gray-400">{exam.subject}</p>
                  </div>
                </div>
                <span className="text-xs text-gray-600 font-medium">
                  {exam.class_name ? `${exam.class_name}${exam.class_section ? ` ${exam.class_section}` : ''}` : <span className="text-gray-300">All classes</span>}
                </span>
                <div className="flex items-center gap-1 text-xs text-gray-600">
                  <Calendar className="w-3 h-3 text-gray-400" />
                  {fmtDate(exam.exam_date).split(' ').slice(0, 2).join(' ')}
                </div>
                <span className="text-xs font-semibold text-gray-700">{exam.total_marks} marks</span>
                <div>
                  {exam.status === 'completed' ? (
                    <div className="flex items-center gap-1">
                      <div className="w-12 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-green-400 rounded-full" style={{ width: `${resultProgress}%` }} />
                      </div>
                      <span className="text-[10px] text-gray-500">{exam.results_entered ?? 0}/{exam.class_size ?? 0}</span>
                    </div>
                  ) : (
                    <span className="text-gray-300 text-xs">Not entered</span>
                  )}
                </div>
                <span className="text-xs capitalize text-gray-500">{exam.exam_type.replace('_', ' ')}</span>
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                    style={{ background: s.bg, color: s.color, borderColor: s.border }}>
                    {s.label}
                  </span>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Schedule Exam Modal */}
      <AnimatePresence>
        {scheduleModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}
            onClick={e => e.target === e.currentTarget && setScheduleModal(false)}>
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
                <div>
                  <h2 className="font-bold text-gray-800">Schedule New Exam</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Fill in the exam details below</p>
                </div>
                <button onClick={() => setScheduleModal(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Exam Title *</label>
                    <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Mid-Term Mathematics 2026"
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Subject *</label>
                    <input value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} placeholder="e.g. Mathematics"
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Exam Type</label>
                    <select value={form.exam_type} onChange={e => setForm(p => ({ ...p, exam_type: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white capitalize">
                      {EXAM_TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Class</label>
                    <select value={form.class_id} onChange={e => setForm(p => ({ ...p, class_id: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
                      <option value="">All / Not specific</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}{c.section ? ` — ${c.section}` : ''}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Term</label>
                    <select value={form.term} onChange={e => setForm(p => ({ ...p, term: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
                      {['Term 1', 'Term 2', 'Term 3', 'Annual'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Exam Date *</label>
                    <input type="date" value={form.exam_date} onChange={e => setForm(p => ({ ...p, exam_date: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Start Time</label>
                    <input type="time" value={form.start_time} onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Duration (min)</label>
                    <input type="number" value={form.duration_min} onChange={e => setForm(p => ({ ...p, duration_min: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Total Marks</label>
                    <input type="number" value={form.total_marks} onChange={e => setForm(p => ({ ...p, total_marks: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Passing Marks</label>
                    <input type="number" value={form.passing_marks} onChange={e => setForm(p => ({ ...p, passing_marks: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Academic Year</label>
                    <input value={form.academic_year} onChange={e => setForm(p => ({ ...p, academic_year: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Venue</label>
                    <input value={form.venue} onChange={e => setForm(p => ({ ...p, venue: e.target.value }))} placeholder="e.g. Room 12, Hall A"
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Notes</label>
                    <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="Any special instructions…"
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-400 resize-none" />
                  </div>
                </div>
              </div>
              <div className="px-6 pb-5 flex gap-3 sticky bottom-0 bg-white border-t border-gray-100 pt-4">
                <button onClick={() => setScheduleModal(false)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors">Cancel</button>
                <button onClick={handleSchedule} disabled={saving}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
                  {saving ? 'Scheduling…' : 'Schedule Exam'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
