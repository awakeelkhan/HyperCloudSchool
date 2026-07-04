import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Edit2, Trash2, X, GraduationCap, ChevronLeft, ChevronRight, AlertCircle, CheckCircle, Eye } from 'lucide-react'
import type { Student, ClassItem } from '../../env.d'
import StudentCard from './StudentCard'
import StudentFormPage from './StudentFormPage'


export default function StudentsPage(): React.JSX.Element {
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState<string>('')
  const [genderFilter, setGenderFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | 'all'>('active')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editStudent, setEditStudent] = useState<Student | null>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [viewId, setViewId] = useState<number | null>(null)

  const LIMIT = 20

  const load = useCallback(async () => {
    setLoading(true)
    const res = await window.api.students.list({
      page, limit: LIMIT, search,
      class_id: classFilter ? Number(classFilter) : null,
      gender: genderFilter,
      status: statusFilter
    })
    if (res.success) { setStudents(res.data); setTotal(res.total) }
    setLoading(false)
  }, [page, search, classFilter, genderFilter, statusFilter])

  const resetFilters = () => {
    setSearch(''); setClassFilter(''); setGenderFilter(''); setStatusFilter('active'); setPage(1)
  }
  const activeFilterCount = [classFilter, genderFilter, statusFilter !== 'active' ? '1' : ''].filter(Boolean).length

  useEffect(() => { load() }, [load])
  useEffect(() => { window.api.classes.list().then(r => { if (r.success) setClasses(r.data) }) }, [])

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3000)
  }

  const openAdd = () => { setEditStudent(null); setFormOpen(true) }
  const openEdit = (s: Student) => { setEditStudent(s); setFormOpen(true) }
  const openEditFromCard = (id: number) => {
    const s = students.find(x => x.id === id)
    if (s) { setViewId(null); openEdit(s) }
  }

  const handleDelete = async (id: number) => {
    const res = await window.api.students.delete(id)
    setDeleteId(null)
    if (res.success) { showToast('success', 'Student removed.'); load() }
    else showToast('error', 'Failed to remove student.')
  }

  const totalPages = Math.ceil(total / LIMIT)

  if (formOpen) {
    return (
      <StudentFormPage
        student={editStudent}
        classes={classes}
        onSaved={() => { setFormOpen(false); setEditStudent(null); load() }}
        onCancel={() => { setFormOpen(false); setEditStudent(null) }}
      />
    )
  }

  if (viewId !== null) {
    return (
      <StudentCard
        studentId={viewId}
        classes={classes}
        onClose={() => { setViewId(null); load() }}
        onEdit={() => openEditFromCard(viewId)}
      />
    )
  }

  return (
    <div className="w-full">
      {/* Toast */}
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
          <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Students</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {total} student{total !== 1 ? 's' : ''}
            {statusFilter === 'active' ? ' enrolled' : statusFilter === 'inactive' ? ' inactive' : ' total'}
            {classFilter ? ` · ${classes.find(c => String(c.id) === classFilter)?.name ?? ''}` : ''}
            {genderFilter ? ` · ${genderFilter}` : ''}
          </p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2" style={{ padding: '10px 18px' }}>
          <Plus size={16} /> Admit Student
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card p-3 mb-4">
        <div className="flex flex-wrap gap-2 items-center">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Search name, admission no, phone…"
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-gray-50 focus:bg-white transition-all"
            />
          </div>

          {/* Class filter */}
          <div className="relative">
            <select
              value={classFilter}
              onChange={e => { setClassFilter(e.target.value); setPage(1) }}
              className={`pl-3 pr-8 py-2 rounded-lg border text-sm outline-none transition-all appearance-none bg-white cursor-pointer
                ${classFilter ? 'border-blue-400 text-blue-700 bg-blue-50 font-medium' : 'border-gray-200 text-gray-600'}`}
            >
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}{c.section ? ` (${c.section})` : ''}</option>)}
            </select>
          </div>

          {/* Gender filter */}
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {(['', 'male', 'female'] as const).map(g => (
              <button key={g}
                onClick={() => { setGenderFilter(g); setPage(1) }}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all
                  ${genderFilter === g
                    ? g === 'male' ? 'bg-indigo-600 text-white shadow-sm' : g === 'female' ? 'bg-pink-500 text-white shadow-sm' : 'bg-white text-gray-800 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'}`}>
                {g === '' ? 'All' : g.charAt(0).toUpperCase() + g.slice(1)}
              </button>
            ))}
          </div>

          {/* Status filter */}
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {(['active', 'inactive', 'all'] as const).map(s => (
              <button key={s}
                onClick={() => { setStatusFilter(s); setPage(1) }}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all
                  ${statusFilter === s
                    ? s === 'active' ? 'bg-green-600 text-white shadow-sm' : s === 'inactive' ? 'bg-red-500 text-white shadow-sm' : 'bg-white text-gray-800 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'}`}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>

          {/* Clear filters */}
          {(search || activeFilterCount > 0) && (
            <button onClick={resetFilters}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-500 hover:bg-red-50 border border-red-200 transition-all">
              <X size={12} /> Clear
              {activeFilterCount > 0 && <span className="bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px]">{activeFilterCount}</span>}
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: '#F7F9FC', borderBottom: '1px solid #E8EDF2' }}>
              {['Adm. No', 'Full Name', 'Father\'s Name', 'Class', 'Section', 'Gender', 'Phone', ''].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="text-center py-16 text-gray-400">Loading…</td></tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-16 text-center">
                  <GraduationCap className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400 font-medium">No students found</p>
                  <p className="text-gray-300 text-xs mt-1">{search ? 'Try a different search' : 'Click "Admit Student" to add one'}</p>
                </td>
              </tr>
            ) : students.map((s, i) => (
              <motion.tr key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                onClick={() => setViewId(s.id)}
                className="border-b border-gray-50 hover:bg-blue-50/60 transition-colors cursor-pointer group">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700">{s.admission_no}</td>
                <td className="px-4 py-3">
                  <span className="font-semibold text-gray-800 group-hover:text-blue-700 transition-colors">{s.full_name}</span>
                </td>
                <td className="px-4 py-3 text-gray-600">{s.father_name}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">{s.class_name ?? `Class ${s.class_id}`}</span>
                </td>
                <td className="px-4 py-3 text-gray-600">{s.section}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.gender === 'male' ? 'bg-indigo-50 text-indigo-600' : 'bg-pink-50 text-pink-600'}`}>{s.gender}</span>
                </td>
                <td className="px-4 py-3 text-gray-500">{s.phone || '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    <button onClick={() => setViewId(s.id)} title="View Profile" className="p-1.5 rounded-lg text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"><Eye size={14} /></button>
                    <button onClick={() => openEdit(s)} title="Edit" className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"><Edit2 size={14} /></button>
                    <button onClick={() => setDeleteId(s.id)} title="Remove" className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-400">Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total}</p>
            <div className="flex items-center gap-1">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 disabled:opacity-30"><ChevronLeft size={16} /></button>
              <span className="text-xs text-gray-500 px-2">Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 disabled:opacity-30"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirm */}
      <AnimatePresence>
        {deleteId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.5)' }}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl text-center">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-3">
                <Trash2 size={20} className="text-red-500" />
              </div>
              <h3 className="font-bold text-gray-800 mb-1">Remove Student?</h3>
              <p className="text-gray-500 text-sm mb-5">This will deactivate the student record. You can restore it later.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)} className="flex-1 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
                <button onClick={() => handleDelete(deleteId)} className="flex-1 py-2 rounded-lg bg-red-500 text-white text-sm font-semibold hover:bg-red-600">Remove</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
