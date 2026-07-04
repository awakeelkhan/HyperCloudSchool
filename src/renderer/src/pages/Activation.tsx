import React, { useState, useRef, useEffect } from 'react'
import type { ActivationStatus } from '../env.d'
import { Shield, Key, Clock, CheckCircle, AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react'

interface ActivationProps {
  status: ActivationStatus
  onActivated: () => void
}

export default function Activation({ status, onActivated }: ActivationProps): React.JSX.Element {
  const [keyParts, setKeyParts] = useState(['ALRY', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const inputRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)]

  useEffect(() => {
    inputRefs[0].current?.focus()
  }, [])

  const handlePartChange = (idx: number, val: string): void => {
    const upper = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)
    const next = [...keyParts]
    next[idx + 1] = upper
    setKeyParts(next)
    setMessage(null)
    if (upper.length === 4 && idx < 2) {
      inputRefs[idx + 1].current?.focus()
    }
  }

  const handleKeyDown = (idx: number, e: React.KeyboardEvent): void => {
    if (e.key === 'Backspace' && keyParts[idx + 1] === '' && idx > 0) {
      inputRefs[idx - 1].current?.focus()
    }
  }

  const fullKey = keyParts.join('-')

  const handleActivate = async (): Promise<void> => {
    if (keyParts.slice(1).some((p) => p.length !== 4)) {
      setMessage({ type: 'error', text: 'Please fill in all 4 segments of the license key.' })
      return
    }
    setLoading(true)
    setMessage(null)
    try {
      const res = await window.api.activation.activate(fullKey)
      if (res.success) {
        setMessage({ type: 'success', text: res.message })
        setTimeout(() => onActivated(), 1200)
      } else {
        setMessage({ type: 'error', text: res.message })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleStartTrial = async (): Promise<void> => {
    setLoading(true)
    await window.api.activation.startTrial()
    setLoading(false)
    onActivated()
  }

  const isExpired = status.status === 'expired'
  const isTrial = status.status === 'trial'

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'linear-gradient(145deg, #0A1628 0%, #1a3a5c 50%, #0D2B1A 100%)' }}
    >
      <style>{`
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        @keyframes glow { 0%,100%{box-shadow:0 0 20px rgba(212,172,13,0.2)} 50%{box-shadow:0 0 40px rgba(212,172,13,0.4)} }
      `}</style>

      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div
            className="inline-flex w-20 h-20 rounded-2xl items-center justify-center mb-4"
            style={{
              background: 'rgba(212,172,13,0.15)',
              border: '1.5px solid rgba(212,172,13,0.4)',
              animation: 'float 3s ease-in-out infinite, glow 3s ease-in-out infinite'
            }}
          >
            <span className="text-3xl font-bold" style={{ color: '#D4AC0D' }}>ار</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Al-Rayan ERP</h1>
          <p className="text-blue-300 text-sm mt-1">Software Activation</p>
        </div>

        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.1)',
            backdropFilter: 'blur(20px)'
          }}
        >
          <div
            className="px-6 py-4 flex items-center gap-3"
            style={{
              background: isExpired
                ? 'linear-gradient(90deg, rgba(220,38,38,0.2), transparent)'
                : isTrial
                  ? 'linear-gradient(90deg, rgba(212,172,13,0.15), transparent)'
                  : 'linear-gradient(90deg, rgba(34,197,94,0.15), transparent)',
              borderBottom: '1px solid rgba(255,255,255,0.07)'
            }}
          >
            {isExpired ? (
              <AlertTriangle className="text-red-400" size={20} />
            ) : isTrial ? (
              <Clock className="text-yellow-400" size={20} />
            ) : (
              <CheckCircle className="text-green-400" size={20} />
            )}
            <div>
              <p className={`font-semibold text-sm ${isExpired ? 'text-red-300' : isTrial ? 'text-yellow-300' : 'text-green-300'}`}>
                {isExpired ? 'Trial Expired' : isTrial ? `Trial Period — ${status.daysLeft} day${status.daysLeft !== 1 ? 's' : ''} remaining` : 'Software Activated'}
              </p>
              <p className="text-white/40 text-xs mt-0.5">
                {isExpired
                  ? 'Your 30-day trial has ended. Please activate to continue.'
                  : isTrial
                    ? 'Enter a license key to activate the full version.'
                    : 'This software is fully licensed and activated.'}
              </p>
            </div>
          </div>

          <div className="p-6">
            <div className="mb-6">
              <label className="text-white/60 text-xs font-medium uppercase tracking-wider mb-3 flex items-center gap-2">
                <Key size={12} />
                License Key
              </label>

              <div className="flex items-center gap-2">
                <div
                  className="px-3 py-3 rounded-lg text-center font-mono font-bold text-sm select-none"
                  style={{
                    background: 'rgba(212,172,13,0.1)',
                    border: '1px solid rgba(212,172,13,0.3)',
                    color: '#D4AC0D',
                    minWidth: '64px'
                  }}
                >
                  ALRY
                </div>

                {[0, 1, 2].map((i) => (
                  <React.Fragment key={i}>
                    <span className="text-white/30 font-bold">—</span>
                    <input
                      ref={inputRefs[i]}
                      type="text"
                      value={keyParts[i + 1]}
                      onChange={(e) => handlePartChange(i, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(i, e)}
                      maxLength={4}
                      placeholder="XXXX"
                      className="w-16 px-2 py-3 rounded-lg text-center font-mono font-bold text-sm uppercase outline-none transition-all"
                      style={{
                        background: 'rgba(255,255,255,0.06)',
                        border: `1px solid ${keyParts[i + 1].length === 4 ? 'rgba(212,172,13,0.5)' : 'rgba(255,255,255,0.15)'}`,
                        color: 'white',
                        letterSpacing: '0.1em'
                      }}
                    />
                  </React.Fragment>
                ))}
              </div>

              <p className="text-white/25 text-xs mt-2">
                Format: ALRY-XXXX-XXXX-XXXX &nbsp;·&nbsp; Need a license? Contact HyperCloud.pk · 03139986357
              </p>
            </div>

            {message && (
              <div
                className={`flex items-center gap-2 p-3 rounded-lg mb-4 text-sm ${message.type === 'success' ? 'text-green-300' : 'text-red-300'}`}
                style={{
                  background: message.type === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(220,38,38,0.1)',
                  border: `1px solid ${message.type === 'success' ? 'rgba(34,197,94,0.2)' : 'rgba(220,38,38,0.2)'}`
                }}
              >
                {message.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                {message.text}
              </div>
            )}

            <button
              onClick={handleActivate}
              disabled={loading || keyParts.slice(1).some((p) => p.length !== 4)}
              className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all"
              style={{
                background: keyParts.slice(1).every((p) => p.length === 4)
                  ? 'linear-gradient(135deg, #D4AC0D, #B8960C)'
                  : 'rgba(255,255,255,0.06)',
                color: keyParts.slice(1).every((p) => p.length === 4) ? '#0A1628' : 'rgba(255,255,255,0.3)',
                cursor: keyParts.slice(1).every((p) => p.length === 4) ? 'pointer' : 'not-allowed'
              }}
            >
              {loading ? <RefreshCw size={16} className="animate-spin" /> : <Shield size={16} />}
              {loading ? 'Activating…' : 'Activate Software'}
            </button>

            {!isExpired && isTrial && (
              <button
                onClick={handleStartTrial}
                disabled={loading}
                className="w-full py-2.5 rounded-xl font-medium text-sm mt-3 text-white/50 hover:text-white/70 transition-colors"
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                Continue with Trial ({status.daysLeft} days left)
              </button>
            )}
          </div>

          <div
            className="px-6 py-4 flex items-center justify-between"
            style={{ borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.15)' }}
          >
            <div className="flex items-center gap-2">
              <Shield size={13} className="text-white/30" />
              <span className="text-white/30 text-xs">Offline-capable license</span>
            </div>
            <a
              href="https://www.al-rayanedu.com"
              target="_blank"
              rel="noreferrer"
              className="text-blue-400/60 hover:text-blue-400 text-xs flex items-center gap-1 transition-colors"
            >
              Purchase License <ExternalLink size={11} />
            </a>
          </div>
        </div>

        <p className="text-center text-white/20 text-xs mt-6">
          Al-Rayan Education System &amp; Research Center &nbsp;·&nbsp; v1.0.0
        </p>
      </div>
    </div>
  )
}
