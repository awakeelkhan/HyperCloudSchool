import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  ChevronLeft, Save, User, GraduationCap, Phone, MapPin,
  Hash, Heart, AlertCircle, CheckCircle, RefreshCw
} from 'lucide-react'
import type { Student, ClassItem } from '../../env.d'

interface StudentFormPageProps {
  student?: Student | null
  classes: ClassItem[]
  onSaved: () => void
  onCancel: () => void
}

interface FormData {
  admission_no: string; full_name: string; father_name: string; mother_name: string
  class_id: string; section: string; roll_no: string; date_of_birth: string
  gender: string; phone: string; guardian_phone: string; address: string
  admission_date: string; monthly_fee: string; blood_group: string
  emergency_contact: string; notes: string
}

const EMPTY_FORM: FormData = {
  admission_no: '', full_name: '', father_name: '', mother_name: '',
  class_id: '', section: 'A', roll_no: '', date_of_birth: '',
  gender: 'male', phone: '', guardian_phone: '', address: '',
  admission_date: new Date().toISOString().split('T')[0], monthly_fee: '',
  blood_group: '', emergency_contact: '', notes: ''
}

const GENDERS = ['male', 'female']
const SECTIONS = ['A', 'B', 'C', 'D', 'E']
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

function genAdmissionNo(): string {
  return `AR-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`
}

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

export default function StudentFormPage({ student, classes, onSaved, onCancel }: StudentFormPageProps): React.JSX.Element {
  const isEdit = Boolean(student)
  const [form, setForm] = useState<FormData>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)

  useEffect(() => {
    if (student) {
      setForm({
        admission_no: student.admission_no,
        full_name: student.full_name,
        father_name: student.father_name ?? '',
        mother_name: student.mother_name ?? '',
        class_id: String(student.class_id ?? ''),
        section: student.section ?? 'A',
        roll_no: student.roll_no ?? '',
        date_of_birth: student.date_of_birth ?? '',
        gender: student.gender ?? 'male',
        phone: student.phone ?? '',
        guardian_phone: student.guardian_phone ?? '',
        address: student.address ?? '',
        admission_date: student.admission_date ?? new Date().toISOString().split('T')[0],
        monthly_fee: String(student.monthly_fee ?? ''),
        blood_group: student.blood_group ?? '',
        emergency_contact: student.emergency_contact ?? '',
        notes: student.notes ?? ''
      })
    } else {
      setForm({ ...EMPTY_FORM, admission_no: genAdmissionNo() })
    }
  }, [student])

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
    if (!form.admission_no.trim()) e.admission_no = 'Required'
    if (!form.gender) e.gender = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) { showToast('error', 'Please fill required fields.'); return }
    setSaving(true)
    const payload = { ...form, class_id: form.class_id ? Number(form.class_id) : null }
    const res = isEdit && student
      ? await window.api.students.edit(student.id, payload)
      : await window.api.students.add(payload)
    setSaving(false)
    if (res.success) {
      showToast('success', isEdit ? 'Student updated successfully.' : 'Student admitted successfully.')
      setTimeout(() => onSaved(), 800)
    } else {
      showToast('error', res.error ?? 'Failed to save.')
    }
  }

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

      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={onCancel}
            className="flex items-center gap-1.5 text-gray-400 hover:text-gray-700 text-sm font-medium transition-colors">
            <ChevronLeft className="w-4 h-4" /> Students
          </button>
          <span className="text-gray-200">/</span>
          <span className="text-gray-700 font-semibold text-sm">{isEdit ? `Edit — ${student?.full_name}` : 'Admit New Student'}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors border border-gray-200">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Admit Student'}
          </button>
        </div>
      </div>

      {/* Page title banner */}
      <div className="rounded-2xl p-6 mb-6 flex items-center gap-5"
        style={{ background: 'linear-gradient(135deg,#0d2137 0%,#0d3558 100%)' }}>
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 text-2xl font-black text-white"
          style={{ background: form.gender === 'female' ? 'linear-gradient(135deg,#7c3aed,#9b59b6)' : 'linear-gradient(135deg,#1d4ed8,#2980b9)' }}>
          {form.full_name ? form.full_name.charAt(0).toUpperCase() : <User className="w-7 h-7" />}
        </div>
        <div>
          <h1 className="text-white text-xl font-extrabold">
            {isEdit ? 'Edit Student Profile' : 'Admit New Student'}
          </h1>
          <p className="text-blue-300 text-sm mt-0.5">
            {isEdit ? `Updating record for ${student?.full_name}` : 'Fill in student information to complete admission'}
          </p>
          {form.admission_no && (
            <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-mono px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#93c5fd' }}>
              <Hash className="w-3 h-3" />{form.admission_no}
            </span>
          )}
        </div>
      </div>

      {/* Form grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Column 1 — Basic Info */}
        <div className="xl:col-span-2 space-y-5">

          {/* Basic Info */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <SectionHeader icon={<User className="w-4 h-4" />} title="Personal Information" subtitle="Student's basic identity details" />
            <div className="grid grid-cols-2 gap-4">
              <div className={errors.admission_no ? 'ring-2 ring-red-200 rounded-xl' : ''}>
                <Field label="Admission No" value={form.admission_no} onChange={v => f('admission_no', v)}
                  disabled={isEdit} required placeholder="e.g. AR-2025-0001" />
                {errors.admission_no && <p className="text-red-400 text-xs mt-1">{errors.admission_no}</p>}
              </div>
              <div className={errors.full_name ? 'ring-2 ring-red-200 rounded-xl' : ''}>
                <Field label="Full Name" value={form.full_name} onChange={v => f('full_name', v)} required />
                {errors.full_name && <p className="text-red-400 text-xs mt-1">{errors.full_name}</p>}
              </div>
              <Field label="Father's Name" value={form.father_name} onChange={v => f('father_name', v)} />
              <Field label="Mother's Name" value={form.mother_name} onChange={v => f('mother_name', v)} />
              <Select label="Gender" value={form.gender} onChange={v => f('gender', v)} required>
                {GENDERS.map(g => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
              </Select>
              <Field label="Date of Birth" value={form.date_of_birth} onChange={v => f('date_of_birth', v)} type="date" />
              <Select label="Blood Group" value={form.blood_group} onChange={v => f('blood_group', v)}>
                <option value="">— Select —</option>
                {BLOOD_GROUPS.map(b => <option key={b} value={b}>{b}</option>)}
              </Select>
            </div>
          </div>

          {/* Academic Info */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <SectionHeader icon={<GraduationCap className="w-4 h-4" />} title="Academic Information" subtitle="Class, section, fee and enrolment details" />
            <div className="grid grid-cols-2 gap-4">
              <Select label="Class" value={form.class_id} onChange={v => f('class_id', v)}>
                <option value="">— Select Class —</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}{c.section ? ` (${c.section})` : ''}</option>)}
              </Select>
              <Select label="Section" value={form.section} onChange={v => f('section', v)}>
                {SECTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </Select>
              <Field label="Roll No" value={form.roll_no} onChange={v => f('roll_no', v)} placeholder="e.g. 15" />
              <Field label="Admission Date" value={form.admission_date} onChange={v => f('admission_date', v)} type="date" />
              <Field label="Monthly Fee (PKR)" value={form.monthly_fee} onChange={v => f('monthly_fee', v)} type="number" placeholder="e.g. 1500" />
            </div>
          </div>

          {/* Contact Info */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <SectionHeader icon={<Phone className="w-4 h-4" />} title="Contact Information" subtitle="Student and guardian contact details" />
            <div className="grid grid-cols-2 gap-4">
              <Field label="Student Phone" value={form.phone} onChange={v => f('phone', v)} placeholder="03xx-xxxxxxx" />
              <Field label="Guardian Phone" value={form.guardian_phone} onChange={v => f('guardian_phone', v)} placeholder="03xx-xxxxxxx" />
              <Field label="Emergency Contact" value={form.emergency_contact} onChange={v => f('emergency_contact', v)} placeholder="Emergency number" />
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
                  <MapPin className="w-3 h-3 inline mr-1" />Address
                </label>
                <textarea value={form.address} onChange={e => f('address', e.target.value)} rows={3}
                  placeholder="Full residential address…"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none transition-all" />
              </div>
            </div>
          </div>
        </div>

        {/* Column 2 — Sidebar */}
        <div className="space-y-5">

          {/* Quick summary card */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Summary Preview</p>
            <div className="space-y-3">
              {[
                { label: 'Name', value: form.full_name || '—' },
                { label: 'Admission No', value: form.admission_no || '—' },
                { label: 'Class', value: classes.find(c => String(c.id) === form.class_id)?.name || '—' },
                { label: 'Section', value: form.section || '—' },
                { label: 'Gender', value: form.gender ? form.gender.charAt(0).toUpperCase() + form.gender.slice(1) : '—' },
                { label: 'Monthly Fee', value: form.monthly_fee ? `PKR ${form.monthly_fee}` : '—' },
              ].map(row => (
                <div key={row.label} className="flex justify-between items-start gap-2">
                  <span className="text-xs text-gray-400 flex-shrink-0">{row.label}</span>
                  <span className="text-xs font-semibold text-gray-700 text-right truncate max-w-[140px]">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <SectionHeader icon={<Heart className="w-4 h-4" />} title="Notes" />
            <textarea value={form.notes} onChange={e => f('notes', e.target.value)} rows={5}
              placeholder="Medical conditions, special needs, or any other notes about this student…"
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 resize-none transition-all" />
          </div>

          {/* Save button (sticky bottom) */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <button onClick={handleSave} disabled={saving}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Admit Student'}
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
