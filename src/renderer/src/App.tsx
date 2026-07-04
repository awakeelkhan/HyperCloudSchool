import React, { useState, useEffect } from 'react'
import type { User, ActivationStatus } from './env.d'
import LoginPage from './pages/Login'
import Dashboard from './pages/Dashboard'
import Splash from './pages/Splash'
import Activation from './pages/Activation'

type AppView = 'initializing' | 'splash' | 'activation' | 'login' | 'dashboard'

export default function App(): React.JSX.Element {
  const [view, setView] = useState<AppView>('initializing')
  const [user, setUser] = useState<User | null>(null)
  const [activationStatus, setActivationStatus] = useState<ActivationStatus>({ status: 'trial', daysLeft: 30, key: '' })
  const proceedAfterSplash = async (): Promise<void> => {
    const act = await window.api.activation.status()
    setActivationStatus(act)
    if (act.status === 'expired') {
      setView('activation')
      return
    }
    const { loggedIn, user: savedUser } = await window.api.auth.session()
    if (loggedIn && savedUser) {
      setUser(savedUser)
      setView('dashboard')
    } else {
      setView('login')
    }
  }

  useEffect(() => {
    window.api.splash.getConfig().then((cfg) => {
      if (cfg.enabled) {
        setView('splash')
      } else {
        proceedAfterSplash()
      }
    }).catch(() => proceedAfterSplash())
  }, [])

  const enforceActivation = async (): Promise<void> => {
    const act = await window.api.activation.status()
    setActivationStatus(act)
    if (act.status === 'expired') {
      setView('activation')
    } else {
      setView('login')
    }
  }

  const handleLogin = async (loggedInUser: User): Promise<void> => {
    const act = await window.api.activation.status()
    setActivationStatus(act)
    if (act.status === 'expired') {
      setView('activation')
      return
    }
    setUser(loggedInUser)
    setView('dashboard')
  }

  const handleLogout = async (): Promise<void> => {
    await window.api.auth.logout()
    setUser(null)
    await enforceActivation()
  }

  const handleActivated = async (): Promise<void> => {
    const act = await window.api.activation.status()
    setActivationStatus(act)
    const { loggedIn, user: savedUser } = await window.api.auth.session()
    if (loggedIn && savedUser) {
      setUser(savedUser)
      setView('dashboard')
    } else {
      setView('login')
    }
  }

  if (view === 'initializing') {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0A1628' }}>
        <div className="w-2 h-2 rounded-full animate-ping" style={{ background: '#D4AC0D' }} />
      </div>
    )
  }

  if (view === 'splash') {
    return <Splash onDone={proceedAfterSplash} />
  }

  if (view === 'activation') {
    return <Activation status={activationStatus} onActivated={handleActivated} />
  }

  if (view === 'dashboard' && user) {
    return (
      <>
        <Dashboard user={user} onLogout={handleLogout} onOpenSettings={() => {}} />
      </>
    )
  }

  return <LoginPage onLogin={handleLogin} />
}
