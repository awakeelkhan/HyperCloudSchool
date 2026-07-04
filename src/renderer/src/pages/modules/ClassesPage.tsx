import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, BookOpen, Users, CheckCircle, AlertCircle, ChevronLeft,
  GraduationCap, User, Phone, Mail, MapPin, Calendar, Briefcase,
  DollarSign, BarChart2, UserCheck, UserX,
  Heart, Activity, RefreshCw, Save
} from 'lucide-react'
import type { ClassItem, ClassDetail, StaffMember } from '../../env.d'
import ClassFormPage from './ClassFormPage'


export default function ClassesPage(): React.JSX.Element {
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const [selectedClass, setSelectedClass] = useState<ClassDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'students' | 'teacher' | 'fees' | 'attendance'>('overview')
  const [editingTeacher, setEditingTeacher] = useState(false)
  const [teacherSaving, setTeacherSaving] = useState(false)
  const [pendingTeacherId, setPendingTeacherId] = useState<string>('')

  const load = async () => {
    setLoading(true)
    const res = await window.api.classes.list()
    if (res.success) setClasses(res.data)
    setLoading(false)
  }

  useEffect(() => {
    load()
    window.api.staff.list().then(r => { if (r.success) setStaff(r.data.filter(s => s.role === 'teacher')) })
  }, [])

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg }); setTimeout(() => setToast(null), 3000)
  }


  const saveTeacher = async (teacherId: number | null): Promise<void> => {
    if (!selectedClass) return
    setTeacherSaving(true)
    const res = await window.api.classes.updateTeacher(selectedClass.id, teacherId)
    setTeacherSaving(false)
    if (res.success) {
      showToast('success', 'Class teacher updated.')
      setEditingTeacher(false)
      openClassDetail(selectedClass as unknown as ClassItem)
    } else {
      showToast('error', (res as { error?: string }).error ?? 'Failed to update teacher.')
    }
  }

  const openClassDetail = async (cls: ClassItem) => {
    setSelectedClass(null)
    setActiveTab('overview')
    setDetailLoading(true)
    try {
      const r = await window.api.classes.getWithStudents(cls.id)
      if (r.success) {
        setSelectedClass(r.data)
      } else {
        showToast('error', (r as { error?: string }).error ?? 'Failed to load class details.')
      }
    } catch (e) {
      showToast('error', String(e))
    } finally {
      setDetailLoading(false)
    }
  }

  const CLASS_COLORS = ['#1B4F72', '#145A32', '#7D3C98', '#D4AC0D', '#1ABC9C', '#E74C3C', '#2980B9', '#E67E22']

  if (detailLoading) {
    return (
      <div className="flex-1 flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading class details…</p>
        </div>
      </div>
    )
  }

  if (selectedClass) {
    const cls = selectedClass
    const attRate = cls.attendanceDays.length
      ? Math.round(cls.attendanceDays.reduce((s, d) => s + (d.total > 0 ? (Number(d.present) / Number(d.total)) * 100 : 0), 0) / cls.attendanceDays.length)
      : 0
    const feeCollected = Number(cls.feeStats?.collected_this_month ?? 0)
    const feeExpected = Number(cls.feeStats?.monthly_expected ?? 0)
    const feeRate = feeExpected > 0 ? Math.round((feeCollected / feeExpected) * 100) : 0

    const TABS = [
      { id: 'overview', label: 'Overview', icon: BarChart2 },
      { id: 'students', label: `Students (${cls.studentCount})`, icon: GraduationCap },
      { id: 'teacher', label: 'Teacher', icon: User },
      { id: 'fees', label: 'Fees', icon: DollarSign },
      { id: 'attendance', label: 'Attendance', icon: Activity },
    ] as const

    return (
      <motion.div
        initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="w-full h-full flex flex-col min-h-0"
      >
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-3 flex-shrink-0">
          <button onClick={() => { setSelectedClass(null); setActiveTab('overview') }}
            className="flex items-center gap-1 text-gray-400 hover:text-gray-700 text-sm transition-colors">
            <ChevronLeft className="w-4 h-4" /> Classes
          </button>
          <span className="text-gray-300 text-sm">/</span>
          <span className="text-gray-700 text-sm font-semibold">{cls.name}{cls.section ? ` — Section ${cls.section}` : ''}</span>
        </div>

        <div className="flex flex-col flex-1 min-h-0 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

          {/* Header Banner */}
          <div className="px-6 pt-5 pb-0 flex-shrink-0" style={{ background: 'linear-gradient(135deg,#1B2A4A 0%,#0d3558 100%)' }}>
            <div className="flex items-start gap-4 mb-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 text-2xl font-black text-white"
                style={{ background: 'rgba(255,255,255,0.15)' }}>
                {cls.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-white text-xl font-bold">{cls.name}{cls.section ? ` — Section ${cls.section}` : ''}</h2>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                  {cls.teacher_name
                    ? <span className="text-blue-200 text-xs flex items-center gap-1"><User className="w-3 h-3" />{cls.teacher_name}{cls.teacher_subject ? ` · ${cls.teacher_subject}` : ''}</span>
                    : <span className="text-blue-300/60 text-xs italic">No class teacher assigned</span>
                  }
                  <span className="text-blue-200 text-xs flex items-center gap-1"><Calendar className="w-3 h-3" />{cls.academic_year ?? '—'}</span>
                </div>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-5 gap-2 mb-4">
              {[
                { label: 'Students', value: String(cls.studentCount), icon: GraduationCap, color: '#60a5fa' },
                { label: 'Male', value: String(cls.maleCount), icon: UserCheck, color: '#818cf8' },
                { label: 'Female', value: String(cls.femaleCount), icon: UserCheck, color: '#f472b6' },
                { label: 'Attendance', value: `${attRate}%`, icon: Activity, color: '#34d399' },
                { label: 'Alumni', value: String(cls.alumniCount), icon: UserX, color: '#fbbf24' },
              ].map(s => (
                <div key={s.label} className="bg-white/10 rounded-xl px-2 py-2 text-center">
                  <p className="text-white text-base font-bold leading-tight" style={{ color: s.color }}>{s.value}</p>
                  <p className="text-blue-200 text-[10px] uppercase tracking-wide mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Tab Bar */}
            <div className="flex gap-1 -mb-px">
              {TABS.map(t => {
                const Icon = t.icon
                return (
                  <button key={t.id} onClick={() => setActiveTab(t.id as typeof activeTab)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2
                      ${activeTab === t.id
                        ? 'bg-white text-blue-700 border-blue-600'
                        : 'text-blue-200/70 border-transparent hover:text-white hover:bg-white/10'}`}>
                    <Icon className="w-3.5 h-3.5" />{t.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto">

            {/* ─── OVERVIEW ─── */}
            {activeTab === 'overview' && (
              <div className="p-6 space-y-6">
                {/* KPI Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Enrolled', value: cls.studentCount, sub: `${cls.maleCount} boys · ${cls.femaleCount} girls`, color: '#2563eb', bg: '#eff6ff' },
                    { label: 'Avg Attendance', value: `${attRate}%`, sub: 'Last 30 days', color: attRate >= 80 ? '#059669' : attRate >= 60 ? '#d97706' : '#dc2626', bg: attRate >= 80 ? '#f0fdf4' : attRate >= 60 ? '#fffbeb' : '#fef2f2' },
                    { label: 'Fee Collected', value: `Rs ${feeCollected.toLocaleString()}`, sub: `This month · ${feeRate}% of target`, color: '#7c3aed', bg: '#f5f3ff' },
                    { label: 'Alumni', value: cls.alumniCount, sub: 'Left this class', color: '#b45309', bg: '#fffbeb' },
                  ].map(k => (
                    <div key={k.label} className="rounded-2xl p-4 border" style={{ background: k.bg, borderColor: k.bg }}>
                      <p className="text-2xl font-black" style={{ color: k.color }}>{k.value}</p>
                      <p className="text-xs font-semibold text-gray-700 mt-0.5">{k.label}</p>
                      <p className="text-[10px] text-gray-400 mt-1">{k.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Gender breakdown bar */}
                <div className="card p-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Gender Breakdown</p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden flex">
                      {cls.studentCount > 0 && <>
                        <div className="h-full bg-indigo-400 transition-all" style={{ width: `${(cls.maleCount / cls.studentCount) * 100}%` }} />
                        <div className="h-full bg-pink-400 transition-all" style={{ width: `${(cls.femaleCount / cls.studentCount) * 100}%` }} />
                      </>}
                    </div>
                    <span className="text-xs text-indigo-600 font-semibold flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-400 inline-block" />{cls.maleCount} Boys</span>
                    <span className="text-xs text-pink-500 font-semibold flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-pink-400 inline-block" />{cls.femaleCount} Girls</span>
                  </div>
                </div>

                {/* Fee progress */}
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Fee Collection — This Month</p>
                    <span className="text-sm font-bold text-purple-700">{feeRate}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-400 transition-all" style={{ width: `${Math.min(feeRate, 100)}%` }} />
                  </div>
                  <div className="flex justify-between mt-2 text-xs text-gray-500">
                    <span>Collected: <strong className="text-gray-800">Rs {feeCollected.toLocaleString()}</strong></span>
                    <span>Expected: <strong className="text-gray-800">Rs {feeExpected.toLocaleString()}</strong></span>
                  </div>
                </div>

                {/* Attendance last 7 days */}
                {cls.attendanceDays.length > 0 && (
                  <div className="card p-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Recent Attendance (last 7 sessions)</p>
                    <div className="flex gap-2 flex-wrap">
                      {cls.attendanceDays.slice(0, 7).map(d => {
                        const rate = d.total > 0 ? Math.round((Number(d.present) / Number(d.total)) * 100) : 0
                        return (
                          <div key={d.date} className="flex flex-col items-center gap-1">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                              style={{ background: rate >= 80 ? '#10b981' : rate >= 60 ? '#f59e0b' : '#ef4444' }}>
                              {rate}%
                            </div>
                            <span className="text-[9px] text-gray-400">{d.date.slice(5)}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ─── STUDENTS ─── */}
            {activeTab === 'students' && (
              <div className="p-6">
                {/* Active Students */}
                <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                  Active Students — {cls.studentCount}
                </p>
                {cls.students.length > 0 ? (
                  <div className="overflow-hidden rounded-xl border border-gray-100 mb-6">
                    <table className="w-full text-sm">
                      <thead>
                        <tr style={{ background: '#F7F9FC', borderBottom: '1px solid #E8EDF2' }}>
                          {['#', 'Adm. No', 'Full Name', "Father's Name", 'Roll', 'Gender', 'Phone', 'Attendance', 'Fee Paid'].map(h => (
                            <th key={h} className="text-left px-3 py-2.5 text-[10px] font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {cls.students.map((s, idx) => {
                          const rate = s.att_total > 0 ? Math.round((s.att_present / s.att_total) * 100) : null
                          return (
                            <tr key={s.id} className="border-b border-gray-50 hover:bg-blue-50/30 transition-colors">
                              <td className="px-3 py-2.5 text-gray-400 text-xs">{idx + 1}</td>
                              <td className="px-3 py-2.5 font-mono text-xs font-semibold text-blue-700">{s.admission_no}</td>
                              <td className="px-3 py-2.5 font-semibold text-gray-800 whitespace-nowrap">{s.full_name}</td>
                              <td className="px-3 py-2.5 text-gray-500 text-xs">{s.father_name || '—'}</td>
                              <td className="px-3 py-2.5 text-gray-500 text-xs">{s.roll_no || '—'}</td>
                              <td className="px-3 py-2.5">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${s.gender === 'male' ? 'bg-indigo-50 text-indigo-600' : 'bg-pink-50 text-pink-600'}`}>{s.gender}</span>
                              </td>
                              <td className="px-3 py-2.5 text-gray-500 text-xs">{s.phone || '—'}</td>
                              <td className="px-3 py-2.5">
                                {rate !== null
                                  ? <span className={`text-xs font-bold ${rate >= 80 ? 'text-green-600' : rate >= 60 ? 'text-yellow-600' : 'text-red-500'}`}>{rate}%</span>
                                  : <span className="text-gray-300 text-xs">—</span>}
                              </td>
                              <td className="px-3 py-2.5 text-xs font-semibold text-purple-700">
                                {s.total_paid > 0 ? `Rs ${Number(s.total_paid).toLocaleString()}` : <span className="text-gray-300">—</span>}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400">
                    <GraduationCap className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">No students enrolled yet</p>
                    <p className="text-xs mt-1">Go to Students module and assign them to this class</p>
                  </div>
                )}

                {/* Alumni */}
                {cls.alumniCount > 0 && (
                  <>
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3 mt-2">
                      Alumni / Left Students — {cls.alumniCount}
                    </p>
                    <div className="overflow-hidden rounded-xl border border-amber-100 bg-amber-50/30">
                      <table className="w-full text-sm">
                        <thead>
                          <tr style={{ background: '#FEF3C7', borderBottom: '1px solid #FDE68A' }}>
                            {['Adm. No', 'Full Name', "Father's Name", 'Gender', 'Admitted', 'Left On'].map(h => (
                              <th key={h} className="text-left px-3 py-2.5 text-[10px] font-semibold text-amber-700 uppercase tracking-wide">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {cls.alumni.map(a => (
                            <tr key={a.id} className="border-b border-amber-50 hover:bg-amber-50/50 transition-colors">
                              <td className="px-3 py-2.5 font-mono text-xs font-semibold text-amber-700">{a.admission_no}</td>
                              <td className="px-3 py-2.5 font-semibold text-gray-700">{a.full_name}</td>
                              <td className="px-3 py-2.5 text-gray-500 text-xs">{a.father_name || '—'}</td>
                              <td className="px-3 py-2.5">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${a.gender === 'male' ? 'bg-indigo-50 text-indigo-600' : 'bg-pink-50 text-pink-600'}`}>{a.gender}</span>
                              </td>
                              <td className="px-3 py-2.5 text-gray-500 text-xs">{a.admission_date || '—'}</td>
                              <td className="px-3 py-2.5 text-xs font-semibold text-red-500">{a.left_date || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ─── TEACHER ─── */}
            {activeTab === 'teacher' && (
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Class Teacher</p>
                  <button onClick={() => {
                    if (!editingTeacher) setPendingTeacherId(cls.teacher_id ? String(cls.teacher_id) : '')
                    setEditingTeacher(e => !e)
                  }} className="text-xs text-blue-600 font-semibold hover:underline">
                    {editingTeacher ? 'Cancel' : cls.teacher_name ? 'Change Teacher' : 'Assign Teacher'}
                  </button>
                </div>

                {editingTeacher ? (
                  <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Select Teacher</label>
                    <select
                      value={pendingTeacherId}
                      onChange={e => setPendingTeacherId(e.target.value)}
                      disabled={teacherSaving}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 bg-white mb-3"
                    >
                      <option value="">— No teacher assigned —</option>
                      {staff.filter(s => s.is_active === 1).map(t => (
                        <option key={t.id} value={t.id}>{t.full_name} {t.subject ? `· ${t.subject}` : ''}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => saveTeacher(pendingTeacherId ? Number(pendingTeacherId) : null)}
                      disabled={teacherSaving || pendingTeacherId === (cls.teacher_id ? String(cls.teacher_id) : '')}
                      className="w-full py-2.5 rounded-xl text-sm font-semibold text-white transition-all flex items-center justify-center gap-2"
                      style={{ background: teacherSaving ? '#9ca3af' : 'linear-gradient(135deg,#16a34a,#15803d)' }}>
                      {teacherSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {teacherSaving ? 'Saving…' : 'Save Teacher'}
                    </button>
                  </div>
                ) : cls.teacher_name ? (
                  <div className="space-y-4">
                    {/* Teacher hero card */}
                    <div className="rounded-2xl p-5 flex items-start gap-4" style={{ background: 'linear-gradient(135deg,#f0fdf4,#dcfce7)' }}>
                      <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white flex-shrink-0"
                        style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)' }}>
                        {cls.teacher_name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-gray-800 text-lg">{cls.teacher_name}</h3>
                        <p className="text-green-700 text-sm font-medium">{cls.teacher_designation || 'Teacher'}{cls.teacher_subject ? ` · ${cls.teacher_subject}` : ''}</p>
                        <p className="text-gray-500 text-xs mt-1">Emp ID: {cls.teacher_emp_id || '—'}</p>
                      </div>
                      <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">Class Teacher</span>
                    </div>

                    {/* Info grid */}
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { icon: <Phone className="w-4 h-4" />, label: 'Phone', value: cls.teacher_phone },
                        { icon: <Mail className="w-4 h-4" />, label: 'Email', value: cls.teacher_email },
                        { icon: <Calendar className="w-4 h-4" />, label: 'Joining Date', value: cls.teacher_joining },
                        { icon: <MapPin className="w-4 h-4" />, label: 'Address', value: cls.teacher_address },
                        { icon: <Heart className="w-4 h-4" />, label: 'Blood Group', value: cls.teacher_blood_group },
                        { icon: <Briefcase className="w-4 h-4" />, label: 'Subject', value: cls.teacher_subject },
                      ].map(info => (
                        <div key={info.label} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                          <div className="text-gray-400 mt-0.5 flex-shrink-0">{info.icon}</div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{info.label}</p>
                            <p className="text-sm text-gray-800 font-medium mt-0.5">{info.value || '—'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-16 text-gray-400">
                    <User className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p className="font-semibold">No class teacher assigned</p>
                    <p className="text-xs mt-1">Click “Assign Teacher” above to select a teacher from the staff list</p>
                  </div>
                )}
              </div>
            )}

            {/* ─── FEES ─── */}
            {activeTab === 'fees' && (
              <div className="p-6 space-y-4">
                {/* Summary */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Monthly Expected', value: `Rs ${feeExpected.toLocaleString()}`, color: '#7c3aed', bg: '#f5f3ff' },
                    { label: 'Collected This Month', value: `Rs ${feeCollected.toLocaleString()}`, color: '#059669', bg: '#f0fdf4' },
                    { label: 'Collection Rate', value: `${feeRate}%`, color: feeRate >= 80 ? '#059669' : feeRate >= 60 ? '#d97706' : '#dc2626', bg: feeRate >= 80 ? '#f0fdf4' : feeRate >= 60 ? '#fffbeb' : '#fef2f2' },
                  ].map(k => (
                    <div key={k.label} className="rounded-2xl p-4 border" style={{ background: k.bg }}>
                      <p className="text-xl font-black" style={{ color: k.color }}>{k.value}</p>
                      <p className="text-xs font-semibold text-gray-600 mt-1">{k.label}</p>
                    </div>
                  ))}
                </div>

                {/* Per-student fee status */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Per Student Fee Overview</p>
                  <div className="overflow-hidden rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                      <thead>
                        <tr style={{ background: '#F7F9FC', borderBottom: '1px solid #E8EDF2' }}>
                          {['Student', 'Monthly Fee', 'Total Paid', 'Payments', 'Status'].map(h => (
                            <th key={h} className="text-left px-4 py-2.5 text-[10px] font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {cls.students.map(s => {
                          const monthlyFee = Number(s.monthly_fee ?? 0)
                          const paid = Number(s.total_paid ?? 0)
                          const paidCount = Number(s.payment_count ?? 0)
                          const hasDefault = monthlyFee > 0 && paid === 0
                          return (
                            <tr key={s.id} className="border-b border-gray-50 hover:bg-purple-50/30 transition-colors">
                              <td className="px-4 py-2.5">
                                <div>
                                  <p className="font-semibold text-gray-800 text-xs">{s.full_name}</p>
                                  <p className="text-[10px] text-gray-400 font-mono">{s.admission_no}</p>
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-sm font-semibold text-gray-700">
                                {monthlyFee > 0 ? `Rs ${monthlyFee.toLocaleString()}` : <span className="text-gray-300">—</span>}
                              </td>
                              <td className="px-4 py-2.5 text-sm font-bold text-purple-700">
                                {paid > 0 ? `Rs ${paid.toLocaleString()}` : <span className="text-gray-300">—</span>}
                              </td>
                              <td className="px-4 py-2.5 text-sm text-gray-500">{paidCount > 0 ? paidCount : '—'}</td>
                              <td className="px-4 py-2.5">
                                {monthlyFee === 0
                                  ? <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-500">N/A</span>
                                  : hasDefault
                                    ? <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-600">No Payment</span>
                                    : <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-50 text-green-600">Paid</span>
                                }
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ─── ATTENDANCE ─── */}
            {activeTab === 'attendance' && (
              <div className="p-6 space-y-4">
                {/* Summary KPIs */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Avg Attendance Rate', value: `${attRate}%`, color: attRate >= 80 ? '#059669' : attRate >= 60 ? '#d97706' : '#dc2626', bg: attRate >= 80 ? '#f0fdf4' : '#fef2f2' },
                    { label: 'Days Recorded', value: cls.attendanceDays.length, color: '#2563eb', bg: '#eff6ff' },
                    { label: 'Total Students', value: cls.studentCount, color: '#7c3aed', bg: '#f5f3ff' },
                  ].map(k => (
                    <div key={k.label} className="rounded-2xl p-4 border" style={{ background: k.bg }}>
                      <p className="text-xl font-black" style={{ color: k.color }}>{k.value}</p>
                      <p className="text-xs font-semibold text-gray-600 mt-1">{k.label}</p>
                    </div>
                  ))}
                </div>

                {/* Per-student attendance */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Per Student Attendance</p>
                  <div className="overflow-hidden rounded-xl border border-gray-100">
                    <table className="w-full text-sm">
                      <thead>
                        <tr style={{ background: '#F7F9FC', borderBottom: '1px solid #E8EDF2' }}>
                          {['Student', 'Present', 'Total Days', 'Rate', 'Status'].map(h => (
                            <th key={h} className="text-left px-4 py-2.5 text-[10px] font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {cls.students.map(s => {
                          const rate = s.att_total > 0 ? Math.round((s.att_present / s.att_total) * 100) : null
                          return (
                            <tr key={s.id} className="border-b border-gray-50 hover:bg-green-50/30 transition-colors">
                              <td className="px-4 py-2.5">
                                <p className="font-semibold text-gray-800 text-xs">{s.full_name}</p>
                                <p className="text-[10px] text-gray-400">{s.roll_no ? `Roll ${s.roll_no}` : s.admission_no}</p>
                              </td>
                              <td className="px-4 py-2.5 text-sm font-bold text-green-700">{s.att_present || '—'}</td>
                              <td className="px-4 py-2.5 text-sm text-gray-600">{s.att_total || '—'}</td>
                              <td className="px-4 py-2.5">
                                {rate !== null ? (
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden min-w-[40px]">
                                      <div className="h-full rounded-full" style={{ width: `${rate}%`, background: rate >= 80 ? '#10b981' : rate >= 60 ? '#f59e0b' : '#ef4444' }} />
                                    </div>
                                    <span className={`text-xs font-bold ${rate >= 80 ? 'text-green-600' : rate >= 60 ? 'text-yellow-600' : 'text-red-500'}`}>{rate}%</span>
                                  </div>
                                ) : <span className="text-gray-300 text-xs">No data</span>}
                              </td>
                              <td className="px-4 py-2.5">
                                {rate === null
                                  ? <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-400">No Record</span>
                                  : rate >= 80
                                    ? <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-50 text-green-600">Good</span>
                                    : rate >= 60
                                      ? <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-yellow-50 text-yellow-600">Average</span>
                                      : <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-600">At Risk</span>
                                }
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Daily log */}
                {cls.attendanceDays.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Daily Log — Last 30 Days</p>
                    <div className="space-y-1.5">
                      {cls.attendanceDays.map(d => {
                        const rate = d.total > 0 ? Math.round((Number(d.present) / Number(d.total)) * 100) : 0
                        return (
                          <div key={d.date} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                            <span className="text-xs text-gray-500 w-20 flex-shrink-0 font-mono">{d.date}</span>
                            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div className="h-full rounded-full transition-all" style={{ width: `${rate}%`, background: rate >= 80 ? '#10b981' : rate >= 60 ? '#f59e0b' : '#ef4444' }} />
                            </div>
                            <span className="text-xs font-bold w-10 text-right" style={{ color: rate >= 80 ? '#059669' : rate >= 60 ? '#d97706' : '#dc2626' }}>{rate}%</span>
                            <span className="text-[10px] text-gray-400 w-20 text-right flex-shrink-0">{d.present}/{d.total} present</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </motion.div>
    )
  }

  if (formOpen) {
    return (
      <ClassFormPage
        onSaved={() => { setFormOpen(false); load() }}
        onCancel={() => setFormOpen(false)}
      />
    )
  }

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

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Classes & Sections</h1>
          <p className="text-gray-500 text-sm mt-0.5">{classes.length} classes</p>
        </div>
        <button onClick={() => setFormOpen(true)} className="btn-primary flex items-center gap-2" style={{ padding: '10px 18px' }}>
          <Plus size={16} /> Add Class
        </button>
      </div>

      {loading ? (
        <div className="card p-12 text-center text-gray-400">Loading…</div>
      ) : classes.length === 0 ? (
        <div className="card p-16 flex flex-col items-center text-center">
          <BookOpen className="w-12 h-12 text-gray-200 mb-4" />
          <p className="text-gray-400 font-semibold text-lg mb-1">No classes yet</p>
          <p className="text-gray-300 text-sm">Add your first class to get started</p>
          <button onClick={() => setFormOpen(true)} className="btn-primary mt-5" style={{ padding: '8px 20px' }}>Add Class</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {classes.map((cls, i) => (
            <motion.div key={cls.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              onClick={() => openClassDetail(cls)}
              className="card p-5 group hover:shadow-md transition-all cursor-pointer hover:border-blue-200 hover:-translate-y-0.5">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
                style={{ background: CLASS_COLORS[i % CLASS_COLORS.length] + '20' }}>
                <BookOpen size={22} style={{ color: CLASS_COLORS[i % CLASS_COLORS.length] }} />
              </div>
              <h3 className="font-bold text-gray-800 text-base leading-tight">{cls.name}</h3>
              {cls.section && <p className="text-sm text-gray-500 mt-0.5">Section {cls.section}</p>}
              {cls.teacher_name && (
                <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-gray-100">
                  <Users size={12} className="text-gray-400" />
                  <p className="text-xs text-gray-500 truncate">{cls.teacher_name}</p>
                </div>
              )}
              {cls.academic_year && (
                <p className="text-[10px] text-gray-400 mt-1">{cls.academic_year}</p>
              )}
              <p className="text-[10px] text-blue-400 mt-2 font-medium opacity-0 group-hover:opacity-100 transition-opacity">View roster →</p>
            </motion.div>
          ))}
        </div>
      )}

    </div>
  )
}
