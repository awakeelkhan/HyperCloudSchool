import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Lock, User, Settings2, Database, Server, Wifi } from 'lucide-react'
import type { User as UserType } from '../env.d'

interface LoginPageProps {
  onLogin: (user: UserType) => void | Promise<void>
}

interface DBSettingsForm {
  host: string
  port: string
  dbName: string
  username: string
  password: string
}

const FEATURES = [
  { icon: '🎓', label: 'Student Management', desc: 'Complete admission & records' },
  { icon: '👨‍🏫', label: 'Staff & Payroll', desc: 'HR, salary, attendance' },
  { icon: '💰', label: 'Fee Collection', desc: 'Receipts, dues, reports' },
  { icon: '📊', label: 'Analytics', desc: 'Live dashboards & insights' },
  { icon: '📅', label: 'Timetable & Exams', desc: 'Schedule, marks, results' },
  { icon: '🔒', label: 'Offline-First', desc: 'Works without internet' }
]

export default function LoginPage({ onLogin }: LoginPageProps): React.JSX.Element {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dbMode, setDbMode] = useState<'local' | 'remote'>('local')
  const [showDbSettings, setShowDbSettings] = useState(false)
  const [dbSettings, setDbSettings] = useState<DBSettingsForm>({
    host: '192.168.1.100',
    port: '5432',
    dbName: 'alrayan_erp',
    username: 'postgres',
    password: ''
  })

  useEffect(() => {
    window.api.settings.get('db_mode').then((mode) => {
      if (mode === 'remote') setDbMode('remote')
    })
  }, [])

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!username.trim() || !password) {
      setError('Please enter your username and password.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await window.api.auth.login(username.trim(), password)
      if (result.success && result.user) {
        onLogin(result.user)
      } else {
        setError(result.error || 'Invalid username or password.')
      }
    } catch {
      setError('Unable to connect. Please check your database settings.')
    } finally {
      setLoading(false)
    }
  }

  const saveDbSettings = async (): Promise<void> => {
    await window.api.settings.set('db_mode', dbMode)
    setShowDbSettings(false)
  }

  return (
    <div className="h-screen flex overflow-hidden bg-white">
      {/* ── Left Panel ── */}
      <motion.div
        initial={{ x: -60, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex flex-col justify-between relative overflow-hidden w-[58%]"
        style={{ background: 'linear-gradient(150deg, #0d3558 0%, #1B4F72 40%, #145A32 100%)' }}
      >
        {/* Decorative shapes */}
        <div
          className="absolute -top-20 -right-20 w-80 h-80 rounded-full opacity-[0.07]"
          style={{ background: '#D4AC0D' }}
        />
        <div
          className="absolute top-1/3 -left-28 w-72 h-72 rounded-full opacity-[0.06]"
          style={{ background: '#ffffff' }}
        />
        <div
          className="absolute -bottom-24 right-12 w-96 h-96 rounded-full opacity-[0.07]"
          style={{ background: '#D4AC0D' }}
        />
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.04]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>

        <div className="relative z-10 flex flex-col h-full p-14 justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg"
              style={{
                background: 'rgba(212, 172, 13, 0.18)',
                border: '1px solid rgba(212,172,13,0.35)'
              }}
            >
              <span className="text-xl font-bold" style={{ color: '#D4AC0D' }}>
                ار
              </span>
            </div>
            <div>
              <p className="text-white font-bold text-lg leading-tight">Al-Rayan ERP</p>
              <p className="text-blue-200 text-xs opacity-80">
                Education System & Research Center
              </p>
            </div>
          </div>

          {/* Hero text */}
          <div className="space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="text-5xl font-extrabold text-white leading-[1.15] tracking-tight">
                Empowering
                <br />
                <span style={{ color: '#D4AC0D' }}>Minds</span>,
                <br />
                Shaping
                <span className="text-blue-200"> Futures.</span>
              </h1>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="text-blue-100 text-base max-w-sm leading-relaxed opacity-90"
            >
              A complete school management platform built exclusively for Al-Rayan, Buner — fast,
              offline-ready, and built for the future.
            </motion.p>

            {/* Features grid */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.5 }}
              className="grid grid-cols-3 gap-3 pt-2"
            >
              {FEATURES.map((f) => (
                <div
                  key={f.label}
                  className="rounded-xl p-3 transition-all"
                  style={{
                    background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.1)'
                  }}
                >
                  <div className="text-xl mb-1">{f.icon}</div>
                  <p className="text-white text-xs font-semibold leading-tight">{f.label}</p>
                  <p className="text-blue-200 text-[10px] opacity-70 mt-0.5 leading-tight">
                    {f.desc}
                  </p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Footer */}
          <div className="flex items-end justify-between">
            <p className="text-blue-200 text-xs opacity-60 max-w-xs leading-relaxed italic">
              "Education is the most powerful weapon which you can use to change the world."
              <br />— Nelson Mandela
            </p>
            <div className="flex flex-col items-end gap-1">
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{
                  background: 'rgba(212,172,13,0.2)',
                  color: '#D4AC0D',
                  border: '1px solid rgba(212,172,13,0.35)'
                }}
              >
                v0.1.0
              </span>
              <span className="text-blue-300 text-[10px] opacity-50">Beta</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Right Panel ── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex-1 flex flex-col justify-center items-center px-8 py-10 bg-white relative"
      >
        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-3 mb-10">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: '#1B4F72' }}
          >
            <span className="text-lg font-bold text-white">ار</span>
          </div>
          <div>
            <p className="font-bold" style={{ color: '#1B4F72' }}>
              Al-Rayan ERP
            </p>
            <p className="text-xs text-gray-400">School Management</p>
          </div>
        </div>

        <div className="w-full max-w-[360px]">
          {/* Header */}
          <div className="mb-8">
            <h2 className="text-[28px] font-extrabold tracking-tight" style={{ color: '#1A2332' }}>
              Welcome back
            </h2>
            <p className="text-gray-500 text-sm mt-1">Sign in to your account to continue</p>
          </div>

          {/* Login form */}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Username */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value)
                    setError('')
                  }}
                  placeholder="Enter your username"
                  className="input-field pl-10"
                  autoComplete="username"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  className="text-xs font-medium transition-colors"
                  style={{ color: '#1B4F72' }}
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setError('')
                  }}
                  placeholder="Enter your password"
                  className="input-field pl-10 pr-10"
                  autoComplete="current-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2.5 pt-1">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 cursor-pointer"
                style={{ accentColor: '#1B4F72' }}
                disabled={loading}
              />
              <label htmlFor="remember" className="text-sm text-gray-600 cursor-pointer select-none">
                Keep me signed in
              </label>
            </div>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="flex items-start gap-2.5 p-3 rounded-lg border text-sm"
                  style={{
                    background: '#FFF5F5',
                    borderColor: '#FED7D7',
                    color: '#C53030'
                  }}
                >
                  <span className="mt-0.5 flex-shrink-0">⚠️</span>
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2"
              style={{ padding: '12px 0' }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* DB Status Bar */}
          <div className="mt-8 pt-5 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {dbMode === 'local' ? (
                  <Database className="w-3.5 h-3.5 text-green-500" />
                ) : (
                  <Server className="w-3.5 h-3.5 text-blue-500" />
                )}
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs text-gray-500">
                  {dbMode === 'local' ? 'Local SQLite — Offline Mode' : 'Remote Server Connected'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowDbSettings(true)}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 transition-colors px-2 py-1 rounded-md hover:bg-gray-50"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Settings
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── DB Settings Modal ── */}
      <AnimatePresence>
        {showDbSettings && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-50 backdrop-blur-sm"
              onClick={() => setShowDbSettings(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed inset-0 flex items-center justify-center z-50 p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Database Settings</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Configure your data storage preference
                    </p>
                  </div>
                  <button
                    onClick={() => setShowDbSettings(false)}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors text-xl leading-none"
                  >
                    ×
                  </button>
                </div>

                {/* Mode selector */}
                <div className="grid grid-cols-2 gap-3 mb-5">
                  {[
                    {
                      id: 'local' as const,
                      icon: Database,
                      title: 'Local SQLite',
                      desc: 'Offline-first, no server needed'
                    },
                    {
                      id: 'remote' as const,
                      icon: Wifi,
                      title: 'Remote Server',
                      desc: 'PostgreSQL / network DB'
                    }
                  ].map(({ id, icon: Icon, title, desc }) => (
                    <button
                      key={id}
                      onClick={() => setDbMode(id)}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        dbMode === id
                          ? 'border-primary bg-primary-light'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 mb-2 ${dbMode === id ? 'text-primary' : 'text-gray-400'}`}
                      />
                      <p
                        className={`text-sm font-semibold ${dbMode === id ? 'text-primary' : 'text-gray-700'}`}
                      >
                        {title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-tight">{desc}</p>
                    </button>
                  ))}
                </div>

                {/* Remote settings */}
                <AnimatePresence>
                  {dbMode === 'remote' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-3 mb-5 pt-1">
                        <div className="grid grid-cols-3 gap-3">
                          <div className="col-span-2 space-y-1">
                            <label className="text-xs font-medium text-gray-600">Host</label>
                            <input
                              value={dbSettings.host}
                              onChange={(e) =>
                                setDbSettings((p) => ({ ...p, host: e.target.value }))
                              }
                              className="input-field py-2 text-xs"
                              placeholder="192.168.1.100"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-600">Port</label>
                            <input
                              value={dbSettings.port}
                              onChange={(e) =>
                                setDbSettings((p) => ({ ...p, port: e.target.value }))
                              }
                              className="input-field py-2 text-xs"
                              placeholder="5432"
                            />
                          </div>
                        </div>
                        {[
                          { key: 'dbName', label: 'Database Name', placeholder: 'alrayan_erp' },
                          { key: 'username', label: 'Username', placeholder: 'postgres' },
                          { key: 'password', label: 'Password', placeholder: '••••••••' }
                        ].map(({ key, label, placeholder }) => (
                          <div key={key} className="space-y-1">
                            <label className="text-xs font-medium text-gray-600">{label}</label>
                            <input
                              type={key === 'password' ? 'password' : 'text'}
                              value={dbSettings[key as keyof DBSettingsForm]}
                              onChange={(e) =>
                                setDbSettings((p) => ({ ...p, [key]: e.target.value }))
                              }
                              className="input-field py-2 text-xs"
                              placeholder={placeholder}
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          className="w-full py-2 rounded-lg border border-dashed border-gray-300 text-xs text-gray-500 hover:border-primary hover:text-primary transition-colors"
                        >
                          Test Connection
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowDbSettings(false)}
                    className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveDbSettings}
                    className="btn-primary flex-1"
                    style={{ padding: '10px 0' }}
                  >
                    Save Settings
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
