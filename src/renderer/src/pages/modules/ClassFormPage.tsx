import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  ChevronLeft, Save, BookOpen, Users, User,
  AlertCircle, CheckCircle, RefreshCw, Hash
} from 'lucide-react'
import type { StaffMember } from '../../env.d'

interface ClassFormPageProps {
  onSaved: () => void
  onCancel: () => void
}

interface FormData {
  name: string
  section: string
  teacher_id: string
  academic_year: string
  room: string
  capacity: string
}

const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F']
const CURRENT_YEAR = `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`

const EMPTY_FORM: FormData = {
  name: '', section: 'A', teacher_id: '', academic_year: CURRENT_YEAR, room: '', capacity: '40'
}

const CLASS_PRESETS = [
  'Nursery', 'KG', 'Prep', 'Class 1', 'Class 2', 'Class 3', 'Class 4',
  'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'
]

function Field({ label, value, onChange, type = 'text', placeholder = '', required = false }: {
  label: string; value: string; onChange: (v: string) => void
  type?: string; placeholder?: string; required?: boolean
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <input
        type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all bg-white"
      />
    </div>
  )
}

function SectionHeader({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-100">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: 'linear-gradient(135deg,#fef9c3,#fde68a)' }}>
        <span className="text-amber-600">{icon}</span>
      </div>
      <div>
        <p className="font-bold text-gray-800 text-sm">{title}</p>
        {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
      </div>
    </div>
  )
}

export default function ClassFormPage({ onSaved, onCancel }: ClassFormPageProps): React.JSX.Element {
  const [form, setForm] = useState<FormData>(EMPTY_FORM)
  const [teachers, setTeachers] = useState<StaffMember[]>([])
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)

  useEffect(() => {
    window.api.staff.list({ search: '' }).then(r => {
      if (r.success) setTeachers(r.data.filter(s => s.is_active === 1))
    })
  }, [])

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
    if (!form.name.trim()) e.name = 'Class name is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) { showToast('error', 'Please fill required fields.'); return }
    setSaving(true)
    const res = await window.api.classes.add({
      name: form.name,
      section: form.section,
      class_teacher: form.teacher_id ? Number(form.teacher_id) : null,
      academic_year: form.academic_year,
      room: form.room || null,
      capacity: form.capacity ? Number(form.capacity) : 40
    })
    setSaving(false)
    if (res.success) {
      showToast('success', 'Class created successfully.')
      setTimeout(() => onSaved(), 800)
    } else {
      showToast('error', (res as { error?: string }).error ?? 'Failed to create class.')
    }
  }

  const selectedTeacher = teachers.find(t => String(t.id) === form.teacher_id)

  return (
    <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="w-full min-h-full">

      {/* Toast */}
      {toast && (
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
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
            <ChevronLeft className="w-4 h-4" /> Classes
          </button>
          <span className="text-gray-200">/</span>
          <span className="text-gray-700 font-semibold text-sm">Add New Class</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors border border-gray-200">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg,#7D3C98,#D4AC0D)' }}>
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Creating…' : 'Create Class'}
          </button>
        </div>
      </div>

      {/* Banner */}
      <div className="rounded-2xl p-6 mb-6 flex items-center gap-5"
        style={{ background: 'linear-gradient(135deg,#1a0a2e 0%,#3b1f6b 50%,#7D3C98 100%)' }}>
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(255,255,255,0.12)' }}>
          <BookOpen className="w-8 h-8 text-white" />
        </div>
        <div className="flex-1">
          <h1 className="text-white text-xl font-extrabold">
            {form.name ? `${form.name}${form.section ? ` — Section ${form.section}` : ''}` : 'New Class'}
          </h1>
          <p className="text-purple-300 text-sm mt-0.5">
            {form.academic_year} · Capacity: {form.capacity || '40'} students
          </p>
          {selectedTeacher && (
            <span className="inline-flex items-center gap-1 mt-1.5 text-xs px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(255,255,255,0.1)', color: '#d8b4fe' }}>
              <User className="w-3 h-3" />{selectedTeacher.full_name}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        {/* Main form */}
        <div className="xl:col-span-2 space-y-5">

          {/* Class Identity */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <SectionHeader icon={<BookOpen className="w-4 h-4" />} title="Class Identity" subtitle="Name, section and academic year" />

            {/* Quick preset buttons */}
            <div className="mb-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Quick Select</p>
              <div className="flex flex-wrap gap-2">
                {CLASS_PRESETS.map(p => (
                  <button key={p} onClick={() => f('name', p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border
                      ${form.name === p
                        ? 'border-purple-400 bg-purple-50 text-purple-700'
                        : 'border-gray-200 text-gray-500 hover:border-purple-300 hover:text-purple-600 hover:bg-purple-50'}`}>
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className={errors.name ? 'ring-2 ring-red-200 rounded-xl' : ''}>
                <Field label="Class Name" value={form.name} onChange={v => f('name', v)} required placeholder="e.g. Class 8" />
                {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Section</label>
                <select value={form.section} onChange={e => f('section', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-white appearance-none cursor-pointer transition-all">
                  {SECTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <Field label="Academic Year" value={form.academic_year} onChange={v => f('academic_year', v)} placeholder="e.g. 2025-2026" />
              <Field label="Room / Location" value={form.room} onChange={v => f('room', v)} placeholder="e.g. Room 12, Block B" />
              <Field label="Capacity (students)" value={form.capacity} onChange={v => f('capacity', v)} type="number" placeholder="40" />
            </div>
          </div>

          {/* Teacher assignment */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <SectionHeader icon={<User className="w-4 h-4" />} title="Class Teacher" subtitle="Assign a teacher to this class" />
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Select Teacher</label>
              <select value={form.teacher_id} onChange={e => f('teacher_id', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-white appearance-none cursor-pointer transition-all">
                <option value="">— No teacher assigned yet —</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.full_name}{t.subject ? ` · ${t.subject}` : ''}{t.designation ? ` (${t.designation})` : ''}
                  </option>
                ))}
              </select>
            </div>
            {selectedTeacher && (
              <div className="mt-4 flex items-center gap-3 p-3 rounded-xl bg-blue-50 border border-blue-100">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-sm flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
                  {selectedTeacher.full_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-blue-800 text-sm">{selectedTeacher.full_name}</p>
                  <p className="text-xs text-blue-500">
                    {selectedTeacher.designation ?? selectedTeacher.role}
                    {selectedTeacher.subject ? ` · ${selectedTeacher.subject}` : ''}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">

          {/* Preview */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Class Preview</p>
            <div className="rounded-xl p-4 text-center mb-3"
              style={{ background: 'linear-gradient(135deg,#7D3C98,#D4AC0D)' }}>
              <p className="text-white text-2xl font-black">{form.name || 'Class'}</p>
              <p className="text-white/80 text-sm">Section {form.section}</p>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Academic Year', value: form.academic_year || '—' },
                { label: 'Teacher', value: selectedTeacher?.full_name ?? 'Not assigned' },
                { label: 'Room', value: form.room || '—' },
                { label: 'Capacity', value: form.capacity ? `${form.capacity} students` : '—' },
              ].map(row => (
                <div key={row.label} className="flex justify-between items-center gap-2 py-1.5 border-b border-gray-50 last:border-0">
                  <span className="text-xs text-gray-400">{row.label}</span>
                  <span className="text-xs font-semibold text-gray-700 text-right truncate max-w-[120px]">{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Stats preview */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">After Creation</p>
            <div className="space-y-2">
              {[
                { icon: <Users className="w-4 h-4" />, text: '0 students enrolled' },
                { icon: <Hash className="w-4 h-4" />, text: 'Attendance tracking ready' },
                { icon: <BookOpen className="w-4 h-4" />, text: 'Fee structure linkable' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2.5 text-xs text-gray-500">
                  <span className="text-gray-300">{item.icon}</span>
                  {item.text}
                </div>
              ))}
            </div>
          </div>

          {/* Save */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <button onClick={handleSave} disabled={saving}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg,#7D3C98,#D4AC0D)' }}>
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Creating…' : 'Create Class'}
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
