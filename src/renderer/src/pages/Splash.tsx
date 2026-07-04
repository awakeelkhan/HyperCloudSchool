import React, { useEffect, useState } from 'react'
import type { SplashConfig } from '../env.d'

interface SplashProps {
  onDone: () => void
}

export default function Splash({ onDone }: SplashProps): React.JSX.Element {
  const [config, setConfig] = useState<SplashConfig>({
    enabled: true,
    duration: 3,
    tagline: 'Excellence in Education',
    schoolName: 'Al-Rayan ERP'
  })
  const [progress, setProgress] = useState(0)
  const [phase, setPhase] = useState<'in' | 'hold' | 'out'>('in')

  useEffect(() => {
    window.api.splash.getConfig().then((cfg) => {
      setConfig(cfg)
      if (!cfg.enabled) {
        onDone()
        return
      }
      const totalMs = cfg.duration * 1000
      const fadeMs = 600
      const holdMs = totalMs - fadeMs * 2

      setTimeout(() => setPhase('hold'), fadeMs)
      setTimeout(() => setPhase('out'), fadeMs + holdMs)
      setTimeout(() => onDone(), totalMs)

      const interval = setInterval(() => {
        setProgress((p) => {
          const next = p + 100 / (totalMs / 50)
          return next >= 100 ? 100 : next
        })
      }, 50)
      return () => clearInterval(interval)
    })
  }, [])

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center select-none overflow-hidden"
      style={{
        background: 'linear-gradient(145deg, #0A1628 0%, #1B4F72 45%, #0D3B2E 100%)',
        opacity: phase === 'in' ? undefined : phase === 'out' ? 0 : 1,
        transition: phase === 'out' ? 'opacity 0.6s ease-out' : 'opacity 0.6s ease-in',
        animation: phase === 'in' ? 'fadeIn 0.6s ease-in forwards' : undefined
      }}
    >
      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes logoFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes ripple {
          0% { transform: scale(0.8); opacity: 0.6; }
          100% { transform: scale(2.2); opacity: 0; }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes dotPulse {
          0%, 80%, 100% { transform: scale(0); opacity: 0.3; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: `${80 + i * 60}px`,
              height: `${80 + i * 60}px`,
              border: '1px solid rgba(212,172,13,0.08)',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              animation: `ripple ${3 + i * 0.5}s ease-out ${i * 0.4}s infinite`
            }}
          />
        ))}
      </div>

      <div className="relative flex flex-col items-center">
        <div
          className="relative w-24 h-24 rounded-3xl flex items-center justify-center mb-6 shadow-2xl"
          style={{
            background: 'linear-gradient(135deg, rgba(212,172,13,0.25) 0%, rgba(212,172,13,0.1) 100%)',
            border: '1.5px solid rgba(212,172,13,0.5)',
            animation: 'logoFloat 3s ease-in-out infinite',
            boxShadow: '0 0 40px rgba(212,172,13,0.2), inset 0 1px 0 rgba(255,255,255,0.1)'
          }}
        >
          <span
            className="text-4xl font-bold"
            style={{
              color: '#D4AC0D',
              textShadow: '0 0 20px rgba(212,172,13,0.6)'
            }}
          >
            ار
          </span>
        </div>

        <h1
          className="text-3xl font-bold mb-2 tracking-tight"
          style={{
            background: 'linear-gradient(90deg, #D4AC0D, #F0D060, #D4AC0D)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            animation: 'shimmer 3s linear infinite'
          }}
        >
          {config.schoolName}
        </h1>

        <p className="text-blue-200 text-sm tracking-widest uppercase mb-1" style={{ opacity: 0.7 }}>
          School Management System
        </p>
        <p className="text-white/50 text-xs tracking-wide">{config.tagline}</p>

        <div className="mt-12 flex flex-col items-center gap-4 w-64">
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2.5 h-2.5 rounded-full"
                style={{
                  background: '#D4AC0D',
                  animation: `dotPulse 1.4s ease-in-out ${i * 0.16}s infinite`
                }}
              />
            ))}
          </div>

          <div className="w-full h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #D4AC0D, #F0D060)',
                boxShadow: '0 0 8px rgba(212,172,13,0.6)',
                transition: 'width 0.05s linear'
              }}
            />
          </div>
          <p className="text-white/30 text-xs">Loading resources…</p>
        </div>
      </div>

      <div className="absolute bottom-6 text-white/20 text-xs">
        © {new Date().getFullYear()} Al-Rayan Education System &amp; Research Center
      </div>
    </div>
  )
}
