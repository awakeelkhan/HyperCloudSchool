import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle, Clock, Save, AlertCircle } from 'lucide-react'
import type { ClassItem, AttendanceEntry } from '../../env.d'

type Status = 'present' | 'absent' | 'late'

const STATUS_CONFIG = {
  present: { label: 'Present', color: '#16a34a', bg: '#f0fdf4', border: '#86efac', icon: CheckCircle },
  absent: { label: 'Absent', color: '#dc2626', bg: '#fef2f2', border: '#fca5a5', icon: XCircle },
  late: { label: 'Late', color: '#d97706', bg: '#fffbeb', border: '#fcd34d', icon: Clock }
}

export default function AttendancePage(): React.JSX.Element {
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [selectedClass, setSelectedClass] = useState<number | ''>('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [entries, setEntries] = useState<(AttendanceEntry & { localStatus: Status })[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    window.api.classes.list().then(r => { if (r.success) setClasses(r.data) })
  }, [])

  useEffect(() => {
    if (!selectedClass || !date) return
    setLoading(true)
    setEntries([])
    window.api.attendance.getByClassDate(Number(selectedClass), date).then(r => {
      if (r.success) {
        setEntries(r.data.map(s => ({ ...s, localStatus: (s.status as Status) ?? 'present' })))
      }
      setLoading(false)
    })
  }, [selectedClass, date])

  const toggle = (id: number, status: Status) => {
    setEntries(prev => prev.map(e => e.id === id ? { ...e, localStatus: status } : e))
    setSaved(false)
  }

  const markAll = (status: Status) => {
    setEntries(prev => prev.map(e => ({ ...e, localStatus: status })))
    setSaved(false)
  }

  const handleSave = async () => {
    if (!selectedClass || entries.length === 0) return
    setSaving(true)
    setError('')
    const records = entries.map(e => ({ studentId: e.id, status: e.localStatus }))
    const res = await window.api.attendance.markBulk(Number(selectedClass), date, records)
    setSaving(false)
    if (res.success) { setSaved(true); setTimeout(() => setSaved(false), 3000) }
    else setError('Failed to save attendance. Please try again.')
  }

  const present = entries.filter(e => e.localStatus === 'present').length
  const absent = entries.filter(e => e.localStatus === 'absent').length
  const late = entries.filter(e => e.localStatus === 'late').length
  const pct = entries.length ? Math.round((present / entries.length) * 100) : 0

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Attendance</h1>
        <p className="text-gray-500 text-sm mt-0.5">Mark daily attendance by class</p>
      </div>

      {/* Controls */}
      <div className="card p-4 mb-4 flex items-center gap-4 flex-wrap">
        <div className="flex-1 min-w-[180px]">
          <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 block">Class</label>
          <select value={selectedClass} onChange={e => setSelectedClass(e.target.value ? Number(e.target.value) : '')}
            className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
            <option value="">Select a class…</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}{c.section ? ` — Section ${c.section}` : ''}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 block">Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} max={new Date().toISOString().split('T')[0]}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400" />
        </div>
        {entries.length > 0 && (
          <div className="flex items-end gap-2 ml-auto">
            <button onClick={() => markAll('present')} className="px-3 py-2 rounded-lg text-xs font-semibold text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 transition-colors">All Present</button>
            <button onClick={() => markAll('absent')} className="px-3 py-2 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors">All Absent</button>
          </div>
        )}
      </div>

      {/* Summary */}
      {entries.length > 0 && (
        <div className="grid grid-cols-4 gap-3 mb-4">
          {[
            { label: 'Total', value: entries.length, color: '#1B4F72', bg: '#EBF5FB' },
            { label: 'Present', value: present, color: '#16a34a', bg: '#f0fdf4' },
            { label: 'Absent', value: absent, color: '#dc2626', bg: '#fef2f2' },
            { label: 'Attendance %', value: `${pct}%`, color: pct >= 75 ? '#16a34a' : '#d97706', bg: pct >= 75 ? '#f0fdf4' : '#fffbeb' }
          ].map(s => (
            <div key={s.label} className="card p-3 text-center">
              <p className="text-2xl font-extrabold" style={{ color: s.color }}>{s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Student List */}
      {!selectedClass ? (
        <div className="card p-12 text-center">
          <CheckCircle className="w-10 h-10 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Select a class to mark attendance</p>
        </div>
      ) : loading ? (
        <div className="card p-12 text-center text-gray-400">Loading students…</div>
      ) : entries.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400">No students found in this class.</p>
          <p className="text-gray-300 text-sm mt-1">Add students first via the Students module.</p>
        </div>
      ) : (
        <div className="card overflow-hidden mb-4">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-700">{entries.length} Students</p>
            <p className="text-xs text-gray-400">{date}</p>
          </div>
          <div className="divide-y divide-gray-50">
            {entries.map((e, i) => (
              <motion.div key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                className="flex items-center gap-4 px-4 py-3">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #1B4F72, #145A32)' }}>
                  {e.full_name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{e.full_name}</p>
                  <p className="text-xs text-gray-400">{e.roll_no ? `Roll ${e.roll_no} · ` : ''}{e.admission_no}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(Object.entries(STATUS_CONFIG) as [Status, typeof STATUS_CONFIG['present']][]).map(([s, cfg]) => {
                    const Icon = cfg.icon
                    const isActive = e.localStatus === s
                    return (
                      <button key={s} onClick={() => toggle(e.id, s)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                        style={{
                          background: isActive ? cfg.bg : 'transparent',
                          color: isActive ? cfg.color : '#9ca3af',
                          border: `1px solid ${isActive ? cfg.border : '#e5e7eb'}`,
                          transform: isActive ? 'scale(1.05)' : 'scale(1)'
                        }}>
                        <Icon size={12} />
                        {cfg.label}
                      </button>
                    )
                  })}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm mb-4">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {entries.length > 0 && (
        <button onClick={handleSave} disabled={saving}
          className="btn-primary flex items-center gap-2 ml-auto"
          style={{ padding: '10px 24px', display: 'flex' }}>
          {saving ? <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Saving…</> :
            saved ? <><CheckCircle size={16} />Attendance Saved!</> :
            <><Save size={16} />Save Attendance</>}
        </button>
      )}
    </div>
  )
}
