import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  ChevronLeft, Save, User, Briefcase, Phone, MapPin,
  Hash, Heart, AlertCircle, CheckCircle, RefreshCw, DollarSign
} from 'lucide-react'
import type { StaffMember } from '../../env.d'

interface StaffFormPageProps {
  member?: StaffMember | null
  onSaved: () => void
  onCancel: () => void
}

interface FormData {
  employee_id: string; full_name: string; role: string; designation: string
  subject: string; phone: string; email: string; cnic: string
  joining_date: string; salary: string; address: string; blood_group: string; notes: string
}

const EMPTY_FORM: FormData = {
  employee_id: '', full_name: '', role: 'teacher', designation: '', subject: '',
  phone: '', email: '', cnic: '', joining_date: '', salary: '',
  address: '', blood_group: '', notes: ''
}

const ROLES = ['teacher', 'admin', 'principal', 'accountant', 'librarian', 'guard', 'peon', 'other']
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

const ROLE_COLORS: Record<string, { bg: string; color: string }> = {
  teacher:     { bg: '#eff6ff', color: '#1d4ed8' },
  principal:   { bg: '#f5f3ff', color: '#7c3aed' },
  admin:       { bg: '#fff7ed', color: '#c2410c' },
  accountant:  { bg: '#f0fdf4', color: '#15803d' },
  librarian:   { bg: '#f0fdfa', color: '#0f766e' },
  guard:       { bg: '#f9fafb', color: '#4b5563' },
  peon:        { bg: '#fefce8', color: '#a16207' },
  other:       { bg: '#f9fafb', color: '#6b7280' },
}

function genEmpId(): string { return `EMP-${String(Date.now()).slice(-5)}` }

function Field({ label, value, onChange, type = 'text', disabled = false, placeholder = '', required = false }: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; disabled?: boolean; placeholder?: string; required?: boolean
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <input
        type={type} value={value} onChange={e => onChange(e.target.value)}
        disabled={disabled} placeholder={placeholder}
        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50 disabled:text-gray-400 transition-all bg-white"
      />
    </div>
  )
}

function Select({ label, value, onChange, children, required = false }: {
  label: string; value: string; onChange: (v: string) => void
  children: React.ReactNode; required?: boolean
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <select
        value={value} onChange={e => onChange(e.target.value)}
        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-white transition-all appearance-none cursor-pointer"
      >
        {children}
      </select>
    </div>
  )
}

function SectionHeader({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-100">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: 'linear-gradient(135deg,#eff6ff,#dbeafe)' }}>
        <span className="text-blue-600">{icon}</span>
      </div>
      <div>
        <p className="font-bold text-gray-800 text-sm">{title}</p>
        {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
      </div>
    </div>
  )
}

export default function StaffFormPage({ member, onSaved, onCancel }: StaffFormPageProps): React.JSX.Element {
  const isEdit = Boolean(member)
  const [form, setForm] = useState<FormData>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)

  useEffect(() => {
    if (member) {
      setForm({
        employee_id: member.employee_id,
        full_name: member.full_name,
        role: member.role ?? 'teacher',
        designation: member.designation ?? '',
        subject: member.subject ?? '',
        phone: member.phone ?? '',
        email: member.email ?? '',
        cnic: member.cnic ?? '',
        joining_date: member.joining_date ?? '',
        salary: String(member.salary ?? ''),
        address: member.address ?? '',
        blood_group: member.blood_group ?? '',
        notes: member.notes ?? ''
      })
    } else {
      setForm({ ...EMPTY_FORM, employee_id: genEmpId() })
    }
  }, [member])

  const f = (k: keyof FormData, v: string) => {
    setForm(p => ({ ...p, [k]: v }))
    if (errors[k]) setErrors(p => ({ ...p, [k]: undefined }))
  }

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3000)
  }

  const validate = (): boolean => {
    const e: Partial<Record<keyof FormData, string>> = {}
    if (!form.full_name.trim()) e.full_name = 'Required'
    if (!form.employee_id.trim()) e.employee_id = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) { showToast('error', 'Please fill required fields.'); return }
    setSaving(true)
    const payload = { ...form, salary: form.salary ? Number(form.salary) : 0 }
    const res = isEdit && member
      ? await window.api.staff.edit(member.id, payload)
      : await window.api.staff.add(payload)
    setSaving(false)
    if (res.success) {
      showToast('success', isEdit ? 'Staff member updated.' : 'Staff member added.')
      setTimeout(() => onSaved(), 800)
    } else {
      showToast('error', res.error ?? 'Failed to save.')
    }
  }

  const roleStyle = ROLE_COLORS[form.role] ?? ROLE_COLORS.other

  return (
    <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="w-full min-h-full">

      {/* Toast */}
      {toast && (
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium
            ${toast.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {toast.msg}
        </motion.div>
      )}

      {/* Breadcrumb + actions */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={onCancel}
            className="flex items-center gap-1.5 text-gray-400 hover:text-gray-700 text-sm font-medium transition-colors">
            <ChevronLeft className="w-4 h-4" /> Staff
          </button>
          <span className="text-gray-200">/</span>
          <span className="text-gray-700 font-semibold text-sm">
            {isEdit ? `Edit — ${member?.full_name}` : 'Add Staff Member'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors border border-gray-200">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg,#145A32,#1ABC9C)' }}>
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Staff Member'}
          </button>
        </div>
      </div>

      {/* Banner */}
      <div className="rounded-2xl p-6 mb-6 flex items-center gap-5"
        style={{ background: 'linear-gradient(135deg,#0b2718 0%,#145A32 100%)' }}>
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 text-2xl font-black text-white"
          style={{ background: 'rgba(255,255,255,0.12)' }}>
          {form.full_name ? form.full_name.charAt(0).toUpperCase() : <User className="w-7 h-7" />}
        </div>
        <div className="flex-1">
          <h1 className="text-white text-xl font-extrabold">
            {isEdit ? 'Edit Staff Profile' : 'Add Staff Member'}
          </h1>
          <p className="text-green-300 text-sm mt-0.5">
            {isEdit ? `Updating record for ${member?.full_name}` : 'Enter staff details to add to HR records'}
          </p>
          <div className="flex items-center gap-2 mt-2">
            {form.employee_id && (
              <span className="inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#86efac' }}>
                <Hash className="w-3 h-3" />{form.employee_id}
              </span>
            )}
            {form.role && (
              <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full capitalize"
                style={{ background: roleStyle.bg, color: roleStyle.color }}>
                {form.role}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Form grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Main columns */}
        <div className="xl:col-span-2 space-y-5">

          {/* Personal */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <SectionHeader icon={<User className="w-4 h-4" />} title="Personal Information" />
            <div className="grid grid-cols-2 gap-4">
              <div className={errors.employee_id ? 'ring-2 ring-red-200 rounded-xl' : ''}>
                <Field label="Employee ID" value={form.employee_id} onChange={v => f('employee_id', v)}
                  disabled={isEdit} required placeholder="e.g. EMP-00123" />
                {errors.employee_id && <p className="text-red-400 text-xs mt-1">{errors.employee_id}</p>}
              </div>
              <div className={errors.full_name ? 'ring-2 ring-red-200 rounded-xl' : ''}>
                <Field label="Full Name" value={form.full_name} onChange={v => f('full_name', v)} required />
                {errors.full_name && <p className="text-red-400 text-xs mt-1">{errors.full_name}</p>}
              </div>
              <Field label="CNIC" value={form.cnic} onChange={v => f('cnic', v)} placeholder="xxxxx-xxxxxxx-x" />
              <Select label="Blood Group" value={form.blood_group} onChange={v => f('blood_group', v)}>
                <option value="">— Select —</option>
                {BLOOD_GROUPS.map(b => <option key={b} value={b}>{b}</option>)}
              </Select>
            </div>
          </div>

          {/* Employment */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <SectionHeader icon={<Briefcase className="w-4 h-4" />} title="Employment Details" subtitle="Role, subject and joining information" />
            <div className="grid grid-cols-2 gap-4">
              <Select label="Role" value={form.role} onChange={v => f('role', v)} required>
                {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
              </Select>
              <Field label="Designation" value={form.designation} onChange={v => f('designation', v)} placeholder="e.g. Head of Mathematics" />
              <Field label="Subject / Department" value={form.subject} onChange={v => f('subject', v)} placeholder="e.g. Mathematics, Science" />
              <Field label="Joining Date" value={form.joining_date} onChange={v => f('joining_date', v)} type="date" />
              <Field label="Monthly Salary (PKR)" value={form.salary} onChange={v => f('salary', v)} type="number" placeholder="e.g. 25000" />
            </div>
          </div>

          {/* Contact */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <SectionHeader icon={<Phone className="w-4 h-4" />} title="Contact Information" />
            <div className="grid grid-cols-2 gap-4">
              <Field label="Phone" value={form.phone} onChange={v => f('phone', v)} placeholder="03xx-xxxxxxx" />
              <Field label="Email" value={form.email} onChange={v => f('email', v)} type="email" placeholder="name@school.edu.pk" />
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
                  <MapPin className="w-3 h-3 inline mr-1" />Address
                </label>
                <textarea value={form.address} onChange={e => f('address', e.target.value)} rows={3}
                  placeholder="Residential address…"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none transition-all" />
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">

          {/* Summary preview */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Summary Preview</p>
            <div className="space-y-3">
              {[
                { label: 'Name', value: form.full_name || '—' },
                { label: 'Employee ID', value: form.employee_id || '—' },
                { label: 'Role', value: form.role ? form.role.charAt(0).toUpperCase() + form.role.slice(1) : '—' },
                { label: 'Subject', value: form.subject || '—' },
                { label: 'Phone', value: form.phone || '—' },
                { label: 'Salary', value: form.salary ? `PKR ${Number(form.salary).toLocaleString()}` : '—' },
              ].map(row => (
                <div key={row.label} className="flex justify-between items-start gap-2">
                  <span className="text-xs text-gray-400 flex-shrink-0">{row.label}</span>
                  <span className="text-xs font-semibold text-gray-700 text-right truncate max-w-[140px]">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Role badge */}
          {form.role && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Role Badge</p>
              <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: roleStyle.bg }}>
                <DollarSign className="w-5 h-5" style={{ color: roleStyle.color }} />
                <div>
                  <p className="font-bold capitalize" style={{ color: roleStyle.color }}>{form.role}</p>
                  {form.designation && <p className="text-xs mt-0.5" style={{ color: roleStyle.color + 'aa' }}>{form.designation}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <SectionHeader icon={<Heart className="w-4 h-4" />} title="Notes" />
            <textarea value={form.notes} onChange={e => f('notes', e.target.value)} rows={4}
              placeholder="Performance notes, qualifications, or any remarks…"
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none transition-all" />
          </div>

          {/* Save */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <button onClick={handleSave} disabled={saving}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg,#145A32,#1ABC9C)' }}>
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Staff Member'}
            </button>
            <button onClick={onCancel}
              className="w-full mt-2 py-2.5 rounded-xl text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
          </div>

        </div>
      </div>
    </motion.div>
  )
}
