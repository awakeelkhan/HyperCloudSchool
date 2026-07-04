import React, { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Scan, CheckCircle, XCircle, Clock, Users, LogOut,
  KeyboardIcon, Wifi, BarChart2, RefreshCw
} from 'lucide-react'
import type { KioskScanResult, KioskStudent } from '../../env.d'

interface LogEntry {
  id: number
  full_name: string
  admission_no: string
  class_name?: string
  class_section?: string
  status: string
  time: string
  already: boolean
}

interface AttendanceKioskProps {
  onExit: () => void
}

const STATUS_BG: Record<string, string> = {
  present: '#16a34a',
  late:    '#d97706',
  absent:  '#dc2626',
}

function fmtTime(): string {
  return new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}
function fmtDate(): string {
  return new Date().toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export default function AttendanceKiosk({ onExit }: AttendanceKioskProps): React.JSX.Element {
  const [input, setInput] = useState('')
  const [scanning, setScanning] = useState(false)
  const [lastScan, setLastScan] = useState<(KioskScanResult & { student: KioskStudent }) | null>(null)
  const [log, setLog] = useState<LogEntry[]>([])
  const [time, setTime] = useState(fmtTime())
  const [stats, setStats] = useState({ total: 0, present: 0 })
  const [showManual, setShowManual] = useState(false)
  const [flash, setFlash] = useState<'success' | 'late' | 'already' | 'error' | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Clock tick
  useEffect(() => {
    const t = setInterval(() => setTime(fmtTime()), 1000)
    return () => clearInterval(t)
  }, [])

  // Load today's log
  const loadLog = useCallback(async () => {
    const r = await window.api.kiosk.todayLog()
    if (r.success) {
      setStats({ total: r.total, present: r.present })
      setLog(r.data.slice(0, 50).map((d, i) => ({
        id: i,
        full_name: d.full_name ?? '',
        admission_no: d.admission_no ?? '',
        class_name: d.class_name,
        class_section: d.class_section,
        status: d.status,
        time: new Date(d.created_at).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' }),
        already: false
      })))
    }
  }, [])

  useEffect(() => { loadLog() }, [loadLog])

  // Auto-focus input always
  useEffect(() => {
    const refocus = () => inputRef.current?.focus()
    document.addEventListener('click', refocus)
    inputRef.current?.focus()
    return () => document.removeEventListener('click', refocus)
  }, [])

  const triggerFlash = (type: 'success' | 'late' | 'already' | 'error') => {
    setFlash(type)
    setTimeout(() => setFlash(null), 1500)
  }

  const handleScan = async (admNo: string) => {
    if (!admNo.trim() || scanning) return
    setScanning(true)
    if (clearTimer.current) clearTimeout(clearTimer.current)

    const r = await window.api.kiosk.scan(admNo.trim())
    setInput('')
    setScanning(false)

    if (!r.success || !r.student) {
      triggerFlash('error')
      setLastScan(null)
      setScanning(false)
      return
    }

    const entry: LogEntry = {
      id: Date.now(),
      full_name: r.student.full_name,
      admission_no: r.student.admission_no,
      class_name: r.student.class_name,
      class_section: r.student.class_section,
      status: r.status ?? 'present',
      time: r.time ?? fmtTime(),
      already: r.already ?? false
    }

    setLastScan(r as KioskScanResult & { student: KioskStudent })
    setLog(prev => [entry, ...prev.slice(0, 49)])

    if (r.already) triggerFlash('already')
    else if (r.status === 'late') triggerFlash('late')
    else triggerFlash('success')

    if (!r.already) setStats(s => ({ ...s, present: s.present + 1 }))

    clearTimer.current = setTimeout(() => setLastScan(null), 4000)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleScan(input)
  }

  const attendanceRate = stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0

  const FLASH_STYLES: Record<string, { bg: string; text: string; msg: string }> = {
    success: { bg: '#16a34a', text: 'white', msg: '✓ PRESENT — Attendance Marked' },
    late:    { bg: '#d97706', text: 'white', msg: '⏰ LATE — Marked as Late' },
    already: { bg: '#2563eb', text: 'white', msg: '↩ Already Marked Today' },
    error:   { bg: '#dc2626', text: 'white', msg: '✗ Student Not Found' },
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col select-none"
      style={{ background: '#0a0f1e', fontFamily: "'Inter', sans-serif" }}>

      {/* Flash overlay */}
      <AnimatePresence>
        {flash && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none"
            style={{ background: FLASH_STYLES[flash].bg + 'cc' }}>
            <p className="text-4xl font-black text-white tracking-wide">{FLASH_STYLES[flash].msg}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b"
        style={{ borderColor: '#1e2a3a', background: '#0d1526' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg"
            style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)', color: 'white' }}>
            <Scan className="w-5 h-5" />
          </div>
          <div>
            <p className="text-white font-bold text-base leading-none">Smart Attendance Gate</p>
            <p className="text-xs mt-0.5" style={{ color: '#60a5fa' }}>Al-Rayan School ERP</p>
          </div>
        </div>
        <div className="text-center">
          <p className="text-3xl font-black tabular-nums" style={{ color: '#60a5fa' }}>{time}</p>
          <p className="text-xs" style={{ color: '#475569' }}>{fmtDate()}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
            style={{ background: '#14532d', color: '#86efac' }}>
            <Wifi className="w-3 h-3" /> Live
          </div>
          <button onClick={() => loadLog()} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={onExit}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
            style={{ background: '#7f1d1d', color: '#fca5a5' }}>
            <LogOut className="w-3.5 h-3.5" /> Exit Kiosk
          </button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Left — scan area */}
        <div className="flex flex-col items-center justify-center flex-1 px-8 gap-6">

          {/* Stats strip */}
          <div className="flex gap-6">
            {[
              { label: 'Total Students', value: stats.total, color: '#60a5fa', icon: Users },
              { label: 'Present Today', value: stats.present, color: '#86efac', icon: CheckCircle },
              { label: 'Attendance Rate', value: `${attendanceRate}%`, color: attendanceRate >= 80 ? '#86efac' : '#fcd34d', icon: BarChart2 },
              { label: 'Absent', value: stats.total - stats.present, color: '#fca5a5', icon: XCircle },
            ].map(s => {
              const Icon = s.icon
              return (
                <div key={s.label} className="flex items-center gap-3 px-5 py-3 rounded-2xl border"
                  style={{ background: '#0d1526', borderColor: '#1e2a3a' }}>
                  <Icon className="w-5 h-5 flex-shrink-0" style={{ color: s.color }} />
                  <div>
                    <p className="text-xl font-black tabular-nums" style={{ color: s.color }}>{s.value}</p>
                    <p className="text-[10px] uppercase tracking-wide" style={{ color: '#475569' }}>{s.label}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Scan card */}
          <div className="w-full max-w-lg rounded-3xl border-2 flex flex-col items-center p-8 gap-5"
            style={{ background: '#0d1526', borderColor: '#1e3a5f' }}>

            {/* Scan icon animated */}
            <motion.div animate={{ scale: scanning ? [1, 1.12, 1] : 1 }} transition={{ repeat: Infinity, duration: 0.7, ease: 'easeInOut' }}
              className="w-24 h-24 rounded-full flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
              <Scan className="w-12 h-12 text-white" />
            </motion.div>

            <div className="text-center">
              <p className="text-2xl font-black text-white">Scan Student ID Card</p>
              <p className="text-sm mt-1" style={{ color: '#60a5fa' }}>Hold QR / Barcode in front of the scanner or type below</p>
            </div>

            {/* Hidden auto-capture input (receives scanner keystrokes) */}
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={showManual ? 'Type Admission No. + Enter…' : 'Waiting for scan…'}
              className="w-full text-center text-lg font-mono px-4 py-3 rounded-xl border-2 outline-none transition-colors"
              style={{
                background: '#0a0f1e',
                borderColor: input ? '#2563eb' : '#1e2a3a',
                color: '#e2e8f0',
                caretColor: '#60a5fa'
              }}
            />

            <div className="flex gap-3 w-full">
              <button onClick={() => { setShowManual(m => !m); inputRef.current?.focus() }}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                style={{ background: showManual ? '#1e3a5f' : '#1e2a3a', color: '#93c5fd' }}>
                <KeyboardIcon className="w-4 h-4" /> Manual Entry
              </button>
              <button onClick={() => handleScan(input)} disabled={!input.trim() || scanning}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-colors disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)', color: 'white' }}>
                <CheckCircle className="w-4 h-4" /> Mark Attendance
              </button>
            </div>
          </div>

          {/* Last scan result */}
          <AnimatePresence>
            {lastScan && lastScan.student && (
              <motion.div initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }} transition={{ duration: 0.25 }}
                className="w-full max-w-lg rounded-2xl border-2 overflow-hidden"
                style={{ borderColor: STATUS_BG[lastScan.status ?? 'present'] + '60', background: '#0d1526' }}>
                <div className="px-5 py-3 flex items-center gap-3"
                  style={{ background: STATUS_BG[lastScan.status ?? 'present'] }}>
                  {lastScan.already
                    ? <Clock className="w-5 h-5 text-white" />
                    : lastScan.status === 'late'
                      ? <Clock className="w-5 h-5 text-white" />
                      : <CheckCircle className="w-5 h-5 text-white" />
                  }
                  <p className="text-white font-bold">
                    {lastScan.already ? 'Already Marked' : lastScan.status === 'late' ? 'Marked LATE' : 'Marked PRESENT'}
                  </p>
                  <span className="ml-auto text-white/80 font-mono text-sm">{lastScan.time}</span>
                </div>
                <div className="px-5 py-4 flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-black text-white flex-shrink-0"
                    style={{ background: STATUS_BG[lastScan.status ?? 'present'] + '30' }}>
                    {lastScan.student.full_name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
                  </div>
                  <div>
                    <p className="text-white text-lg font-bold">{lastScan.student.full_name}</p>
                    <p className="text-xs" style={{ color: '#60a5fa' }}>
                      {lastScan.student.class_name}{lastScan.student.class_section ? ` — ${lastScan.student.class_section}` : ''} · {lastScan.student.admission_no}
                    </p>
                    {lastScan.student.father_name && (
                      <p className="text-xs mt-0.5" style={{ color: '#475569' }}>F: {lastScan.student.father_name}</p>
                    )}
                  </div>
                  {lastScan.student.blood_group && (
                    <div className="ml-auto px-3 py-1.5 rounded-xl border text-sm font-bold"
                      style={{ borderColor: '#ef444440', background: '#7f1d1d20', color: '#fca5a5' }}>
                      {lastScan.student.blood_group}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right — live log */}
        <div className="w-72 flex flex-col border-l flex-shrink-0"
          style={{ borderColor: '#1e2a3a', background: '#0d1526' }}>
          <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: '#1e2a3a' }}>
            <p className="text-white font-bold text-sm">Today's Log</p>
            <span className="text-xs px-2 py-0.5 rounded-full font-bold"
              style={{ background: '#1e3a5f', color: '#60a5fa' }}>{log.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {log.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-6">
                <Scan className="w-10 h-10 mb-3 opacity-20" style={{ color: '#60a5fa' }} />
                <p className="text-sm font-semibold" style={{ color: '#475569' }}>No scans yet</p>
                <p className="text-xs mt-1" style={{ color: '#334155' }}>Students will appear here</p>
              </div>
            ) : (
              log.map((entry, i) => (
                <motion.div key={entry.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i === 0 ? 0 : 0 }}
                  className="flex items-center gap-2.5 px-4 py-2.5 border-b"
                  style={{ borderColor: '#111827' }}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black flex-shrink-0"
                    style={{ background: STATUS_BG[entry.status] + '30', color: STATUS_BG[entry.status] }}>
                    {entry.full_name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{entry.full_name}</p>
                    <p className="text-[10px] truncate" style={{ color: '#475569' }}>
                      {entry.class_name ?? '—'} · {entry.admission_no}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full capitalize"
                      style={{ background: STATUS_BG[entry.status] + '25', color: STATUS_BG[entry.status] }}>
                      {entry.status}
                    </span>
                    <p className="text-[9px] mt-0.5" style={{ color: '#334155' }}>{entry.time}</p>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          {/* Device suggestion panel */}
          <div className="px-4 py-4 border-t" style={{ borderColor: '#1e2a3a' }}>
            <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: '#334155' }}>Recommended Devices</p>
            <div className="space-y-1.5 text-[10px]" style={{ color: '#60a5fa' }}>
              <p>📱 <span className="font-semibold">USB Barcode/QR Scanner</span> — plug & play, instant</p>
              <p>📷 <span className="font-semibold">Webcam + ZXing</span> — camera-based QR reading</p>
              <p>📟 <span className="font-semibold">RFID Reader</span> — card tap, fastest option</p>
              <p>🖥️ <span className="font-semibold">Tablet at Gate</span> — dedicated kiosk mode</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
