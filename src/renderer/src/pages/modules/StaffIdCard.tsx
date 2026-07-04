import React, { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Printer, X, AlertCircle } from 'lucide-react'
import type { IdCardBranding } from '../../env.d'

interface StaffIdCardProps {
  staffId: number
  onClose: () => void
}

interface IdCardStaff {
  id: number
  employee_id: string
  full_name: string
  role: string
  subject?: string
  designation?: string
  phone?: string
  email?: string
  joining_date?: string
  class_name?: string
  is_active?: number
}

function QRCodeSVG({ value, size = 120 }: { value: string; size?: number }): React.JSX.Element {
  const modules = generateQR(value)
  const cellSize = size / modules.length
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block' }}>
      {modules.map((row, ri) =>
        row.map((cell, ci) =>
          cell ? (
            <rect key={`${ri}-${ci}`} x={ci * cellSize} y={ri * cellSize} width={cellSize} height={cellSize} fill="#0a0f1e" />
          ) : null
        )
      )}
    </svg>
  )
}

function generateQR(data: string): boolean[][] {
  const size = 21
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false))
  const finder = (r: number, c: number) => {
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
      grid[r + i][c + j] = (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4))
    }
  }
  finder(0, 0); finder(0, 14); finder(14, 0)
  const chars = data.split('').map(c => c.charCodeAt(0))
  let idx = 0
  for (let r = 8; r < 13; r++) {
    for (let c = 8; c < 13; c++) {
      if (idx < chars.length) {
        grid[r][c] = Boolean(chars[idx] & (1 << (idx % 8)))
        idx++
      }
    }
  }
  for (let i = 8; i < 13; i++) {
    grid[6][i] = i % 2 === 0
    grid[i][6] = i % 2 === 0
  }
  return grid
}

function BarcodeStripes({ value, width = 160, height = 40 }: { value: string; width?: number; height?: number }): React.JSX.Element {
  const bars: { x: number; w: number; fill: boolean }[] = []
  const totalBars = 60
  const barW = width / totalBars
  for (let i = 0; i < totalBars; i++) {
    const charIdx = i % value.length
    const code = value.charCodeAt(charIdx)
    bars.push({ x: i * barW, w: barW * 0.6, fill: Boolean(code & (1 << (i % 8))) })
  }
  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      {bars.map((b, i) =>
        b.fill ? <rect key={i} x={b.x} y={0} width={b.w} height={height} fill="#0a0f1e" /> : null
      )}
    </svg>
  )
}

export default function StaffIdCard({ staffId, onClose }: StaffIdCardProps): React.JSX.Element {
  const [staff, setStaff] = useState<IdCardStaff | null>(null)
  const [branding, setBranding] = useState<IdCardBranding | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    window.api.idcard.staff(staffId).then(r => {
      if (r.success && r.staff) {
        setStaff(r.staff as unknown as IdCardStaff)
        setBranding(r.branding ?? null)
      } else {
        setError(r.error ?? 'Failed to load staff data')
      }
      setLoading(false)
    })
  }, [staffId])

  const handlePrint = () => {
    const content = printRef.current
    if (!content) return
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Staff ID Card</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { background: white; display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: 'Inter', Arial, sans-serif; }
            @page { size: A6 landscape; margin: 0; }
          </style>
        </head>
        <body>${content.innerHTML}</body>
      </html>
    `
    window.api.print.html(html, 'Staff ID Card').catch(console.error)
  }

  if (loading) return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="bg-white rounded-2xl p-8 text-center">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-500">Loading staff ID card…</p>
      </div>
    </div>
  )

  if (error || !staff) return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="bg-white rounded-2xl p-8 text-center">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <p className="text-red-600 font-semibold">{error || 'Staff not found'}</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-gray-100 rounded-lg text-sm">Close</button>
      </div>
    </div>
  )

  const qrData = `${staff.employee_id}|${staff.id}|${staff.full_name}`
  const schoolName = branding?.name ?? 'Al-Rayan School'
  const roleLabel = staff.role ? staff.role.charAt(0).toUpperCase() + staff.role.slice(1) : 'Staff'
  const deptLabel = staff.subject || staff.designation || '—'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}>
      <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col" style={{ maxWidth: 720, width: '100%' }}>

        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-bold text-gray-800">Staff ID Card</h2>
            <p className="text-xs text-gray-400 mt-0.5">Print-ready · A6 Landscape</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
              <Printer className="w-4 h-4" /> Print Card
            </button>
            <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 bg-gray-50 flex flex-col items-center gap-4">
          <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold">Front Side</p>

          <div ref={printRef}
            style={{
              width: 400, height: 250,
              background: 'white', borderRadius: 14, overflow: 'hidden',
              boxShadow: '0 8px 40px rgba(0,0,0,0.18)', position: 'relative',
              display: 'flex', flexDirection: 'column'
            }}>

            <div style={{
              background: 'linear-gradient(135deg,#1B2A4A 0%,#1B4F72 60%,#2980B9 100%)',
              padding: '10px 14px 8px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, fontWeight: 900, color: 'white', letterSpacing: '-0.5px', flexShrink: 0
              }}>
                {branding?.initials ?? 'AR'}
              </div>
              <div>
                <p style={{ color: 'white', fontWeight: 900, fontSize: 13, lineHeight: 1.2 }}>{schoolName}</p>
                {branding?.address && <p style={{ color: '#93c5fd', fontSize: 9, marginTop: 1 }}>{branding.address}</p>}
              </div>
              <div style={{
                marginLeft: 'auto', background: 'rgba(255,255,255,0.15)',
                padding: '3px 8px', borderRadius: 20,
                color: '#bfdbfe', fontSize: 9, fontWeight: 700, letterSpacing: 0.5
              }}>STAFF ID</div>
            </div>

            <div style={{ display: 'flex', flex: 1, padding: '10px 14px', gap: 12, alignItems: 'flex-start' }}>
              <div style={{
                width: 68, height: 82, borderRadius: 10,
                background: 'linear-gradient(135deg,#eff6ff,#dbeafe)', border: '2px solid #bfdbfe',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: 'linear-gradient(135deg,#1B4F72,#2980B9)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontWeight: 900, fontSize: 14
                }}>
                  {staff.full_name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
                </div>
                <p style={{ fontSize: 7, color: '#94a3b8', marginTop: 4, textAlign: 'center', lineHeight: 1.2 }}>Paste<br/>Photo</p>
              </div>

              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 15, fontWeight: 900, color: '#0f172a', lineHeight: 1.2 }}>{staff.full_name}</p>
                <p style={{ fontSize: 9, color: '#64748b', marginTop: 2 }}>{roleLabel} · {deptLabel}</p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 8px', marginTop: 7 }}>
                  {[
                    ['Emp. ID', staff.employee_id],
                    ['Department', staff.subject || staff.designation || '—'],
                    ['Class Teacher', staff.class_name || '—'],
                    ['Phone', staff.phone || '—'],
                    ['Email', staff.email || '—'],
                    ['Status', staff.is_active ? 'Active' : 'Inactive'],
                  ].map(([label, val]) => (
                    <div key={label}>
                      <p style={{ fontSize: 7, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.3 }}>{label}</p>
                      <p style={{ fontSize: 9, fontWeight: 700, color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                <div style={{ padding: 4, background: 'white', border: '1px solid #e2e8f0', borderRadius: 6 }}>
                  <QRCodeSVG value={qrData} size={64} />
                </div>
                <p style={{ fontSize: 7, color: '#94a3b8', textAlign: 'center', lineHeight: 1.2 }}>Scan for<br/>Attendance</p>
              </div>
            </div>

            <div style={{
              background: '#f8fafc', borderTop: '1px solid #e2e8f0',
              padding: '5px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0
            }}>
              <div>
                <BarcodeStripes value={staff.employee_id} width={140} height={22} />
                <p style={{ fontSize: 7, fontFamily: 'monospace', color: '#64748b', marginTop: 1, letterSpacing: 1 }}>{staff.employee_id}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: 7, color: '#94a3b8' }}>Joined: {staff.joining_date ?? '—'}</p>
                {branding?.phone && <p style={{ fontSize: 7, color: '#94a3b8' }}>Office: {branding.phone}</p>}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
