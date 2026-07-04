import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Edit2, Trash2, Users, Phone, Mail, CheckCircle, AlertCircle, Eye } from 'lucide-react'
import type { StaffMember } from '../../env.d'
import StaffCard from './StaffCard'
import StaffFormPage from './StaffFormPage'

const ROLE_COLORS: Record<string, string> = {
  teacher: 'bg-blue-50 text-blue-700', principal: 'bg-purple-50 text-purple-700',
  admin: 'bg-orange-50 text-orange-700', accountant: 'bg-green-50 text-green-700',
  librarian: 'bg-teal-50 text-teal-700', guard: 'bg-gray-50 text-gray-600',
  peon: 'bg-yellow-50 text-yellow-700', other: 'bg-gray-50 text-gray-500'
}

export default function StaffPage(): React.JSX.Element {
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editMember, setEditMember] = useState<StaffMember | null>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [viewId, setViewId] = useState<number | null>(null)

  const load = async (q = search) => {
    setLoading(true)
    const res = await window.api.staff.list({ search: q })
    if (res.success) setStaff(res.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3000)
  }

  const handleSearch = (v: string) => { setSearch(v); load(v) }

  const openAdd = () => { setEditMember(null); setFormOpen(true) }
  const openEdit = (m: StaffMember) => { setEditMember(m); setFormOpen(true) }
  const openEditFromCard = (id: number) => {
    const m = staff.find(x => x.id === id)
    if (m) { setViewId(null); openEdit(m) }
  }

  const handleDelete = async (id: number) => {
    await window.api.staff.delete(id)
    setDeleteId(null); showToast('success', 'Staff member removed.'); load()
  }

  if (formOpen) {
    return (
      <StaffFormPage
        member={editMember}
        onSaved={() => { setFormOpen(false); setEditMember(null); load() }}
        onCancel={() => { setFormOpen(false); setEditMember(null) }}
      />
    )
  }

  if (viewId !== null) {
    return (
      <StaffCard
        staffId={viewId}
        onClose={() => { setViewId(null); load() }}
        onEdit={() => openEditFromCard(viewId)}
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
          <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Staff & HR</h1>
          <p className="text-gray-500 text-sm mt-0.5">{staff.length} staff members</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2" style={{ padding: '10px 18px' }}>
          <Plus size={16} /> Add Staff Member
        </button>
      </div>

      <div className="card p-4 mb-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input value={search} onChange={e => handleSearch(e.target.value)}
            placeholder="Search by name, ID, subject…"
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-gray-50 focus:bg-white transition-all" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-3 text-center py-16 text-gray-400">Loading…</div>
        ) : staff.length === 0 ? (
          <div className="col-span-3 card p-12 flex flex-col items-center text-center">
            <Users className="w-10 h-10 text-gray-200 mb-3" />
            <p className="text-gray-400 font-medium">No staff found</p>
            <p className="text-gray-300 text-xs mt-1">{search ? 'Try a different search' : 'Click "Add Staff Member" to begin'}</p>
          </div>
        ) : staff.map((m, i) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            onClick={() => setViewId(m.id)}
            className="card p-4 hover:shadow-md hover:border-green-200 hover:-translate-y-0.5 transition-all cursor-pointer group">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #1B4F72, #145A32)' }}>
                  {m.full_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-gray-800 text-sm leading-tight group-hover:text-green-700 transition-colors">{m.full_name}</p>
                  <p className="text-gray-400 text-xs font-mono">{m.employee_id}</p>
                </div>
              </div>
              <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                <button onClick={() => setViewId(m.id)} title="View Profile" className="p-1.5 rounded-lg text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"><Eye size={13} /></button>
                <button onClick={() => openEdit(m)} title="Edit" className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"><Edit2 size={13} /></button>
                <button onClick={() => setDeleteId(m.id)} title="Remove" className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"><Trash2 size={13} /></button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_COLORS[m.role] ?? 'bg-gray-50 text-gray-500'}`}>{m.role}</span>
              {m.subject && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-50 text-yellow-700">{m.subject}</span>}
              {m.designation && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-50 text-gray-500">{m.designation}</span>}
            </div>
            <div className="space-y-1">
              {m.phone && <div className="flex items-center gap-1.5 text-xs text-gray-500"><Phone size={11} />{m.phone}</div>}
              {m.email && <div className="flex items-center gap-1.5 text-xs text-gray-500"><Mail size={11} />{m.email}</div>}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Delete confirm */}
      <AnimatePresence>
        {deleteId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)' }}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-white rounded-2xl p-6 w-80 shadow-2xl text-center">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-3"><Trash2 size={20} className="text-red-500" /></div>
              <h3 className="font-bold text-gray-800 mb-1">Remove Staff Member?</h3>
              <p className="text-gray-400 text-sm mb-5">This will deactivate their record.</p>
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
