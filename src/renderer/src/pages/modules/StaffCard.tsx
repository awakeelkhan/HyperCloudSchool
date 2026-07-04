import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  User, Phone, Mail, MapPin, Calendar, BookOpen, DollarSign,
  Edit2, AlertCircle, ChevronLeft, Hash, Heart,
  Briefcase, CreditCard, GraduationCap, Users,
  TrendingUp, Activity, Award, ClipboardList
} from 'lucide-react'
import type { StaffDetail } from '../../env.d'
import StaffIdCard from './StaffIdCard'

interface StaffCardProps {
  staffId: number
  onClose: () => void
  onEdit: () => void
}

type Tab = 'overview' | 'profile' | 'classes' | 'hr'

function fmt(date?: string): string {
  if (!date) return '—'
  const d = new Date(date)
  return isNaN(d.getTime()) ? date : d.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })
}

function yearsMonths(date?: string): string {
  if (!date) return '—'
  const diff = Date.now() - new Date(date).getTime()
  const totalMonths = Math.floor(diff / (1000 * 60 * 60 * 24 * 30.44))
  if (totalMonths < 0) return '—'
  const y = Math.floor(totalMonths / 12)
  const m = totalMonths % 12
  if (y === 0) return `${m} mo`
  return m === 0 ? `${y} yr${y !== 1 ? 's' : ''}` : `${y} yr${y !== 1 ? 's' : ''} ${m} mo`
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-')
  return `${MONTHS[parseInt(m) - 1] ?? m} ${y}`
}

const ROLE_BADGE: Record<string, string> = {
  teacher: 'bg-blue-100 text-blue-700',
  principal: 'bg-purple-100 text-purple-700',
  admin: 'bg-green-100 text-green-700',
  accountant: 'bg-yellow-100 text-yellow-700',
  librarian: 'bg-orange-100 text-orange-700',
}

export default function StaffCard({ staffId, onClose, onEdit }: StaffCardProps): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('overview')
  const [staff, setStaff] = useState<StaffDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [showIdCard, setShowIdCard] = useState(false)

  useEffect(() => {
    setLoading(true)
    window.api.staff.getById(staffId).then(r => {
      if (r.success) setStaff(r.data)
      setLoading(false)
    })
  }, [staffId])

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-500 text-sm">Loading staff profile…</p>
      </div>
    </div>
  )

  if (!staff) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <p className="text-gray-600">Staff member not found.</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-gray-100 rounded-lg text-sm">Back to list</button>
      </div>
    </div>
  )

  const totalClasses = staff.classes?.length ?? 0
  const totalStudents = staff.totalStudents ?? staff.classes?.reduce((s, c) => s + Number(c.student_count ?? 0), 0) ?? 0
  const sessionCount = staff.sessionCount ?? 0
  const roleClass = ROLE_BADGE[staff.role] ?? 'bg-gray-100 text-gray-700'

  const TABS = [
    { id: 'overview' as Tab, label: 'Overview', icon: TrendingUp },
    { id: 'profile' as Tab, label: 'Profile', icon: User },
    { id: 'classes' as Tab, label: 'Classes', icon: GraduationCap },
    { id: 'hr' as Tab, label: 'HR', icon: Briefcase },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="w-full h-full flex flex-col min-h-0"
    >
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-3 flex-shrink-0">
        <button onClick={onClose} className="flex items-center gap-1 text-gray-400 hover:text-gray-700 text-sm transition-colors">
          <ChevronLeft className="w-4 h-4" /> Staff
        </button>
        <span className="text-gray-300 text-sm">/</span>
        <span className="text-gray-700 text-sm font-semibold truncate max-w-xs">{staff.full_name}</span>
      </div>

      <div className="flex flex-col flex-1 min-h-0 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

        {/* ── Header Banner ── */}
        <div className="px-6 pt-5 pb-0 flex-shrink-0" style={{ background: 'linear-gradient(135deg,#0d2110 0%,#1a3a2a 100%)' }}>
          <div className="flex items-start gap-4 mb-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 text-2xl font-black text-white shadow-lg"
              style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)' }}>
              {staff.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-white text-xl font-bold">{staff.full_name}</h2>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${staff.is_active ? 'bg-green-400/25 text-green-300 border border-green-400/30' : 'bg-red-400/25 text-red-300 border border-red-400/30'}`}>
                  {staff.is_active ? '● Active' : '○ Inactive'}
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold capitalize ${roleClass}`}>{staff.role}</span>
                <button onClick={() => setShowIdCard(true)}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold transition-colors"
                  style={{ background: 'rgba(255,255,255,0.12)', color: '#bfdbfe' }}>
                  <CreditCard className="w-3 h-3" /> Print ID Card
                </button>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
                <span className="text-green-200 text-xs flex items-center gap-1"><Hash className="w-3 h-3" />{staff.employee_id}</span>
                {staff.designation && <span className="text-green-200 text-xs flex items-center gap-1"><Briefcase className="w-3 h-3" />{staff.designation}</span>}
                {staff.subject && <span className="text-green-200 text-xs flex items-center gap-1"><BookOpen className="w-3 h-3" />{staff.subject}</span>}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                <span className="text-green-300 text-xs flex items-center gap-1"><Calendar className="w-3 h-3" />Joined {fmt(staff.joining_date)} · {yearsMonths(staff.joining_date)} service</span>
                {staff.salary ? <span className="text-yellow-300 text-xs flex items-center gap-1"><DollarSign className="w-3 h-3" />Rs {Number(staff.salary).toLocaleString()}/mo</span> : null}
              </div>
            </div>
          </div>

          {/* KPI strip */}
          <div className="grid grid-cols-4 gap-2 mb-4">
            {[
              { label: 'Classes', value: String(totalClasses), color: '#4ade80' },
              { label: 'Students', value: String(totalStudents), color: '#60a5fa' },
              { label: 'Att. Sessions', value: String(sessionCount), color: '#fbbf24' },
              { label: 'Monthly Salary', value: staff.salary ? `Rs ${Number(staff.salary).toLocaleString()}` : '—', color: '#a78bfa' },
            ].map(s => (
              <div key={s.label} className="bg-white/10 rounded-xl px-2 py-2 text-center">
                <p className="text-base font-black leading-tight" style={{ color: s.color }}>{s.value}</p>
                <p className="text-green-200 text-[9px] uppercase tracking-wide mt-0.5">{s.label}</p>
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
                    ${tab === t.id ? 'bg-white text-green-800 border-green-600' : 'text-green-200/70 border-transparent hover:text-white hover:bg-white/10'}`}>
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
                  { label: 'Assigned Classes', value: String(totalClasses), sub: 'active classes', color: '#16a34a', bg: '#f0fdf4' },
                  { label: 'Total Students', value: String(totalStudents), sub: 'under supervision', color: '#2563eb', bg: '#eff6ff' },
                  { label: 'Att. Sessions', value: String(sessionCount), sub: 'days recorded', color: '#d97706', bg: '#fffbeb' },
                  { label: 'Monthly Salary', value: staff.salary ? `Rs ${Number(staff.salary).toLocaleString()}` : '—', sub: 'per month', color: '#7c3aed', bg: '#f5f3ff' },
                ].map(k => (
                  <div key={k.label} className="rounded-2xl p-4 border" style={{ background: k.bg }}>
                    <p className="text-2xl font-black leading-tight" style={{ color: k.color }}>{k.value}</p>
                    <p className="text-xs font-semibold text-gray-700 mt-0.5">{k.label}</p>
                    <p className="text-[10px] text-gray-400 mt-1">{k.sub}</p>
                  </div>
                ))}
              </div>

              {/* Identity card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="card p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Contact & Identity</p>
                  <div className="space-y-2">
                    {staff.phone && <div className="flex items-center gap-2.5 text-sm text-gray-700"><Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />{staff.phone}</div>}
                    {staff.email && <div className="flex items-center gap-2.5 text-sm text-gray-700"><Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />{staff.email}</div>}
                    {staff.cnic && <div className="flex items-center gap-2.5 text-sm text-gray-700"><CreditCard className="w-4 h-4 text-gray-400 flex-shrink-0" />{staff.cnic}</div>}
                    {staff.address && <div className="flex items-start gap-2.5 text-sm text-gray-700"><MapPin className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />{staff.address}</div>}
                    {!staff.phone && !staff.email && !staff.cnic && <p className="text-sm text-gray-400">No contact details entered</p>}
                  </div>
                </div>

                <div className="card p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Employment Summary</p>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Employee ID</span>
                      <span className="font-mono font-bold text-gray-800">{staff.employee_id}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Role</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold capitalize ${roleClass}`}>{staff.role}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Service Length</span>
                      <span className="font-semibold text-gray-800">{yearsMonths(staff.joining_date)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Joined</span>
                      <span className="font-semibold text-gray-800">{fmt(staff.joining_date)}</span>
                    </div>
                    {staff.blood_group && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Blood Group</span>
                        <span className="font-bold text-red-600">{staff.blood_group}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Attendance summary */}
              {staff.attendanceSummary && staff.attendanceSummary.length > 0 && (
                <div className="card p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-4">Class Attendance (Recent Months)</p>
                  <div className="space-y-3">
                    {[...staff.attendanceSummary].reverse().map(m => {
                      const rate = m.total > 0 ? Math.round((Number(m.present) / Number(m.total)) * 100) : 0
                      const col = rate >= 75 ? '#16a34a' : rate >= 50 ? '#d97706' : '#dc2626'
                      return (
                        <div key={m.month}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-gray-600 font-medium">{monthLabel(m.month)}</span>
                            <span className="font-bold" style={{ color: col }}>{rate}% · {m.present}/{m.total} present</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${rate}%`, background: col }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Assigned classes mini list */}
              {staff.classes && staff.classes.length > 0 && (
                <div className="card p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-3">Assigned Classes</p>
                  <div className="grid grid-cols-2 gap-2">
                    {staff.classes.map((cls, i) => (
                      <div key={i} className="flex items-center justify-between bg-green-50 border border-green-100 rounded-xl px-3 py-2">
                        <div>
                          <p className="text-sm font-bold text-green-800">{cls.name}{cls.section ? ` — ${cls.section}` : ''}</p>
                          <p className="text-[10px] text-green-600">{cls.academic_year ?? '—'}</p>
                        </div>
                        <div className="flex items-center gap-1 bg-white rounded-lg px-2 py-1">
                          <Users className="w-3 h-3 text-blue-500" />
                          <span className="text-xs font-bold text-blue-700">{cls.student_count ?? 0}</span>
                        </div>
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
                  <InfoRow icon={<User className="w-4 h-4"/>} label="Full Name" value={staff.full_name} />
                  <InfoRow icon={<CreditCard className="w-4 h-4"/>} label="CNIC" value={staff.cnic || '—'} />
                  <InfoRow icon={<Heart className="w-4 h-4"/>} label="Blood Group" value={staff.blood_group || '—'} />
                  <InfoRow icon={<MapPin className="w-4 h-4"/>} label="Address" value={staff.address || '—'} />
                </div>
              </section>
              <section>
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Contact Details</h3>
                <div className="grid grid-cols-2 gap-3">
                  <InfoRow icon={<Phone className="w-4 h-4"/>} label="Phone" value={staff.phone || '—'} />
                  <InfoRow icon={<Mail className="w-4 h-4"/>} label="Email" value={staff.email || '—'} />
                </div>
              </section>
              <section>
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Employment Details</h3>
                <div className="grid grid-cols-2 gap-3">
                  <InfoRow icon={<Hash className="w-4 h-4"/>} label="Employee ID" value={staff.employee_id} />
                  <InfoRow icon={<Briefcase className="w-4 h-4"/>} label="Role" value={staff.role} />
                  <InfoRow icon={<Briefcase className="w-4 h-4"/>} label="Designation" value={staff.designation || '—'} />
                  <InfoRow icon={<BookOpen className="w-4 h-4"/>} label="Subject" value={staff.subject || '—'} />
                  <InfoRow icon={<Calendar className="w-4 h-4"/>} label="Joining Date" value={fmt(staff.joining_date)} />
                  <InfoRow icon={<Award className="w-4 h-4"/>} label="Service Length" value={yearsMonths(staff.joining_date)} />
                </div>
                {staff.notes && (
                  <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-xl">
                    <p className="text-xs font-semibold text-yellow-700 mb-1">Notes</p>
                    <p className="text-sm text-yellow-800">{staff.notes}</p>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ─── CLASSES ─── */}
          {tab === 'classes' && (
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Assigned Classes</p>
                <span className="text-sm text-gray-500 font-medium">{totalClasses} class{totalClasses !== 1 ? 'es' : ''} · {totalStudents} students</span>
              </div>
              {/* Totals */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-green-50 border border-green-100 rounded-2xl p-4 text-center">
                  <p className="text-3xl font-black text-green-700">{totalClasses}</p>
                  <p className="text-xs font-semibold text-green-600 mt-1">Active Classes</p>
                </div>
                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-center">
                  <p className="text-3xl font-black text-blue-700">{totalStudents}</p>
                  <p className="text-xs font-semibold text-blue-600 mt-1">Total Students</p>
                </div>
              </div>
              {staff.classes && staff.classes.length > 0 ? (
                <div className="space-y-3">
                  {staff.classes.map((cls, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100 hover:bg-green-50/40 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
                          <GraduationCap className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-800">{cls.name}{cls.section ? ` — ${cls.section}` : ''}</p>
                          <p className="text-xs text-gray-500">Academic Year: {cls.academic_year ?? '—'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-xl">
                        <Users className="w-3.5 h-3.5 text-blue-500" />
                        <span className="text-sm font-black text-blue-700">{cls.student_count ?? 0}</span>
                        <span className="text-xs text-blue-500">students</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-400">
                  <GraduationCap className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="font-medium text-sm">No classes assigned yet</p>
                  <p className="text-xs mt-1 text-gray-300">Assign this teacher as Class Teacher in the Classes module</p>
                </div>
              )}
              {/* Attendance summary */}
              {staff.attendanceSummary && staff.attendanceSummary.length > 0 && (
                <div className="card p-5 mt-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-4">Attendance by Month</p>
                  <div className="space-y-3">
                    {[...staff.attendanceSummary].reverse().map(m => {
                      const rate = m.total > 0 ? Math.round((Number(m.present) / Number(m.total)) * 100) : 0
                      const col = rate >= 75 ? '#16a34a' : rate >= 50 ? '#d97706' : '#dc2626'
                      return (
                        <div key={m.month}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-gray-600 font-medium">{monthLabel(m.month)}</span>
                            <span className="font-bold" style={{ color: col }}>{rate}% avg · {m.present}/{m.total}</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${rate}%`, background: col }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── HR ─── */}
          {tab === 'hr' && (
            <div className="p-6 space-y-5">
              {/* Salary card */}
              <div className="rounded-2xl p-5 border border-purple-100 bg-gradient-to-br from-purple-50 to-white">
                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-400 mb-3">Salary & Compensation</p>
                <div className="flex items-end gap-2 mb-1">
                  <p className="text-3xl font-black text-purple-700">{staff.salary ? `Rs ${Number(staff.salary).toLocaleString()}` : 'Not Set'}</p>
                  {staff.salary ? <p className="text-sm text-purple-500 mb-1">/ month</p> : null}
                </div>
                <p className="text-xs text-gray-500">Annual: {staff.salary ? `Rs ${(Number(staff.salary) * 12).toLocaleString()}` : '—'}</p>
              </div>

              {/* Service timeline */}
              <div className="card p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-4">Service Record</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Date of Joining</p>
                      <p className="text-sm font-bold text-gray-800">{fmt(staff.joining_date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <Award className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Length of Service</p>
                      <p className="text-sm font-bold text-gray-800">{yearsMonths(staff.joining_date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                      <Briefcase className="w-4 h-4 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Designation</p>
                      <p className="text-sm font-bold text-gray-800">{staff.designation || '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center flex-shrink-0">
                      <ClipboardList className="w-4 h-4 text-yellow-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Status</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${staff.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {staff.is_active ? 'Currently Active' : 'Inactive / Left'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Activity stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-center">
                  <Activity className="w-6 h-6 text-amber-600 mx-auto mb-1" />
                  <p className="text-2xl font-black text-amber-700">{sessionCount}</p>
                  <p className="text-xs font-semibold text-amber-600 mt-0.5">Attendance Sessions</p>
                  <p className="text-[10px] text-gray-400">days recorded</p>
                </div>
                <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 text-center">
                  <Users className="w-6 h-6 text-indigo-600 mx-auto mb-1" />
                  <p className="text-2xl font-black text-indigo-700">{totalStudents}</p>
                  <p className="text-xs font-semibold text-indigo-600 mt-0.5">Students Supervised</p>
                  <p className="text-[10px] text-gray-400">across {totalClasses} class{totalClasses !== 1 ? 'es' : ''}</p>
                </div>
              </div>

              {staff.notes && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
                  <p className="text-xs font-bold text-yellow-700 mb-1">HR Notes</p>
                  <p className="text-sm text-yellow-800">{staff.notes}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-gray-100 flex-shrink-0 bg-gray-50">
          <button onClick={onClose} className="flex items-center gap-2 text-gray-500 hover:text-gray-800 text-sm font-medium transition-colors hover:bg-gray-200 px-3 py-1.5 rounded-lg">
            <ChevronLeft className="w-4 h-4" /> Back to Staff
          </button>
          <button onClick={onEdit}
            className="flex items-center gap-2 px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-xl text-sm font-medium transition-colors">
            <Edit2 className="w-4 h-4" /> Edit Profile
          </button>
        </div>
      </div>
      {showIdCard && <StaffIdCard staffId={staffId} onClose={() => setShowIdCard(false)} />}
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
