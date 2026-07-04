import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  RefreshCw, CheckCircle, AlertCircle, Edit2,
  Trash2, Search, Banknote, X, Save
} from 'lucide-react'

const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December']
const CUR_MONTH = String(new Date().getMonth() + 1)
const CUR_YEAR  = String(new Date().getFullYear())

interface SalaryRecord {
  id: number
  staff_id: number
  full_name: string
  employee_id: string
  role: string
  month: string
  year: string
  basic_salary: number
  allowances: number
  deductions: number
  advance: number
  leave_deduction: number
  net_salary: number
  payment_method: string | null
  paid_on: string | null
  status: 'pending' | 'paid'
  notes: string | null
}

interface EditForm {
  id?: number
  staff_id?: number
  basic_salary: string
  allowances: string
  deductions: string
  advance: string
  leave_deduction: string
  payment_method: string
  notes: string
  status: string
}

const STATUS_COLORS: Record<string, string> = {
  paid: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700'
}

export default function SalaryPage(): React.JSX.Element {
  const [records, setRecords] = useState<SalaryRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [search, setSearch] = useState('')
  const [filterMonth, setFilterMonth] = useState(CUR_MONTH)
  const [filterYear, setFilterYear]   = useState(CUR_YEAR)
  const [filterStatus, setFilterStatus] = useState('all')
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const [editRecord, setEditRecord] = useState<SalaryRecord | null>(null)
  const [editForm, setEditForm] = useState<EditForm | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg }); setTimeout(() => setToast(null), 3500)
  }

  const load = useCallback(async () => {
    setLoading(true)
    const res = await window.api.salary.list({ month: filterMonth, year: filterYear })
    if (res.success) setRecords(res.data as unknown as SalaryRecord[])
    setLoading(false)
  }, [filterMonth, filterYear])

  useEffect(() => { load() }, [load])

  const handleGenerate = async () => {
    setGenerating(true)
    const res = await window.api.salary.generate(filterMonth, filterYear)
    setGenerating(false)
    if (res.success) {
      showToast('success', `Generated ${res.generated} salary records for ${MONTHS_FULL[parseInt(filterMonth) - 1]} ${filterYear}`)
      load()
    } else {
      showToast('error', res.error ?? 'Generation failed')
    }
  }

  const handleMarkPaid = async (id: number) => {
    const res = await window.api.salary.markPaid(id)
    if (res.success) { showToast('success', 'Marked as paid'); load() }
    else showToast('error', 'Failed to mark as paid')
  }

  const handleDelete = async (id: number) => {
    await window.api.salary.delete(id)
    setDeleteId(null); showToast('success', 'Record deleted'); load()
  }

  const openEdit = (r: SalaryRecord) => {
    setEditRecord(r)
    setEditForm({
      id: r.id,
      staff_id: r.staff_id,
      basic_salary: String(r.basic_salary),
      allowances: String(r.allowances),
      deductions: String(r.deductions),
      advance: String(r.advance),
      leave_deduction: String(r.leave_deduction),
      payment_method: r.payment_method ?? 'cash',
      notes: r.notes ?? '',
      status: r.status
    })
  }

  const handleSave = async () => {
    if (!editForm) return
    setSaving(true)
    const res = await window.api.salary.save({
      id: editForm.id,
      staff_id: editForm.staff_id,
      month: filterMonth,
      year: filterYear,
      basic_salary: Number(editForm.basic_salary),
      allowances: Number(editForm.allowances),
      deductions: Number(editForm.deductions),
      advance: Number(editForm.advance),
      leave_deduction: Number(editForm.leave_deduction),
      payment_method: editForm.payment_method,
      notes: editForm.notes || null,
      status: editForm.status
    })
    setSaving(false)
    if (res.success) {
      showToast('success', 'Salary record saved')
      setEditRecord(null); setEditForm(null); load()
    } else {
      showToast('error', res.error ?? 'Save failed')
    }
  }

  const filtered = records.filter(r => {
    if (filterStatus !== 'all' && r.status !== filterStatus) return false
    if (!search) return true
    const q = search.toLowerCase()
    return r.full_name?.toLowerCase().includes(q) || r.employee_id?.toLowerCase().includes(q) || r.role?.toLowerCase().includes(q)
  })

  const totalNet      = filtered.reduce((s, r) => s + Number(r.net_salary), 0)
  const totalPaid     = filtered.filter(r => r.status === 'paid').reduce((s, r) => s + Number(r.net_salary), 0)
  const totalPending  = filtered.filter(r => r.status === 'pending').reduce((s, r) => s + Number(r.net_salary), 0)
  const paidCount     = filtered.filter(r => r.status === 'paid').length
  const pendingCount  = filtered.filter(r => r.status === 'pending').length

  const previewNet = editForm
    ? Math.max(0,
        Number(editForm.basic_salary || 0) + Number(editForm.allowances || 0)
        - Number(editForm.deductions || 0) - Number(editForm.advance || 0) - Number(editForm.leave_deduction || 0)
      )
    : 0

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium
              ${toast.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Salary & Payroll</h1>
          <p className="text-gray-500 text-sm mt-0.5">Generate and manage staff salary records</p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
          <RefreshCw size={14} className={generating ? 'animate-spin' : ''} />
          {generating ? 'Generating…' : `Generate Payroll — ${MONTHS_FULL[parseInt(filterMonth) - 1]}`}
        </button>
      </div>

      {/* Filters */}
      <div className="card p-3.5 flex flex-wrap gap-3 items-end">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, ID, role…"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white" />
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-[10px] font-semibold text-gray-400 uppercase">Month</label>
          <select value={filterMonth} onChange={e => setFilterMonth(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
            {MONTHS_FULL.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-[10px] font-semibold text-gray-400 uppercase">Year</label>
          <select value={filterYear} onChange={e => setFilterYear(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
            {['2024','2025','2026'].map(y => <option key={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-[10px] font-semibold text-gray-400 uppercase">Status</label>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          { label: 'Total Payroll', value: `PKR ${totalNet.toLocaleString()}`, color: '#1B4F72', bg: '#EBF5FB' },
          { label: 'Paid Out', value: `PKR ${totalPaid.toLocaleString()}`, color: '#16a34a', bg: '#f0fdf4' },
          { label: 'Pending', value: `PKR ${totalPending.toLocaleString()}`, color: '#d97706', bg: '#fffbeb' },
          { label: 'Records', value: `${paidCount} paid · ${pendingCount} pending`, color: '#7D3C98', bg: '#F5EEF8' },
        ].map(s => (
          <div key={s.label} className="card p-4">
            <p className="text-lg font-extrabold leading-tight" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-16 text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-400 text-sm">Loading salary records…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Banknote className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">No salary records found</p>
            <p className="text-gray-300 text-xs mt-1">
              {records.length === 0
                ? `Click "Generate Payroll" to create records for ${MONTHS_FULL[parseInt(filterMonth) - 1]}`
                : 'Try adjusting the filters above'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#F7F9FC', borderBottom: '1px solid #E8EDF2' }}>
                  {['Emp ID', 'Name', 'Role', 'Basic', 'Allow.', 'Deduct.', 'Advance', 'Leave Ded.', 'Net Salary', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filtered.map((r, i) => (
                    <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(i * 0.02, 0.3) }}
                      className="border-b border-gray-50 hover:bg-blue-50/20 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-purple-700">{r.employee_id}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-800 whitespace-nowrap">{r.full_name}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-600 capitalize whitespace-nowrap">{r.role}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{Number(r.basic_salary).toLocaleString()}</td>
                      <td className="px-4 py-3 text-green-700 whitespace-nowrap">{Number(r.allowances) > 0 ? `+${Number(r.allowances).toLocaleString()}` : '—'}</td>
                      <td className="px-4 py-3 text-red-600 whitespace-nowrap">{Number(r.deductions) > 0 ? `-${Number(r.deductions).toLocaleString()}` : '—'}</td>
                      <td className="px-4 py-3 text-red-600 whitespace-nowrap">{Number(r.advance) > 0 ? `-${Number(r.advance).toLocaleString()}` : '—'}</td>
                      <td className="px-4 py-3 text-orange-600 whitespace-nowrap">{Number(r.leave_deduction) > 0 ? `-${Number(r.leave_deduction).toLocaleString()}` : '—'}</td>
                      <td className="px-4 py-3">
                        <span className="font-black text-gray-900 whitespace-nowrap">PKR {Number(r.net_salary).toLocaleString()}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold capitalize whitespace-nowrap ${STATUS_COLORS[r.status] ?? 'bg-gray-100 text-gray-500'}`}>
                          {r.status === 'paid' ? `✓ Paid${r.paid_on ? ` · ${r.paid_on}` : ''}` : '⏳ Pending'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {r.status === 'pending' && (
                            <button onClick={() => handleMarkPaid(r.id)} title="Mark Paid"
                              className="p-1.5 rounded-lg text-green-500 hover:bg-green-50 hover:text-green-700 transition-colors">
                              <CheckCircle size={14} />
                            </button>
                          )}
                          <button onClick={() => openEdit(r)} title="Edit"
                            className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                            <Edit2 size={14} />
                          </button>
                          <button onClick={() => setDeleteId(r.id)} title="Delete"
                            className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editForm && editRecord && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
            onClick={e => e.target === e.currentTarget && setEditRecord(null)}>
            <motion.div initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <div>
                  <h2 className="font-bold text-gray-800">Edit Salary Record</h2>
                  <p className="text-xs text-gray-400 mt-0.5">{editRecord.full_name} — {MONTHS_FULL[parseInt(filterMonth) - 1]} {filterYear}</p>
                </div>
                <button onClick={() => { setEditRecord(null); setEditForm(null) }}
                  className="text-gray-400 hover:text-gray-600 transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Basic Salary', key: 'basic_salary', color: 'text-gray-700' },
                    { label: 'Allowances (+)', key: 'allowances', color: 'text-green-700' },
                    { label: 'Deductions (−)', key: 'deductions', color: 'text-red-600' },
                    { label: 'Advance (−)', key: 'advance', color: 'text-red-600' },
                    { label: 'Leave Deduction (−)', key: 'leave_deduction', color: 'text-orange-600' },
                  ].map(f => (
                    <div key={f.key} className={f.key === 'basic_salary' ? 'col-span-2' : ''}>
                      <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">{f.label}</label>
                      <input
                        type="number" min="0"
                        value={editForm[f.key as keyof EditForm] as string}
                        onChange={e => setEditForm(prev => prev ? { ...prev, [f.key]: e.target.value } : prev)}
                        className={`w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 font-semibold ${f.color}`}
                      />
                    </div>
                  ))}
                </div>

                {/* Net preview */}
                <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-sm font-semibold text-gray-600">Net Salary (Preview)</span>
                  <span className="text-lg font-black text-gray-900">PKR {previewNet.toLocaleString()}</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Payment Method</label>
                    <select value={editForm.payment_method}
                      onChange={e => setEditForm(prev => prev ? { ...prev, payment_method: e.target.value } : prev)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
                      {['cash','bank','cheque','online'].map(m => (
                        <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Status</label>
                    <select value={editForm.status}
                      onChange={e => setEditForm(prev => prev ? { ...prev, status: e.target.value } : prev)}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Notes (optional)</label>
                  <input value={editForm.notes}
                    onChange={e => setEditForm(prev => prev ? { ...prev, notes: e.target.value } : prev)}
                    placeholder="e.g. bonus included, late deduction…"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
                <button onClick={() => { setEditRecord(null); setEditForm(null) }}
                  className="px-4 py-2 rounded-lg text-sm text-gray-500 hover:bg-gray-100 transition-colors">
                  Cancel
                </button>
                <button onClick={handleSave} disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
                  <Save size={14} /> {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <AnimatePresence>
        {deleteId !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)' }}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-white rounded-2xl p-6 w-80 shadow-2xl text-center">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-3">
                <Trash2 size={20} className="text-red-500" />
              </div>
              <h3 className="font-bold text-gray-800 mb-1">Delete Record?</h3>
              <p className="text-gray-400 text-sm mb-5">This salary record will be permanently removed.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)}
                  className="flex-1 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">
                  Cancel
                </button>
                <button onClick={() => handleDelete(deleteId)}
                  className="flex-1 py-2 rounded-lg bg-red-500 text-white text-sm font-semibold hover:bg-red-600">
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
