import React, { useState, useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { SplashConfig, ActivationStatus, UserAccount, BrandingSettings } from '../env.d'
import {
  X, Shield, Monitor, Key, CheckCircle, AlertTriangle, Building2,
  Clock, ToggleLeft, ToggleRight, RefreshCw, RotateCcw, Save, Users, Plus,
  Edit2, Trash2, Eye, EyeOff, AlertCircle, Database, Wallet
} from 'lucide-react'

interface SettingsPanelProps {
  onClose: () => void
  onBrandingChange?: () => void
  isPage?: boolean
}

type Tab = 'general' | 'users' | 'splash' | 'fees' | 'activation' | 'remote'

const USER_ROLES = ['admin', 'principal', 'teacher', 'accountant', 'staff']

export default function SettingsPanel({ onClose, onBrandingChange, isPage }: SettingsPanelProps): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('general')

  const [splash, setSplash] = useState<SplashConfig>({ enabled: true, duration: 3, tagline: 'Excellence in Education', schoolName: '' })
  const [splashSaving, setSplashSaving] = useState(false)
  const [splashSaved, setSplashSaved] = useState(false)

  const [activation, setActivation] = useState<ActivationStatus>({ status: 'trial', daysLeft: 30, key: '' })
  const [keyParts, setKeyParts] = useState(['ALRY', '', '', ''])
  const [activating, setActivating] = useState(false)
  const [actMsg, setActMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [resetting, setResetting] = useState(false)
  const inputRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)]

  const [branding, setBranding] = useState<BrandingSettings>({
    school_name: '', school_short_name: '', school_subtitle: '',
    school_logo_initials: '', school_address: '', academic_year: ''
  })
  const [brandingSaving, setBrandingSaving] = useState(false)
  const [brandingSaved, setBrandingSaved] = useState(false)

  const [sysUsers, setSysUsers] = useState<UserAccount[]>([])
  const [userModal, setUserModal] = useState<'add' | 'edit' | 'password' | null>(null)
  const [editUser, setEditUser] = useState<UserAccount | null>(null)
  const [uForm, setUForm] = useState({ username: '', full_name: '', role: 'admin', email: '', password: '', confirmPw: '' })
  const [uSaving, setUSaving] = useState(false)
  const [uMsg, setUMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [showPw, setShowPw] = useState(false)
  const [deleteUserId, setDeleteUserId] = useState<number | null>(null)

  const [remote, setRemote] = useState({ host: '', port: '5432', username: '', password: '', database: '', enabled: false })
  const [remoteSaving, setRemoteSaving] = useState(false)
  const [remoteSaved, setRemoteSaved] = useState(false)
  const [remoteTest, setRemoteTest] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [remoteTesting, setRemoteTesting] = useState(false)

  const [feeSettings, setFeeSettings] = useState({ default_monthly_fee: '0', late_fee_percent: '0', late_fee_after_day: '10', fee_notes: '' })
  const [feeSaving, setFeeSaving] = useState(false)
  const [feeSaved, setFeeSaved] = useState(false)
  const [classFees, setClassFees] = useState<{ class_id: number; class_name: string; section: string; monthly_fee: string }[]>([])
  const [classFeeSaving, setClassFeeSaving] = useState<Record<number, boolean>>({})

  const loadUsers = (): void => { window.api.users.list().then(r => { if (r.success) setSysUsers(r.data) }) }

  useEffect(() => {
    window.api.splash.getConfig().then(setSplash)
    window.api.db.remoteConfig().then(r => { if (r.success && r.data) setRemote(r.data) })
    window.api.settings.feeSettings().then(r => { if (r.success && r.data) setFeeSettings(r.data) })
    window.api.settings.classFees().then(r => { if (r.success) setClassFees(r.data) })
    window.api.activation.status().then((s) => {
      setActivation(s)
      if (s.key) {
        const parts = s.key.split('-')
        if (parts.length === 4) setKeyParts(parts)
      }
    })
    window.api.settings.getBranding().then(r => { if (r.success) setBranding(r.data) })
    loadUsers()
  }, [])

  const saveBranding = async (): Promise<void> => {
    setBrandingSaving(true)
    await window.api.settings.saveGeneral({ ...branding })
    setBrandingSaving(false); setBrandingSaved(true)
    setTimeout(() => setBrandingSaved(false), 2500)
    onBrandingChange?.()
  }

  const openAddUser = (): void => {
    setEditUser(null)
    setUForm({ username: '', full_name: '', role: 'admin', email: '', password: '', confirmPw: '' })
    setUMsg(null); setShowPw(false); setUserModal('add')
  }

  const openEditUser = (u: UserAccount): void => {
    setEditUser(u)
    setUForm({ username: u.username, full_name: u.full_name, role: u.role, email: u.email ?? '', password: '', confirmPw: '' })
    setUMsg(null); setUserModal('edit')
  }

  const openChangePw = (u: UserAccount): void => {
    setEditUser(u)
    setUForm(p => ({ ...p, password: '', confirmPw: '' }))
    setUMsg(null); setShowPw(false); setUserModal('password')
  }

  const handleSaveUser = async (): Promise<void> => {
    setUMsg(null)
    if (!uForm.full_name.trim()) { setUMsg({ type: 'error', text: 'Full name is required.' }); return }
    if (userModal === 'add') {
      if (!uForm.username.trim()) { setUMsg({ type: 'error', text: 'Username is required.' }); return }
      if (uForm.password.length < 6) { setUMsg({ type: 'error', text: 'Password must be at least 6 characters.' }); return }
      if (uForm.password !== uForm.confirmPw) { setUMsg({ type: 'error', text: 'Passwords do not match.' }); return }
      setUSaving(true)
      const res = await window.api.users.add({ username: uForm.username, full_name: uForm.full_name, role: uForm.role, email: uForm.email, password: uForm.password })
      setUSaving(false)
      if (res.success) { loadUsers(); setUserModal(null) }
      else setUMsg({ type: 'error', text: res.error ?? 'Failed to add user.' })
    } else if (userModal === 'edit' && editUser) {
      setUSaving(true)
      const res = await window.api.users.edit(editUser.id, { full_name: uForm.full_name, role: uForm.role, email: uForm.email })
      setUSaving(false)
      if (res.success) { loadUsers(); setUserModal(null) }
      else setUMsg({ type: 'error', text: res.error ?? 'Failed to update user.' })
    } else if (userModal === 'password' && editUser) {
      if (uForm.password.length < 6) { setUMsg({ type: 'error', text: 'Password must be at least 6 characters.' }); return }
      if (uForm.password !== uForm.confirmPw) { setUMsg({ type: 'error', text: 'Passwords do not match.' }); return }
      setUSaving(true)
      const res = await window.api.users.changePassword(editUser.id, uForm.password)
      setUSaving(false)
      if (res.success) setUserModal(null)
      else setUMsg({ type: 'error', text: res.error ?? 'Failed to change password.' })
    }
  }

  const handleDeleteUser = async (id: number): Promise<void> => {
    await window.api.users.delete(id); setDeleteUserId(null); loadUsers()
  }

  const saveSplash = async (): Promise<void> => {
    setSplashSaving(true)
    await window.api.splash.setConfig({ enabled: splash.enabled, duration: splash.duration, tagline: splash.tagline })
    setSplashSaving(false)
    setSplashSaved(true)
    setTimeout(() => setSplashSaved(false), 2000)
  }

  const handlePartChange = (idx: number, val: string): void => {
    const upper = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)
    const next = [...keyParts]
    next[idx + 1] = upper
    setKeyParts(next)
    setActMsg(null)
    if (upper.length === 4 && idx < 2) inputRefs[idx + 1].current?.focus()
  }

  const handleKeyDown = (idx: number, e: React.KeyboardEvent): void => {
    if (e.key === 'Backspace' && keyParts[idx + 1] === '' && idx > 0) inputRefs[idx - 1].current?.focus()
  }

  const activate = async (): Promise<void> => {
    const fullKey = keyParts.join('-')
    setActivating(true)
    setActMsg(null)
    const res = await window.api.activation.activate(fullKey)
    setActivating(false)
    if (res.success) {
      setActMsg({ type: 'success', text: res.message })
      window.api.activation.status().then(setActivation)
    } else {
      setActMsg({ type: 'error', text: res.message })
    }
  }

  const resetLicense = async (): Promise<void> => {
    setResetting(true)
    const res = await window.api.activation.reset()
    setResetting(false)
    if (res.success) {
      setActMsg({ type: 'error', text: 'License reset. Restart app to re-activate.' })
      setKeyParts(['ALRY', '', '', ''])
      window.api.activation.status().then(setActivation)
    } else {
      setActMsg({ type: 'error', text: 'License reset failed.' })
    }
  }

  const saveRemote = async (): Promise<void> => {
    setRemoteSaving(true)
    const res = await window.api.db.saveRemoteConfig(remote)
    setRemoteSaving(false)
    if (res.success) { setRemoteSaved(true); setTimeout(() => setRemoteSaved(false), 2000) }
    else setRemoteTest({ type: 'error', text: res.error ?? 'Save failed' })
  }

  const testRemote = async (): Promise<void> => {
    setRemoteTesting(true)
    setRemoteTest(null)
    const res = await window.api.db.testRemote({ host: remote.host, port: remote.port })
    setRemoteTesting(false)
    setRemoteTest({ type: res.success ? 'success' : 'error', text: res.message })
  }

  const saveFeeSettings = async (): Promise<void> => {
    setFeeSaving(true)
    const res = await window.api.settings.saveFeeSettings(feeSettings)
    setFeeSaving(false)
    if (res.success) { setFeeSaved(true); setTimeout(() => setFeeSaved(false), 2000) }
  }

  const saveClassFee = async (classId: number, value: string): Promise<void> => {
    setClassFeeSaving(p => ({ ...p, [classId]: true }))
    await window.api.settings.saveClassFee(classId, value.replace(/[^0-9]/g, '') || '0')
    const r = await window.api.settings.classFees()
    if (r.success) setClassFees(r.data)
    setClassFeeSaving(p => ({ ...p, [classId]: false }))
  }

  const tStyle = (t: Tab): React.CSSProperties => ({
    padding: '7px 14px', borderRadius: '7px', fontSize: '12px', fontWeight: 500, cursor: 'pointer',
    transition: 'all 0.2s', background: tab === t ? 'rgba(212,172,13,0.15)' : 'transparent',
    color: tab === t ? '#D4AC0D' : 'rgba(255,255,255,0.4)',
    border: tab === t ? '1px solid rgba(212,172,13,0.3)' : '1px solid transparent'
  })

  const DField = ({ label, value, onChange, placeholder = '' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) => (
    <div>
      <label className="text-white/40 text-xs uppercase tracking-wider mb-1.5 block">{label}</label>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg text-sm outline-none"
        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
    </div>
  )

  return (
    <>
    {!isPage && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
        onClick={(e) => e.target === e.currentTarget && !userModal && !deleteUserId && onClose()}
      />
    )}
    <div
      className={isPage
        ? 'h-full flex flex-col overflow-hidden'
        : 'fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col'}
      style={isPage
        ? { background: '#0F1E35', borderRadius: '16px' }
        : { background: '#0F1E35', border: '1px solid rgba(255,255,255,0.1)', maxHeight: '90vh' }}
    >
      <div className="flex items-center justify-between px-6 py-4 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <h2 className="text-white font-semibold text-base">System Settings</h2>
        <button onClick={onClose} className="text-white/40 hover:text-white/80 transition-colors"><X size={18} /></button>
      </div>

      <div className="flex gap-1.5 px-6 pt-4 flex-shrink-0 flex-wrap">
        {([['general', Building2, 'General'], ['users', Users, 'Users'], ['splash', Monitor, 'Splash Screen'], ['fees', Wallet, 'Fees'], ['remote', Database, 'Remote DB'], ['activation', Shield, 'Activation']] as const).map(([t, Icon, label]) => (
          <button key={t} style={tStyle(t as Tab)} onClick={() => setTab(t as Tab)}>
            <span className="flex items-center gap-1.5"><Icon size={12} />{label}</span>
          </button>
        ))}
      </div>

      <div className="p-6 overflow-y-auto flex-1">

          {/* GENERAL TAB */}
          {tab === 'general' && (
            <div className="space-y-4">
              <p className="text-white/30 text-xs mb-3">These settings control how your school appears across the application.</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <DField label="School Full Name" value={branding.school_name} onChange={v => setBranding(p => ({ ...p, school_name: v }))} placeholder="Al-Rayan Education System" />
                </div>
                <DField label="Short Name (Sidebar)" value={branding.school_short_name} onChange={v => setBranding(p => ({ ...p, school_short_name: v }))} placeholder="Al-Rayan" />
                <DField label="Subtitle (Below Name)" value={branding.school_subtitle} onChange={v => setBranding(p => ({ ...p, school_subtitle: v }))} placeholder="Management System" />
                <div>
                  <label className="text-white/40 text-xs uppercase tracking-wider mb-1.5 block">Logo Initials</label>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg,#1B4F72,#145A32)', color: 'white' }}>
                      {branding.school_logo_initials || 'AR'}
                    </div>
                    <input value={branding.school_logo_initials} onChange={e => setBranding(p => ({ ...p, school_logo_initials: e.target.value }))}
                      maxLength={3} placeholder="ار"
                      className="flex-1 px-3 py-2 rounded-lg text-sm outline-none text-center font-bold"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
                  </div>
                </div>
                <DField label="Academic Year" value={branding.academic_year} onChange={v => setBranding(p => ({ ...p, academic_year: v }))} placeholder="2025-2026" />
                <div className="col-span-2">
                  <DField label="School Address" value={branding.school_address} onChange={v => setBranding(p => ({ ...p, school_address: v }))} placeholder="City, Province, Country" />
                </div>
              </div>
              <button onClick={saveBranding} disabled={brandingSaving}
                className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 mt-2"
                style={{ background: 'linear-gradient(135deg,#D4AC0D,#B8960C)', color: '#0A1628' }}>
                {brandingSaving ? <RefreshCw size={14} className="animate-spin" /> : brandingSaved ? <CheckCircle size={14} /> : <Save size={14} />}
                {brandingSaving ? 'Saving…' : brandingSaved ? 'Saved!' : 'Save General Settings'}
              </button>
            </div>
          )}

          {/* USERS TAB */}
          {tab === 'users' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-white/30 text-xs">Manage login accounts for this system.</p>
                <button onClick={openAddUser} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                  style={{ background: 'rgba(212,172,13,0.15)', color: '#D4AC0D', border: '1px solid rgba(212,172,13,0.3)' }}>
                  <Plus size={12} /> Add User
                </button>
              </div>
              {sysUsers.length === 0 ? (
                <div className="text-center py-10 text-white/30 text-sm">No users found.</div>
              ) : sysUsers.map(u => (
                <div key={u.id} className="flex items-center gap-3 p-3 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg,#1B4F72,#145A32)' }}>
                    {u.full_name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{u.full_name}</p>
                    <p className="text-white/40 text-xs">@{u.username} · <span className="capitalize">{u.role}</span></p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openChangePw(u)} title="Change Password" className="p-1.5 rounded-lg text-white/30 hover:text-yellow-400 hover:bg-yellow-400/10 transition-colors"><Key size={13} /></button>
                    <button onClick={() => openEditUser(u)} className="p-1.5 rounded-lg text-white/30 hover:text-blue-400 hover:bg-blue-400/10 transition-colors"><Edit2 size={13} /></button>
                    <button onClick={() => setDeleteUserId(u.id)} className="p-1.5 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-400/10 transition-colors"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'splash' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div>
                  <p className="text-white text-sm font-medium">Show Splash Screen</p>
                  <p className="text-white/40 text-xs mt-0.5">Display branded loading screen on startup</p>
                </div>
                <button onClick={() => setSplash({ ...splash, enabled: !splash.enabled })} className="transition-colors">
                  {splash.enabled
                    ? <ToggleRight size={28} style={{ color: '#D4AC0D' }} />
                    : <ToggleLeft size={28} style={{ color: 'rgba(255,255,255,0.2)' }} />}
                </button>
              </div>

              {splash.enabled && (
                <>
                  <div>
                    <label className="text-white/50 text-xs uppercase tracking-wider mb-2 block">
                      Display Duration: <span style={{ color: '#D4AC0D' }}>{splash.duration}s</span>
                    </label>
                    <input
                      type="range" min={2} max={8} step={1}
                      value={splash.duration}
                      onChange={(e) => setSplash({ ...splash, duration: Number(e.target.value) })}
                      className="w-full accent-yellow-500"
                      style={{ accentColor: '#D4AC0D' }}
                    />
                    <div className="flex justify-between text-white/20 text-xs mt-1">
                      <span>2s</span><span>5s</span><span>8s</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-white/50 text-xs uppercase tracking-wider mb-2 block">Tagline</label>
                    <input
                      type="text"
                      value={splash.tagline}
                      onChange={(e) => setSplash({ ...splash, tagline: e.target.value })}
                      maxLength={60}
                      placeholder="Excellence in Education"
                      className="w-full px-4 py-2.5 rounded-lg text-sm outline-none transition-all"
                      style={{
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        color: 'white'
                      }}
                    />
                  </div>
                </>
              )}

              <button
                onClick={saveSplash}
                disabled={splashSaving}
                className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                style={{ background: 'linear-gradient(135deg, #D4AC0D, #B8960C)', color: '#0A1628' }}
              >
                {splashSaving ? <RefreshCw size={14} className="animate-spin" /> : splashSaved ? <CheckCircle size={14} /> : <Save size={14} />}
                {splashSaving ? 'Saving…' : splashSaved ? 'Saved!' : 'Save Splash Settings'}
              </button>
            </div>
          )}

          {tab === 'fees' && (
            <div className="space-y-5">
              <p className="text-white/30 text-xs mb-3">Configure default fee structure for the school.</p>
              <div className="grid grid-cols-2 gap-3">
                <DField label="Default Monthly Fee (PKR)" value={feeSettings.default_monthly_fee} onChange={v => setFeeSettings(p => ({ ...p, default_monthly_fee: v.replace(/[^0-9]/g, '') }))} placeholder="1500" />
                <DField label="Late Fee After Day (of month)" value={feeSettings.late_fee_after_day} onChange={v => setFeeSettings(p => ({ ...p, late_fee_after_day: v.replace(/[^0-9]/g, '') }))} placeholder="10" />
                <DField label="Late Fee Percent (%)" value={feeSettings.late_fee_percent} onChange={v => setFeeSettings(p => ({ ...p, late_fee_percent: v.replace(/[^0-9.]/g, '') }))} placeholder="5" />
                <div className="col-span-2">
                  <DField label="Fee Notes / Terms (printed on receipt)" value={feeSettings.fee_notes} onChange={v => setFeeSettings(p => ({ ...p, fee_notes: v }))} placeholder="Fee once paid is non-refundable." />
                </div>
              </div>
              <button onClick={saveFeeSettings} disabled={feeSaving}
                className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                style={{ background: 'linear-gradient(135deg, #D4AC0D, #B8960C)', color: '#0A1628' }}>
                {feeSaving ? <RefreshCw size={14} className="animate-spin" /> : feeSaved ? <CheckCircle size={14} /> : <Save size={14} />}
                {feeSaving ? 'Saving…' : feeSaved ? 'Saved!' : 'Save Fee Settings'}
              </button>

              <div className="pt-4 border-t border-white/10">
                <p className="text-white/30 text-xs mb-3">Per-class monthly fee (overrides default for new students).</p>
                <div className="space-y-2">
                  {classFees.length === 0 && <p className="text-white/30 text-xs">No active classes found.</p>}
                  {classFees.map(cf => (
                    <div key={cf.class_id} className="flex items-center gap-3">
                      <div className="flex-1 text-sm text-white/80">{cf.class_name}{cf.section ? ` — ${cf.section}` : ''}</div>
                      <input
                        type="text"
                        value={cf.monthly_fee}
                        onChange={e => {
                          const v = e.target.value.replace(/[^0-9]/g, '')
                          setClassFees(prev => prev.map(c => c.class_id === cf.class_id ? { ...c, monthly_fee: v } : c))
                        }}
                        className="w-28 px-3 py-2 rounded-lg text-sm outline-none text-right"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}
                        placeholder="0"
                      />
                      <button
                        onClick={() => saveClassFee(cf.class_id, cf.monthly_fee)}
                        disabled={classFeeSaving[cf.class_id]}
                        className="px-3 py-2 rounded-lg text-xs font-semibold text-white transition-colors"
                        style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)' }}>
                        {classFeeSaving[cf.class_id] ? '…' : 'Save'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'activation' && (
            <div className="space-y-5">
              <div
                className="flex items-center gap-3 p-4 rounded-xl"
                style={{
                  background: activation.status === 'activated'
                    ? 'rgba(34,197,94,0.08)'
                    : activation.status === 'trial'
                      ? 'rgba(212,172,13,0.08)'
                      : 'rgba(220,38,38,0.08)',
                  border: `1px solid ${activation.status === 'activated' ? 'rgba(34,197,94,0.2)' : activation.status === 'trial' ? 'rgba(212,172,13,0.2)' : 'rgba(220,38,38,0.2)'}`
                }}
              >
                {activation.status === 'activated'
                  ? <CheckCircle size={20} className="text-green-400 shrink-0" />
                  : activation.status === 'trial'
                    ? <Clock size={20} className="text-yellow-400 shrink-0" />
                    : <AlertTriangle size={20} className="text-red-400 shrink-0" />}
                <div>
                  <p className={`text-sm font-medium ${activation.status === 'activated' ? 'text-green-300' : activation.status === 'trial' ? 'text-yellow-300' : 'text-red-300'}`}>
                    {activation.status === 'activated' ? 'Fully Activated' : activation.status === 'trial' ? `Trial — ${activation.daysLeft} days left` : 'Trial Expired'}
                  </p>
                  <p className="text-white/40 text-xs mt-0.5">
                    {activation.status === 'activated'
                      ? `License: ${activation.key}`
                      : activation.status === 'trial'
                        ? 'Enter a license key to activate permanently'
                        : 'Please enter a license key to continue'}
                  </p>
                </div>
              </div>

              {activation.status === 'activated' && (
                <>
                  {actMsg && (
                    <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${actMsg.type === 'success' ? 'text-green-300' : 'text-red-300'}`} style={{ background: actMsg.type === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(220,38,38,0.1)' }}>
                      {actMsg.type === 'success' ? <CheckCircle size={15} /> : <AlertTriangle size={15} />}
                      {actMsg.text}
                    </div>
                  )}
                  <button
                    onClick={resetLicense}
                    disabled={resetting}
                    className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all text-white/70 hover:text-white/90 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ background: 'rgba(220,38,38,0.12)', border: '1px solid rgba(220,38,38,0.25)' }}
                  >
                    {resetting ? <RefreshCw size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                    {resetting ? 'Resetting…' : 'Reset License (Testing)'}
                  </button>
                </>
              )}

              {activation.status !== 'activated' && (
                <>
                  <div>
                    <label className="text-white/50 text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <Key size={11} /> License Key
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="px-3 py-2.5 rounded-lg text-center font-mono font-bold text-sm" style={{ background: 'rgba(212,172,13,0.1)', border: '1px solid rgba(212,172,13,0.3)', color: '#D4AC0D', minWidth: '60px' }}>
                        ALRY
                      </div>
                      {[0, 1, 2].map((i) => (
                        <React.Fragment key={i}>
                          <span className="text-white/30">—</span>
                          <input
                            ref={inputRefs[i]}
                            type="text"
                            value={keyParts[i + 1]}
                            onChange={(e) => handlePartChange(i, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(i, e)}
                            maxLength={4} placeholder="XXXX"
                            className="w-14 px-1 py-2.5 rounded-lg text-center font-mono font-bold text-sm uppercase outline-none"
                            style={{
                              background: 'rgba(255,255,255,0.06)',
                              border: `1px solid ${keyParts[i + 1].length === 4 ? 'rgba(212,172,13,0.5)' : 'rgba(255,255,255,0.15)'}`,
                              color: 'white', letterSpacing: '0.08em'
                            }}
                          />
                        </React.Fragment>
                      ))}
                    </div>
                    <p className="text-white/25 text-xs mt-2">Need a license? Contact HyperCloud.pk · 03139986357</p>
                  </div>

                  {actMsg && (
                    <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${actMsg.type === 'success' ? 'text-green-300' : 'text-red-300'}`} style={{ background: actMsg.type === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(220,38,38,0.1)' }}>
                      {actMsg.type === 'success' ? <CheckCircle size={15} /> : <AlertTriangle size={15} />}
                      {actMsg.text}
                    </div>
                  )}

                  <button
                    onClick={activate}
                    disabled={activating || keyParts.slice(1).some((p) => p.length !== 4)}
                    className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                    style={{
                      background: keyParts.slice(1).every((p) => p.length === 4) ? 'linear-gradient(135deg, #D4AC0D, #B8960C)' : 'rgba(255,255,255,0.06)',
                      color: keyParts.slice(1).every((p) => p.length === 4) ? '#0A1628' : 'rgba(255,255,255,0.3)',
                      cursor: keyParts.slice(1).every((p) => p.length === 4) ? 'pointer' : 'not-allowed'
                    }}
                  >
                    {activating ? <RefreshCw size={14} className="animate-spin" /> : <Shield size={14} />}
                    {activating ? 'Activating…' : 'Activate Software'}
                  </button>
                </>
              )}
            </div>
          )}

          {tab === 'remote' && (
            <div className="space-y-5">
              <p className="text-white/30 text-xs mb-3">Connect to a shared PostgreSQL database for multi-school or cloud backup.</p>
              <div className="grid grid-cols-2 gap-3">
                <DField label="Host" value={remote.host} onChange={v => setRemote(p => ({ ...p, host: v }))} placeholder="db.hypercloud.pk" />
                <DField label="Port" value={remote.port} onChange={v => setRemote(p => ({ ...p, port: v }))} placeholder="5432" />
                <DField label="Database" value={remote.database} onChange={v => setRemote(p => ({ ...p, database: v }))} placeholder="hypercloud_school" />
                <DField label="Username" value={remote.username} onChange={v => setRemote(p => ({ ...p, username: v }))} placeholder="school_user" />
                <div className="col-span-2">
                  <DField label="Password" value={remote.password} onChange={v => setRemote(p => ({ ...p, password: v }))} placeholder="••••••••" />
                </div>
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div>
                  <p className="text-white text-sm font-medium">Enable Remote Sync</p>
                  <p className="text-white/40 text-xs mt-0.5">Auto-sync local changes to remote database</p>
                </div>
                <button onClick={() => setRemote(p => ({ ...p, enabled: !p.enabled }))} className="transition-colors">
                  {remote.enabled
                    ? <ToggleRight size={28} style={{ color: '#D4AC0D' }} />
                    : <ToggleLeft size={28} style={{ color: 'rgba(255,255,255,0.2)' }} />}
                </button>
              </div>
              {remoteTest && (
                <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${remoteTest.type === 'success' ? 'text-green-300' : 'text-red-300'}`} style={{ background: remoteTest.type === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(220,38,38,0.1)' }}>
                  {remoteTest.type === 'success' ? <CheckCircle size={15} /> : <AlertTriangle size={15} />}
                  {remoteTest.text}
                </div>
              )}
              <div className="flex gap-3">
                <button onClick={testRemote} disabled={remoteTesting || !remote.host}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all border border-white/10 text-white/70 hover:text-white/90"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  {remoteTesting ? <RefreshCw size={14} className="animate-spin" /> : <Database size={14} />}
                  {remoteTesting ? 'Testing…' : 'Test Connection'}
                </button>
                <button onClick={saveRemote} disabled={remoteSaving}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all"
                  style={{ background: 'linear-gradient(135deg, #D4AC0D, #B8960C)', color: '#0A1628' }}>
                  {remoteSaving ? <RefreshCw size={14} className="animate-spin" /> : remoteSaved ? <CheckCircle size={14} /> : <Save size={14} />}
                  {remoteSaving ? 'Saving…' : remoteSaved ? 'Saved!' : 'Save Config'}
                </button>
              </div>
            </div>
          )}
      </div>
    </div>

    {/* User Add/Edit/Password Modal */}
    <AnimatePresence>
      {userModal && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)' }}>
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
            className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl"
            style={{ background: '#0F1E35', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <h3 className="text-white font-semibold text-sm">
                {userModal === 'add' ? 'Add New User' : userModal === 'edit' ? 'Edit User' : 'Change Password'}
              </h3>
              <button onClick={() => setUserModal(null)} className="text-white/40 hover:text-white/80"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3">
              {userModal !== 'password' && (
                <>
                  {userModal === 'add' && (
                    <div>
                      <label className="text-white/40 text-xs uppercase tracking-wider mb-1.5 block">Username *</label>
                      <input value={uForm.username} onChange={e => setUForm(p => ({ ...p, username: e.target.value }))} placeholder="e.g. john.doe"
                        className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
                    </div>
                  )}
                  <div>
                    <label className="text-white/40 text-xs uppercase tracking-wider mb-1.5 block">Full Name *</label>
                    <input value={uForm.full_name} onChange={e => setUForm(p => ({ ...p, full_name: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
                  </div>
                  <div>
                    <label className="text-white/40 text-xs uppercase tracking-wider mb-1.5 block">Role</label>
                    <select value={uForm.role} onChange={e => setUForm(p => ({ ...p, role: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                      style={{ background: '#1a2e45', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                      {USER_ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-white/40 text-xs uppercase tracking-wider mb-1.5 block">Email</label>
                    <input value={uForm.email} onChange={e => setUForm(p => ({ ...p, email: e.target.value }))} type="email"
                      className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
                  </div>
                </>
              )}
              {(userModal === 'add' || userModal === 'password') && (
                <>
                  <div>
                    <label className="text-white/40 text-xs uppercase tracking-wider mb-1.5 block">
                      {userModal === 'add' ? 'Password *' : 'New Password *'}
                    </label>
                    <div className="relative">
                      <input type={showPw ? 'text' : 'password'} value={uForm.password} onChange={e => setUForm(p => ({ ...p, password: e.target.value }))}
                        className="w-full px-3 py-2 pr-9 rounded-lg text-sm outline-none"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
                      <button onClick={() => setShowPw(s => !s)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60">
                        {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-white/40 text-xs uppercase tracking-wider mb-1.5 block">Confirm Password *</label>
                    <input type={showPw ? 'text' : 'password'} value={uForm.confirmPw} onChange={e => setUForm(p => ({ ...p, confirmPw: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
                  </div>
                </>
              )}
              {uMsg && (
                <div className={`flex items-center gap-2 p-2.5 rounded-lg text-xs ${uMsg.type === 'success' ? 'text-green-300' : 'text-red-300'}`}
                  style={{ background: uMsg.type === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(220,38,38,0.1)' }}>
                  {uMsg.type === 'success' ? <CheckCircle size={13} /> : <AlertCircle size={13} />}
                  {uMsg.text}
                </div>
              )}
            </div>
            <div className="flex gap-2 px-5 pb-5">
              <button onClick={() => setUserModal(null)} className="flex-1 py-2 rounded-lg text-xs text-white/40 hover:text-white/70 border border-white/10">Cancel</button>
              <button onClick={handleSaveUser} disabled={uSaving}
                className="flex-1 py-2 rounded-lg text-xs font-semibold"
                style={{ background: 'linear-gradient(135deg,#D4AC0D,#B8960C)', color: '#0A1628' }}>
                {uSaving ? 'Saving…' : userModal === 'add' ? 'Add User' : userModal === 'edit' ? 'Save Changes' : 'Change Password'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    {/* Delete User Confirm */}
    <AnimatePresence>
      {deleteUserId && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.6)' }}>
          <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }}
            className="w-72 rounded-2xl p-6 text-center shadow-2xl"
            style={{ background: '#0F1E35', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: 'rgba(220,38,38,0.15)' }}>
              <Trash2 size={18} className="text-red-400" />
            </div>
            <p className="text-white font-semibold text-sm mb-1">Remove User?</p>
            <p className="text-white/40 text-xs mb-5">This will deactivate their login access.</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteUserId(null)} className="flex-1 py-2 rounded-lg text-xs text-white/40 border border-white/10">Cancel</button>
              <button onClick={() => handleDeleteUser(deleteUserId)} className="flex-1 py-2 rounded-lg text-xs font-semibold bg-red-500/80 text-white">Remove</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  )
}
