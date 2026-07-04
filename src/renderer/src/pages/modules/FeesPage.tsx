import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, DollarSign, Receipt, CheckCircle, AlertCircle, X, CreditCard, Banknote, AlertTriangle, Phone, Printer } from 'lucide-react'
import type { Student, FeePayment } from '../../env.d'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const METHODS = [
  { value: 'cash', label: 'Cash', icon: Banknote },
  { value: 'bank', label: 'Bank Transfer', icon: CreditCard },
  { value: 'online', label: 'Online', icon: CreditCard }
]

interface Defaulter {
  id: number
  admission_no: string
  full_name: string
  father_name?: string
  class_name?: string
  class_section?: string
  guardian_phone?: string
  monthly_fee?: number
}

export default function FeesPage(): React.JSX.Element {
  const [tab, setTab] = useState<'payments' | 'defaulters'>('payments')
  const [payments, setPayments] = useState<FeePayment[]>([])
  const [defaulters, setDefaulters] = useState<Defaulter[]>([])
  const [defaulterSearch, setDefaulterSearch] = useState('')
  const [loadingDefaulters, setLoadingDefaulters] = useState(false)
  const [searchStudents, setSearchStudents] = useState<Student[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [amount, setAmount] = useState('')
  const [month, setMonth] = useState(MONTHS[new Date().getMonth()])
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [method, setMethod] = useState('cash')
  const [remarks, setRemarks] = useState('')
  const [saving, setSaving] = useState(false)
  const [receipt, setReceipt] = useState<string | null>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const [loadingPayments, setLoadingPayments] = useState(false)

  const curMonthName = MONTHS[new Date().getMonth()]
  const curYear = String(new Date().getFullYear())

  const loadPayments = async () => {
    setLoadingPayments(true)
    const res = await window.api.fees.listPayments()
    if (res.success) setPayments(res.data)
    setLoadingPayments(false)
  }

  const loadDefaulters = async () => {
    setLoadingDefaulters(true)
    const curMonthNum = String(new Date().getMonth() + 1).padStart(2, '0')
    const [studRes, feeRes] = await Promise.all([
      window.api.students.list({ page: 1, limit: 500, status: 'active' }),
      window.api.reports.feeCollection({ month: curMonthNum, year: curYear })
    ])
    if (studRes.success && feeRes.success) {
      const paidIds = new Set((feeRes.data as { student_id?: number }[]).map(p => p.student_id))
      const unpaid = (studRes.data as Defaulter[]).filter(s => !paidIds.has(s.id as number))
      setDefaulters(unpaid)
    }
    setLoadingDefaulters(false)
  }

  useEffect(() => { loadPayments() }, [])
  useEffect(() => { if (tab === 'defaulters') loadDefaulters() }, [tab])

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg }); setTimeout(() => setToast(null), 3500)
  }

  const handleStudentSearch = async (q: string) => {
    setSearchQuery(q)
    if (q.trim().length < 2) { setSearchStudents([]); return }
    setSearching(true)
    const res = await window.api.students.list({ search: q, limit: 8 })
    if (res.success) setSearchStudents(res.data)
    setSearching(false)
  }

  const selectStudent = (s: Student) => {
    setSelectedStudent(s); setSearchQuery(s.full_name); setSearchStudents([])
    if (s.monthly_fee) setAmount(String(s.monthly_fee))
  }

  const openCollect = (prefill?: Defaulter) => {
    setSelectedStudent(prefill ? { ...prefill, is_active: 1, created_at: '' } as Student : null)
    setSearchQuery(prefill ? prefill.full_name : '')
    setSearchStudents([])
    setAmount(prefill?.monthly_fee ? String(prefill.monthly_fee) : '')
    setMonth(curMonthName); setYear(curYear)
    setMethod('cash'); setRemarks(''); setReceipt(null); setModalOpen(true)
  }

  const handleCollect = async () => {
    if (!selectedStudent) { showToast('error', 'Please select a student.'); return }
    if (!amount || Number(amount) <= 0) { showToast('error', 'Please enter a valid amount.'); return }
    setSaving(true)
    const res = await window.api.fees.collect({
      student_id: selectedStudent.id, amount: Number(amount),
      month, year, payment_method: method, remarks
    })
    setSaving(false)
    if (res.success) {
      setReceipt(res.receipt_no ?? null)
      loadPayments()
      if (tab === 'defaulters') loadDefaulters()
    } else {
      showToast('error', res.error ?? 'Failed to collect fee.')
    }
  }

  const printReceipt = () => {
    if (!receipt || !selectedStudent) return
    const s = selectedStudent as unknown as Record<string, string>
    const html = `
      <!DOCTYPE html>
      <html>
        <head><title>Fee Receipt — ${receipt}</title>
          <style>
            @page { margin: 10mm; }
            body { font-family: 'Inter', Arial, sans-serif; padding: 24px; color: #1f2937; }
            .receipt { border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; max-width: 320px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 1px dashed #e5e7eb; padding-bottom: 12px; margin-bottom: 16px; }
            .title { font-size: 18px; font-weight: 900; margin: 0; }
            .subtitle { font-size: 11px; color: #6b7280; margin: 4px 0 0; }
            .row { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px; }
            .label { color: #6b7280; }
            .value { font-weight: 700; }
            .amount { font-size: 20px; font-weight: 900; color: #15803d; text-align: center; margin: 16px 0; }
            .footer { text-align: center; font-size: 10px; color: #9ca3af; margin-top: 20px; border-top: 1px dashed #e5e7eb; padding-top: 12px; }
          </style>
        </head>
        <body>
          <div class="receipt">
            <div class="header">
              <p class="title">Fee Receipt</p>
              <p class="subtitle">${s.class_name || ''}${s.class_section ? ` ${s.class_section}` : ''}</p>
            </div>
            <div class="row"><span class="label">Receipt No</span><span class="value">${receipt}</span></div>
            <div class="row"><span class="label">Student</span><span class="value">${selectedStudent.full_name}</span></div>
            <div class="row"><span class="label">Father</span><span class="value">${selectedStudent.father_name || '—'}</span></div>
            <div class="row"><span class="label">Adm. No</span><span class="value">${selectedStudent.admission_no}</span></div>
            <div class="row"><span class="label">Month</span><span class="value">${month} ${year}</span></div>
            <div class="row"><span class="label">Method</span><span class="value capitalize">${method}</span></div>
            <div class="row"><span class="label">Date</span><span class="value">${new Date().toLocaleDateString('en-PK')}</span></div>
            <div class="amount">PKR ${Number(amount).toLocaleString()}</div>
            <div class="footer">Thank you for your payment.<br/>This is a computer-generated receipt.</div>
          </div>
        </body>
      </html>
    `
    window.api.print.html(html, `Fee Receipt — ${receipt}`).catch(console.error)
  }

  const totalToday = payments.filter(p => p.payment_date === new Date().toISOString().split('T')[0]).reduce((s, p) => s + Number(p.amount), 0)
  const totalMonth = payments.filter(p => p.month === curMonthName && p.year === curYear).reduce((s, p) => s + Number(p.amount), 0)
  const filteredDefaulters = defaulters.filter(d =>
    !defaulterSearch || d.full_name.toLowerCase().includes(defaulterSearch.toLowerCase()) ||
    d.admission_no?.toLowerCase().includes(defaulterSearch.toLowerCase()) ||
    d.class_name?.toLowerCase().includes(defaulterSearch.toLowerCase())
  )
  const defaulterOutstanding = filteredDefaulters.reduce((s, d) => s + Number(d.monthly_fee ?? 0), 0)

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
          <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Fee Management</h1>
          <p className="text-gray-500 text-sm mt-0.5">Collect fees and track payments</p>
        </div>
        <button onClick={() => openCollect()} className="btn-primary flex items-center gap-2" style={{ padding: '10px 18px' }}>
          <DollarSign size={16} /> Collect Fee
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        {[
          { label: "Today's Collection", value: `PKR ${totalToday.toLocaleString()}`, color: '#16a34a', bg: '#f0fdf4' },
          { label: `${curMonthName} Collection`, value: `PKR ${totalMonth.toLocaleString()}`, color: '#1B4F72', bg: '#EBF5FB' },
          { label: 'Total Receipts', value: payments.length, color: '#7D3C98', bg: '#F5EEF8' },
          { label: `${curMonthName} Defaulters`, value: defaulters.length || '—', color: '#DC2626', bg: '#FEF2F2' }
        ].map(s => (
          <div key={s.label} className="card p-4">
            <p className="text-2xl font-extrabold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-4 w-fit">
        {[
          { id: 'payments' as const, label: 'Payment History' },
          { id: 'defaulters' as const, label: `Defaulters — ${curMonthName}` }
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all
              ${tab === t.id ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Payments Tab ── */}
      {tab === 'payments' && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-bold text-gray-700">Recent Payments</h3>
          </div>
          {loadingPayments ? (
            <div className="py-12 text-center text-gray-400 text-sm">Loading…</div>
          ) : payments.length === 0 ? (
            <div className="py-12 text-center">
              <Receipt className="w-10 h-10 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 font-medium">No payments yet</p>
              <p className="text-gray-300 text-xs mt-1">Click "Collect Fee" to record a payment</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: '#F7F9FC', borderBottom: '1px solid #E8EDF2' }}>
                  {['Receipt No', 'Student', 'Month/Year', 'Amount', 'Method', 'Date'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.map((p, i) => (
                  <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                    className="border-b border-gray-50 hover:bg-purple-50/30 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-purple-700">{p.receipt_no}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-800">{p.full_name}</p>
                      <p className="text-xs text-gray-400">{p.admission_no}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{p.month} {p.year}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-green-700">PKR {Number(p.amount).toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-600 capitalize">{p.payment_method}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{p.payment_date}</td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Defaulters Tab ── */}
      {tab === 'defaulters' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input value={defaulterSearch} onChange={e => setDefaulterSearch(e.target.value)}
                placeholder="Search by name, admission no, class…"
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-red-400 bg-white" />
            </div>
            {filteredDefaulters.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-50 border border-red-100">
                <AlertTriangle size={13} className="text-red-500" />
                <span className="text-xs font-semibold text-red-700">
                  {filteredDefaulters.length} defaulters · Outstanding PKR {defaulterOutstanding.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-700">Students who have NOT paid in {curMonthName} {curYear}</h3>
              <span className="text-xs text-gray-400">{filteredDefaulters.length} students</span>
            </div>

            {loadingDefaulters ? (
              <div className="py-12 text-center">
                <div className="w-7 h-7 border-4 border-red-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-gray-400 text-sm">Loading defaulters…</p>
              </div>
            ) : filteredDefaulters.length === 0 ? (
              <div className="py-12 text-center">
                <CheckCircle className="w-10 h-10 text-green-300 mx-auto mb-3" />
                <p className="text-green-600 font-semibold">All students have paid!</p>
                <p className="text-gray-400 text-xs mt-1">No defaulters found for {curMonthName} {curYear}</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: '#FEF2F2', borderBottom: '1px solid #FEE2E2' }}>
                    {['#', 'Adm. No', 'Student', 'Class', 'Monthly Fee', 'Contact', 'Action'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-red-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredDefaulters.map((d, i) => (
                    <motion.tr key={d.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: Math.min(i * 0.02, 0.3) }}
                      className="border-b border-gray-50 hover:bg-red-50/30 transition-colors">
                      <td className="px-4 py-3 text-xs text-gray-400">{i + 1}</td>
                      <td className="px-4 py-3 font-mono text-xs text-purple-700">{d.admission_no}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-800">{d.full_name}</p>
                        {d.father_name && <p className="text-xs text-gray-400">{d.father_name}</p>}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs">
                        {d.class_name}{d.class_section ? ` ${d.class_section}` : ''}
                      </td>
                      <td className="px-4 py-3">
                        {d.monthly_fee
                          ? <span className="font-bold text-red-600">PKR {Number(d.monthly_fee).toLocaleString()}</span>
                          : <span className="text-gray-400 text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        {d.guardian_phone
                          ? <span className="flex items-center gap-1 text-xs text-gray-600"><Phone size={11} />{d.guardian_phone}</span>
                          : <span className="text-gray-300 text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => openCollect(d)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-90"
                          style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)' }}>
                          <DollarSign size={11} /> Collect
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Collect Fee Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}
            onClick={e => e.target === e.currentTarget && !receipt && setModalOpen(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

              {receipt ? (
                // Receipt view
                <div className="p-8 text-center">
                  <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={32} className="text-green-500" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-800 mb-1">Fee Collected!</h2>
                  <p className="text-gray-500 text-sm mb-5">Payment recorded successfully.</p>
                  <div className="bg-gray-50 rounded-xl p-4 text-left space-y-2 mb-6">
                    <div className="flex justify-between text-sm"><span className="text-gray-500">Receipt No</span><span className="font-mono font-bold text-purple-700">{receipt}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-gray-500">Student</span><span className="font-semibold">{selectedStudent?.full_name}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-gray-500">Amount</span><span className="font-bold text-green-700">PKR {Number(amount).toLocaleString()}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-gray-500">Month</span><span>{month} {year}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-gray-500">Method</span><span className="capitalize">{method}</span></div>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => { setReceipt(null); setSelectedStudent(null); setSearchQuery(''); setAmount('') }} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">Collect Another</button>
                    <button onClick={() => printReceipt()} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 flex items-center justify-center gap-1"><Printer size={14} /> Print</button>
                    <button onClick={() => setModalOpen(false)} className="flex-1 py-2.5 rounded-xl btn-primary text-sm">Done</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <h2 className="font-bold text-gray-800">Collect Fee</h2>
                    <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
                  </div>
                  <div className="p-6 space-y-4">
                    {/* Student search */}
                    <div className="relative">
                      <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 block">Student *</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input value={searchQuery} onChange={e => handleStudentSearch(e.target.value)}
                          placeholder="Search student name or admission no…"
                          className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400" />
                      </div>
                      {searchStudents.length > 0 && (
                        <div className="absolute z-10 w-full bg-white rounded-xl shadow-lg border border-gray-100 mt-1 overflow-hidden">
                          {searching && <div className="px-4 py-3 text-xs text-gray-400">Searching…</div>}
                          {searchStudents.map(s => (
                            <button key={s.id} onClick={() => selectStudent(s)}
                              className="w-full text-left px-4 py-2.5 hover:bg-blue-50 transition-colors">
                              <p className="text-sm font-semibold text-gray-800">{s.full_name}</p>
                              <p className="text-xs text-gray-400">{s.admission_no} · {s.class_name ?? `Class ${s.class_id}`}</p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {selectedStudent && (
                      <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-50 border border-blue-100">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: 'linear-gradient(135deg, #1B4F72, #145A32)' }}>{selectedStudent.full_name.charAt(0)}</div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{selectedStudent.full_name}</p>
                          <p className="text-xs text-gray-500">{selectedStudent.admission_no} · {selectedStudent.class_name ?? `Class ${selectedStudent.class_id}`}</p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 block">Month</label>
                        <select value={month} onChange={e => setMonth(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400 bg-white">
                          {MONTHS.map(m => <option key={m}>{m}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 block">Year</label>
                        <input value={year} onChange={e => setYear(e.target.value)} type="number" min="2020" max="2035"
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400" />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 block">Amount (PKR) *</label>
                      <input value={amount} onChange={e => setAmount(e.target.value)} type="number" min="1" placeholder="e.g. 1500"
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400" />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 block">Payment Method</label>
                      <div className="flex gap-2">
                        {METHODS.map(m => (
                          <button key={m.value} onClick={() => setMethod(m.value)}
                            className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition-all ${method === m.value ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase mb-1.5 block">Remarks (optional)</label>
                      <input value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="e.g. monthly fee, late fine…"
                        className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-400" />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
                    <button onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg text-sm text-gray-500 hover:bg-gray-100">Cancel</button>
                    <button onClick={handleCollect} disabled={saving} className="btn-primary flex items-center gap-2" style={{ padding: '8px 20px' }}>
                      {saving ? 'Processing…' : <><Receipt size={15} />Collect & Print Receipt</>}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
