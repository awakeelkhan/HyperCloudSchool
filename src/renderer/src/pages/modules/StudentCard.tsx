import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User, Phone, MapPin, Calendar, GraduationCap, DollarSign,
  Edit2, AlertCircle, CheckCircle, ChevronLeft,
  Heart, Hash, BookOpen, Clock, UserCheck, UserX,
  Activity, TrendingUp, Users, Award, CreditCard, Printer, FileText
} from 'lucide-react'
import type { StudentDetail, ClassItem } from '../../env.d'
import StudentIdCard from './StudentIdCard'

interface StudentCardProps {
  studentId: number
  onClose: () => void
  onEdit: () => void
  classes: ClassItem[]
}

type Tab = 'overview' | 'profile' | 'fees' | 'attendance'


const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function fmt(date?: string): string {
  if (!date) return '—'
  const d = new Date(date)
  return isNaN(d.getTime()) ? date : d.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })
}

function age(dob?: string): string {
  if (!dob) return '—'
  const diff = Date.now() - new Date(dob).getTime()
  const years = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
  return isNaN(years) ? '—' : `${years} yrs`
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-')
  return `${MONTHS[parseInt(m) - 1] ?? m} ${y}`
}

export default function StudentCard({ studentId, onClose, onEdit, classes }: StudentCardProps): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('overview')
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [statusLoading, setStatusLoading] = useState(false)
  const [showIdCard, setShowIdCard] = useState(false)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)

  const load = async (): Promise<void> => {
    setLoading(true)
    const r = await window.api.students.getById(studentId)
    if (r.success) setStudent(r.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [studentId])

  const showToast = (type: 'success' | 'error', msg: string): void => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3000)
  }

  const toggleStatus = async (): Promise<void> => {
    if (!student) return
    setStatusLoading(true)
    const newStatus = student.is_active ? 0 : 1
    const leftDate = newStatus === 0 ? new Date().toISOString().split('T')[0] : null
    const r = await window.api.students.updateStatus(studentId, newStatus, leftDate)
    if (r.success) {
      showToast('success', newStatus === 0 ? 'Student marked as left' : 'Student re-enrolled')
      await load()
    } else {
      showToast('error', 'Failed to update status')
    }
    setStatusLoading(false)
  }

  const printStudentInfo = (): void => {
    if (!student) return
    const html = `
      <!DOCTYPE html>
      <html><head><title>Student Profile — ${student.full_name}</title>
        <style>
          @page { margin: 16mm; }
          body { font-family: 'Inter', Arial, sans-serif; padding: 40px; color: #1f2937; }
          .sheet { max-width: 620px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 16px; padding: 32px; }
          .header { text-align: center; border-bottom: 2px solid #1B4F72; padding-bottom: 16px; margin-bottom: 24px; }
          .title { font-size: 22px; font-weight: 900; color: #1B4F72; margin: 0; }
          .subtitle { font-size: 13px; color: #6b7280; margin-top: 4px; }
          .section { margin-bottom: 20px; }
          .section-title { font-size: 14px; font-weight: 800; color: #1B4F72; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; }
          .row { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px; }
          .label { color: #6b7280; }
          .value { font-weight: 700; }
          .footer { margin-top: 30px; text-align: center; font-size: 11px; color: #9ca3af; }
          .signature { margin-top: 40px; display: flex; justify-content: space-between; font-size: 12px; }
        </style>
      </head><body>
        <div class="sheet">
          <div class="header">
            <p class="title">Student Profile</p>
            <p class="subtitle">${student.class_name || ''}${student.class_section ? ` — ${student.class_section}` : ''} · Academic Year ${student.academic_year || '—'}</p>
          </div>
          <div class="section">
            <p class="section-title">Personal Information</p>
            <div class="grid">
              <div class="row"><span class="label">Full Name</span><span class="value">${student.full_name}</span></div>
              <div class="row"><span class="label">Admission No</span><span class="value">${student.admission_no}</span></div>
              <div class="row"><span class="label">Father's Name</span><span class="value">${student.father_name || '—'}</span></div>
              <div class="row"><span class="label">Mother's Name</span><span class="value">${student.mother_name || '—'}</span></div>
              <div class="row"><span class="label">Gender</span><span class="value">${student.gender || '—'}</span></div>
              <div class="row"><span class="label">Date of Birth</span><span class="value">${fmt(student.date_of_birth)} · ${age(student.date_of_birth)}</span></div>
              <div class="row"><span class="label">Blood Group</span><span class="value">${student.blood_group || '—'}</span></div>
              <div class="row"><span class="label">Phone</span><span class="value">${student.phone || '—'}</span></div>
            </div>
          </div>
          <div class="section">
            <p class="section-title">Academic Information</p>
            <div class="grid">
              <div class="row"><span class="label">Class</span><span class="value">${student.class_name || '—'}</span></div>
              <div class="row"><span class="label">Section</span><span class="value">${student.class_section || '—'}</span></div>
              <div class="row"><span class="label">Roll No</span><span class="value">${student.roll_no || '—'}</span></div>
              <div class="row"><span class="label">Admission Date</span><span class="value">${fmt(student.admission_date)}</span></div>
              <div class="row"><span class="label">Monthly Fee</span><span class="value">PKR ${Number(student.monthly_fee || 0).toLocaleString()}</span></div>
              <div class="row"><span class="label">Status</span><span class="value">${student.is_active ? 'Active' : 'Left'}</span></div>
            </div>
          </div>
          <div class="section">
            <p class="section-title">Contact Information</p>
            <div class="grid">
              <div class="row" style="grid-column:1/-1"><span class="label">Address</span><span class="value">${student.address || '—'}</span></div>
              <div class="row"><span class="label">Guardian Phone</span><span class="value">${student.guardian_phone || '—'}</span></div>
              <div class="row"><span class="label">Emergency Contact</span><span class="value">${student.emergency_contact || '—'}</span></div>
            </div>
          </div>
          <div class="signature">
            <span>Prepared by: _________________</span>
            <span>Principal: _________________</span>
          </div>
          <div class="footer">Generated by Al-Rayan ERP on ${new Date().toLocaleDateString('en-PK')}</div>
        </div>
      </body></html>
    `
    window.api.print.html(html, `Student Profile — ${student.full_name}`).catch(console.error)
  }

  const printCertificate = (type: 'bonafide' | 'character'): void => {
    if (!student) return
    const title = type === 'bonafide' ? 'Bonafide Certificate' : 'Character Certificate'
    const bodyText = type === 'bonafide'
      ? `This is to certify that <strong>${student.full_name}</strong>, son/daughter of <strong>${student.father_name || '—'}</strong>, is a bonafide student of this school. He/She is currently studying in <strong>${student.class_name || '—'}${student.class_section ? ` ${student.class_section}` : ''}</strong> (Roll No. <strong>${student.roll_no || '—'}</strong>) for the academic year <strong>${student.academic_year || '—'}</strong>.`
      : `This is to certify that <strong>${student.full_name}</strong>, son/daughter of <strong>${student.father_name || '—'}</strong>, bearing admission number <strong>${student.admission_no}</strong>, is a student of this school. His/Her conduct and behavior have been found to be <strong>satisfactory</strong> during his/her stay at the school.`
    const html = `
      <!DOCTYPE html>
      <html><head><title>${title} — ${student.full_name}</title>
        <style>
          @page { margin: 16mm; }
          body { font-family: 'Inter', Georgia, serif; padding: 40px; color: #1f2937; background: #f3f4f6; }
          .cert { max-width: 650px; margin: 0 auto; background: white; border: 8px double #1B4F72; border-radius: 16px; padding: 48px; text-align: center; }
          .cert-title { font-size: 26px; font-weight: 900; color: #1B4F72; margin-bottom: 24px; text-transform: uppercase; letter-spacing: 1px; }
          .cert-body { font-size: 16px; line-height: 1.8; text-align: justify; margin: 32px 0; }
          .cert-date { margin-top: 40px; font-size: 14px; }
          .cert-signature { margin-top: 60px; display: flex; justify-content: space-between; font-size: 14px; font-weight: 700; }
          .cert-seal { width: 90px; height: 90px; border: 2px solid #1B4F72; border-radius: 50%; margin: 24px auto; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #1B4F72; }
        </style>
      </head><body>
        <div class="cert">
          <div class="cert-title">${title}</div>
          <div class="cert-seal">SCHOOL SEAL</div>
          <div class="cert-body">${bodyText}</div>
          <p class="cert-date">Date: ${new Date().toLocaleDateString('en-PK')}</p>
          <div class="cert-signature">
            <span>Class Teacher</span>
            <span>Principal</span>
          </div>
        </div>
      </body></html>
    `
    window.api.print.html(html, title).catch(console.error)
  }

  const className = (id: number): string => classes.find(c => c.id === id)?.name ?? (student?.class_name ?? '—')
  const totalFees = student?.fees?.reduce((s, f) => s + Number(f.amount), 0) ?? 0
  const feeCount = student?.fees?.length ?? 0
  const attRate = student?.attendanceStats.rate ?? 0
  const attColor = attRate >= 75 ? '#16a34a' : attRate >= 50 ? '#d97706' : '#dc2626'

  const TABS = [
    { id: 'overview' as Tab, label: 'Overview', icon: TrendingUp },
    { id: 'profile' as Tab, label: 'Profile', icon: User },
    { id: 'fees' as Tab, label: 'Fees', icon: DollarSign },
    { id: 'attendance' as Tab, label: 'Attendance', icon: Activity },
  ]

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-500 text-sm">Loading student profile…</p>
      </div>
    </div>
  )

  if (!student) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <p className="text-gray-600">Student not found.</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-gray-100 rounded-lg text-sm">Back to list</button>
      </div>
    </div>
  )

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="w-full h-full flex flex-col min-h-0"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`fixed top-4 right-4 z-[60] flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg text-white text-sm font-medium
              ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
          >
            {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-3 flex-shrink-0">
        <button onClick={onClose} className="flex items-center gap-1 text-gray-400 hover:text-gray-700 text-sm transition-colors">
          <ChevronLeft className="w-4 h-4" /> Students
        </button>
        <span className="text-gray-300 text-sm">/</span>
        <span className="text-gray-700 text-sm font-semibold truncate max-w-xs">{student.full_name}</span>
      </div>

      <div className="flex flex-col flex-1 min-h-0 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        {/* ── Header Banner ── */}
        <div className="px-6 pt-5 pb-0 flex-shrink-0" style={{ background: 'linear-gradient(135deg,#0d2137 0%,#0d3558 100%)' }}>
          <div className="flex items-start gap-4 mb-4">
            {/* Avatar */}
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 text-2xl font-black text-white shadow-lg"
              style={{ background: student.gender === 'female' ? 'linear-gradient(135deg,#7c3aed,#9b59b6)' : 'linear-gradient(135deg,#1d4ed8,#2980b9)' }}>
              {student.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-white text-xl font-bold">{student.full_name}</h2>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${student.is_active ? 'bg-green-400/25 text-green-300 border border-green-400/30' : 'bg-red-400/25 text-red-300 border border-red-400/30'}`}>
                  {student.is_active ? '● Active' : '○ Left'}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
                <span className="text-blue-200 text-xs flex items-center gap-1"><Hash className="w-3 h-3" />{student.admission_no}</span>
                <span className="text-blue-200 text-xs flex items-center gap-1"><GraduationCap className="w-3 h-3" />{className(student.class_id)}{student.section ? ` · ${student.section}` : ''}</span>
                {student.roll_no && <span className="text-blue-200 text-xs flex items-center gap-1"><BookOpen className="w-3 h-3" />Roll #{student.roll_no}</span>}
                {student.academic_year && <span className="text-blue-300 text-xs">{student.academic_year}</span>}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                <span className="text-blue-300 text-xs flex items-center gap-1"><Calendar className="w-3 h-3" />Admitted {fmt(student.admission_date)}</span>
                {student.left_date && <span className="text-red-300 text-xs flex items-center gap-1"><Clock className="w-3 h-3" />Left {fmt(student.left_date)}</span>}
              </div>
            </div>
          </div>

          {/* Print buttons */}
          <div className="flex justify-end gap-2 mb-2 flex-wrap">
            <button onClick={() => setShowIdCard(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#bfdbfe' }}>
              <CreditCard className="w-3.5 h-3.5" /> Print ID Card
            </button>
            <button onClick={printStudentInfo}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#bfdbfe' }}>
              <Printer className="w-3.5 h-3.5" /> Print Info
            </button>
            <button onClick={() => printCertificate('bonafide')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#bfdbfe' }}>
              <FileText className="w-3.5 h-3.5" /> Bonafide
            </button>
            <button onClick={() => printCertificate('character')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#bfdbfe' }}>
              <Award className="w-3.5 h-3.5" /> Character
            </button>
          </div>

          {/* KPI strip */}
          <div className="grid grid-cols-5 gap-2 mb-4">
            {[
              { label: 'Attendance', value: `${attRate}%`, color: attColor },
              { label: 'Days Present', value: String(student.attendanceStats.present), color: '#60a5fa' },
              { label: 'Fee Receipts', value: String(feeCount), color: '#a78bfa' },
              { label: 'Total Paid', value: `Rs ${totalFees.toLocaleString()}`, color: '#34d399' },
              { label: 'Classmates', value: String(student.classmates ?? 0), color: '#fbbf24' },
            ].map(s => (
              <div key={s.label} className="bg-white/10 rounded-xl px-2 py-2 text-center">
                <p className="text-base font-black leading-tight" style={{ color: s.color }}>{s.value}</p>
                <p className="text-blue-200 text-[9px] uppercase tracking-wide mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Tab bar */}
          <div className="flex gap-1 -mb-px">
            {TABS.map(t => {
              const Icon = t.icon
              return (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2
                    ${tab === t.id ? 'bg-white text-blue-800 border-blue-600' : 'text-blue-200/70 border-transparent hover:text-white hover:bg-white/10'}`}>
                  <Icon className="w-3.5 h-3.5" />{t.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* ── Tab Content ── */}
        <div className="flex-1 overflow-y-auto">

          {/* ─── OVERVIEW ─── */}
          {tab === 'overview' && (
            <div className="p-6 space-y-5">

              {/* KPI cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Attendance Rate', value: `${attRate}%`, sub: `${student.attendanceStats.present} of ${student.attendanceStats.total} days`, color: attColor, bg: attRate >= 75 ? '#f0fdf4' : attRate >= 50 ? '#fffbeb' : '#fef2f2' },
                  { label: 'Total Fees Paid', value: `Rs ${totalFees.toLocaleString()}`, sub: `${feeCount} payment${feeCount !== 1 ? 's' : ''}`, color: '#7c3aed', bg: '#f5f3ff' },
                  { label: 'Monthly Fee', value: student.monthly_fee ? `Rs ${Number(student.monthly_fee).toLocaleString()}` : '—', sub: 'per month', color: '#0284c7', bg: '#f0f9ff' },
                  { label: 'Classmates', value: String(student.classmates ?? 0), sub: 'in same class', color: '#b45309', bg: '#fffbeb' },
                ].map(k => (
                  <div key={k.label} className="rounded-2xl p-4 border" style={{ background: k.bg }}>
                    <p className="text-2xl font-black leading-tight" style={{ color: k.color }}>{k.value}</p>
                    <p className="text-xs font-semibold text-gray-700 mt-0.5">{k.label}</p>
                    <p className="text-[10px] text-gray-400 mt-1">{k.sub}</p>
                  </div>
                ))}
              </div>

              {/* Attendance ring + status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="card p-5 flex items-center gap-6">
                  <div className="relative w-24 h-24 flex-shrink-0">
                    <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
                      <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3.5"/>
                      <circle cx="18" cy="18" r="15.9" fill="none"
                        stroke={attColor} strokeWidth="3.5"
                        strokeDasharray={`${attRate} 100`} strokeLinecap="round"/>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xl font-black text-gray-800">{attRate}%</span>
                    </div>
                  </div>
                  <div>
                    <p className="font-bold text-gray-800 text-sm">Overall Attendance</p>
                    <p className="text-xs text-gray-500 mt-1">{student.attendanceStats.present} present · {student.attendanceStats.total - student.attendanceStats.present} absent</p>
                    <div className="mt-2">
                      {attRate >= 75
                        ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700"><Award className="w-3 h-3" />Good Standing</span>
                        : attRate >= 50
                          ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">⚠ Needs Improvement</span>
                          : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">✗ At Risk (&lt;50%)</span>
                      }
                    </div>
                  </div>
                </div>

                {/* Class teacher info */}
                {student.teacher_name ? (
                  <div className="card p-5">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Class Teacher</p>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0"
                        style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)' }}>
                        {student.teacher_name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800 text-sm">{student.teacher_name}</p>
                        {student.teacher_subject && <p className="text-xs text-gray-500">{student.teacher_subject}</p>}
                        {student.teacher_phone && (
                          <p className="text-xs text-blue-600 flex items-center gap-1 mt-0.5"><Phone className="w-3 h-3" />{student.teacher_phone}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="card p-5 flex items-center justify-center text-gray-300">
                    <p className="text-sm">No class teacher assigned</p>
                  </div>
                )}
              </div>

              {/* Monthly attendance bars */}
              {student.monthlyAttendance && student.monthlyAttendance.length > 0 && (
                <div className="card p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-4">Monthly Attendance</p>
                  <div className="space-y-2.5">
                    {[...student.monthlyAttendance].reverse().map(m => {
                      const r = m.total > 0 ? Math.round((Number(m.present) / Number(m.total)) * 100) : 0
                      return (
                        <div key={m.month} className="flex items-center gap-3">
                          <span className="text-xs text-gray-500 w-20 flex-shrink-0">{monthLabel(m.month)}</span>
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width: `${r}%`, background: r >= 75 ? '#16a34a' : r >= 50 ? '#d97706' : '#dc2626' }} />
                          </div>
                          <span className="text-xs font-bold w-10 text-right" style={{ color: r >= 75 ? '#16a34a' : r >= 50 ? '#d97706' : '#dc2626' }}>{r}%</span>
                          <span className="text-[10px] text-gray-400 w-16 text-right">{m.present}/{m.total}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Fee by year */}
              {student.feeByYear && student.feeByYear.length > 0 && (
                <div className="card p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Fee Summary by Year</p>
                  <div className="grid grid-cols-3 gap-3">
                    {student.feeByYear.map(y => (
                      <div key={y.year} className="bg-purple-50 border border-purple-100 rounded-xl p-3 text-center">
                        <p className="text-lg font-black text-purple-700">Rs {Number(y.total).toLocaleString()}</p>
                        <p className="text-xs font-semibold text-purple-600 mt-0.5">{y.year}</p>
                        <p className="text-[10px] text-gray-400">{y.payments} receipt{Number(y.payments) !== 1 ? 's' : ''}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── PROFILE ─── */}
          {tab === 'profile' && (
            <div className="p-6 space-y-6">
              <section>
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Personal Information</h3>
                <div className="grid grid-cols-2 gap-3">
                  <InfoRow icon={<User className="w-4 h-4"/>} label="Full Name" value={student.full_name} />
                  <InfoRow icon={<User className="w-4 h-4"/>} label="Father's Name" value={student.father_name || '—'} />
                  <InfoRow icon={<User className="w-4 h-4"/>} label="Mother's Name" value={student.mother_name || '—'} />
                  <InfoRow icon={<Calendar className="w-4 h-4"/>} label="Date of Birth" value={`${fmt(student.date_of_birth)} (${age(student.date_of_birth)})`} />
                  <InfoRow icon={<User className="w-4 h-4"/>} label="Gender" value={student.gender ? student.gender.charAt(0).toUpperCase() + student.gender.slice(1) : '—'} />
                  <InfoRow icon={<Heart className="w-4 h-4"/>} label="Blood Group" value={student.blood_group || '—'} />
                </div>
              </section>
              <section>
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Contact Details</h3>
                <div className="grid grid-cols-2 gap-3">
                  <InfoRow icon={<Phone className="w-4 h-4"/>} label="Student Phone" value={student.phone || '—'} />
                  <InfoRow icon={<Phone className="w-4 h-4"/>} label="Guardian Phone" value={student.guardian_phone || '—'} />
                  <InfoRow icon={<Phone className="w-4 h-4"/>} label="Emergency Contact" value={student.emergency_contact || '—'} />
                  <InfoRow icon={<MapPin className="w-4 h-4"/>} label="Address" value={student.address || '—'} />
                </div>
              </section>
              <section>
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Academic Record</h3>
                <div className="grid grid-cols-2 gap-3">
                  <InfoRow icon={<GraduationCap className="w-4 h-4"/>} label="Class" value={`${className(student.class_id)}${student.section ? ` — ${student.section}` : ''}`} />
                  <InfoRow icon={<BookOpen className="w-4 h-4"/>} label="Roll No." value={student.roll_no || '—'} />
                  <InfoRow icon={<Calendar className="w-4 h-4"/>} label="Admission Date" value={fmt(student.admission_date)} />
                  <InfoRow icon={<Calendar className="w-4 h-4"/>} label="Academic Year" value={student.academic_year || '—'} />
                  <InfoRow icon={<DollarSign className="w-4 h-4"/>} label="Monthly Fee" value={student.monthly_fee ? `PKR ${Number(student.monthly_fee).toLocaleString()}` : '—'} />
                  {student.left_date && <InfoRow icon={<Clock className="w-4 h-4"/>} label="Left Date" value={fmt(student.left_date)} />}
                </div>
                {student.teacher_name && (
                  <div className="mt-3 p-3 bg-green-50 border border-green-100 rounded-xl flex items-center gap-3">
                    <Users className="w-4 h-4 text-green-600 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-green-700">Class Teacher: {student.teacher_name}</p>
                      {student.teacher_subject && <p className="text-[10px] text-green-600">{student.teacher_subject}</p>}
                    </div>
                  </div>
                )}
                {student.notes && (
                  <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-xl">
                    <p className="text-xs font-semibold text-yellow-700 mb-1">Notes</p>
                    <p className="text-sm text-yellow-800">{student.notes}</p>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ─── FEES ─── */}
          {tab === 'fees' && (
            <div className="p-6 space-y-5">
              {/* Summary KPIs */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Total Paid', value: `Rs ${totalFees.toLocaleString()}`, color: '#16a34a', bg: '#f0fdf4' },
                  { label: 'Receipts', value: String(feeCount), color: '#7c3aed', bg: '#f5f3ff' },
                  { label: 'Monthly Fee', value: student.monthly_fee ? `Rs ${Number(student.monthly_fee).toLocaleString()}` : '—', color: '#0284c7', bg: '#f0f9ff' },
                ].map(k => (
                  <div key={k.label} className="rounded-2xl p-4" style={{ background: k.bg }}>
                    <p className="text-xl font-black" style={{ color: k.color }}>{k.value}</p>
                    <p className="text-xs font-semibold text-gray-600 mt-1">{k.label}</p>
                  </div>
                ))}
              </div>
              {/* Year breakdown */}
              {student.feeByYear && student.feeByYear.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">By Academic Year</p>
                  <div className="grid grid-cols-3 gap-3">
                    {student.feeByYear.map(y => (
                      <div key={y.year} className="bg-purple-50 border border-purple-100 rounded-xl p-3 text-center">
                        <p className="text-lg font-black text-purple-700">Rs {Number(y.total).toLocaleString()}</p>
                        <p className="text-xs font-bold text-purple-600">{y.year}</p>
                        <p className="text-[10px] text-gray-400">{y.payments} receipt{Number(y.payments) !== 1 ? 's' : ''}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Receipt list */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Payment History</p>
                {student.fees && student.fees.length > 0 ? (
                  <div className="space-y-2">
                    {student.fees.map((fee, i) => (
                      <div key={i} className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100 hover:bg-green-50/40 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
                            <DollarSign className="w-4 h-4 text-green-600" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800">
                              {MONTHS[parseInt(String(fee.month)) - 1] ?? fee.month} {fee.year}
                            </p>
                            <p className="text-xs text-gray-500 font-mono">#{fee.receipt_no} · {fmt(String(fee.payment_date))}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-green-600">Rs {Number(fee.amount).toLocaleString()}</p>
                          <p className="text-[10px] text-gray-400 capitalize">{fee.payment_method}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400">
                    <DollarSign className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    <p className="font-medium">No fee payments recorded</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── ATTENDANCE ─── */}
          {tab === 'attendance' && (
            <div className="p-6 space-y-5">
              {/* KPIs */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Total Days', value: student.attendanceStats.total, color: '#2563eb', bg: '#eff6ff' },
                  { label: 'Days Present', value: student.attendanceStats.present, color: '#16a34a', bg: '#f0fdf4' },
                  { label: 'Days Absent', value: student.attendanceStats.total - student.attendanceStats.present, color: '#dc2626', bg: '#fef2f2' },
                ].map(k => (
                  <div key={k.label} className="rounded-2xl p-4" style={{ background: k.bg }}>
                    <p className="text-2xl font-black" style={{ color: k.color }}>{k.value}</p>
                    <p className="text-xs font-semibold text-gray-600 mt-1">{k.label}</p>
                  </div>
                ))}
              </div>
              {/* Big ring */}
              <div className="card p-6 flex flex-col items-center">
                <div className="relative w-32 h-32 mb-4">
                  <svg viewBox="0 0 36 36" className="w-32 h-32 -rotate-90">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3"/>
                    <circle cx="18" cy="18" r="15.9" fill="none"
                      stroke={attColor} strokeWidth="3"
                      strokeDasharray={`${attRate} 100`} strokeLinecap="round"/>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-3xl font-black text-gray-800">{attRate}%</span>
                  </div>
                </div>
                <p className="text-sm font-bold text-gray-700">Overall Attendance Rate</p>
                <div className="mt-2">
                  {attRate >= 75
                    ? <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700"><Award className="w-3.5 h-3.5" />Good Standing</span>
                    : attRate >= 50
                      ? <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">⚠ Needs Improvement</span>
                      : <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">✗ At Risk — below 50%</span>
                  }
                </div>
              </div>
              {/* Monthly bars */}
              {student.monthlyAttendance && student.monthlyAttendance.length > 0 && (
                <div className="card p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-4">Monthly Breakdown</p>
                  <div className="space-y-3">
                    {[...student.monthlyAttendance].reverse().map(m => {
                      const r = m.total > 0 ? Math.round((Number(m.present) / Number(m.total)) * 100) : 0
                      const col = r >= 75 ? '#16a34a' : r >= 50 ? '#d97706' : '#dc2626'
                      return (
                        <div key={m.month}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-gray-600 font-medium">{monthLabel(m.month)}</span>
                            <span className="font-bold" style={{ color: col }}>{r}% · {m.present}/{m.total} days</span>
                          </div>
                          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width: `${r}%`, background: col }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
              {student.attendanceStats.total === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <Activity className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="font-medium text-sm">No attendance records yet</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-gray-100 flex-shrink-0 bg-gray-50">
          <button onClick={onClose} className="flex items-center gap-2 text-gray-500 hover:text-gray-800 text-sm font-medium transition-colors hover:bg-gray-200 px-3 py-1.5 rounded-lg">
            <ChevronLeft className="w-4 h-4" /> Back to Students
          </button>
          <div className="flex gap-2">
            <button onClick={toggleStatus} disabled={statusLoading}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors
                ${student.is_active ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200' : 'bg-green-50 text-green-600 hover:bg-green-100 border border-green-200'}`}>
              {student.is_active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
              {student.is_active ? 'Mark as Left' : 'Re-enroll'}
            </button>
            <button onClick={onEdit}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition-colors">
              <Edit2 className="w-4 h-4" /> Edit Profile
            </button>
          </div>
        </div>
      </div>
      {showIdCard && (
        <StudentIdCard studentId={studentId} onClose={() => setShowIdCard(false)} />
      )}
    </motion.div>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }): React.JSX.Element {
  return (
    <div className="flex items-start gap-2.5 p-3 bg-gray-50 rounded-xl">
      <div className="text-gray-400 mt-0.5 flex-shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
        <p className="text-sm text-gray-800 font-medium mt-0.5 break-words">{value}</p>
      </div>
    </div>
  )
}
