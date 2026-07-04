import React, { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import SettingsPanel from './SettingsPanel'
import StudentsPage from './modules/StudentsPage'
import StaffPage from './modules/StaffPage'
import AttendancePage from './modules/AttendancePage'
import FeesPage from './modules/FeesPage'
import ClassesPage from './modules/ClassesPage'
import ReportsPage from './modules/ReportsPage'
import CalendarPage from './modules/CalendarPage'
import ExamsPage from './modules/ExamsPage'
import AwardsPage from './modules/AwardsPage'
import SalaryPage from './modules/SalaryPage'
import AttendanceKiosk from './modules/AttendanceKiosk'
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  UserCheck,
  BookOpen,
  DollarSign,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Award,
  ScanLine as ScanIcon,
  Banknote,
  Settings,
  LogOut,
  Bell,
  Search,
  Menu,
  ChevronRight,
  TrendingUp,
  Minus,
  Plus,
  ArrowRight
} from 'lucide-react'
import type { User, StatsOverview, BrandingSettings } from '../env.d'

interface DashboardProps {
  user: User
  onLogout: () => void
  onOpenSettings?: () => void
}

interface NavItem {
  id: string
  icon: React.ElementType
  label: string
  badge?: number
  comingSoon?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'students', icon: GraduationCap, label: 'Students' },
  { id: 'staff', icon: Users, label: 'Staff & HR' },
  { id: 'attendance', icon: UserCheck, label: 'Attendance' },
  { id: 'classes', icon: BookOpen, label: 'Classes' },
  { id: 'fees', icon: DollarSign, label: 'Fee Management' },
  { id: 'reports', icon: BarChart3, label: 'Reports' },
  { id: 'calendar', icon: CalendarDays, label: 'Calendar' },
  { id: 'exams', icon: ClipboardList, label: 'Examinations' },
  { id: 'awards', icon: Award, label: 'Achievements' },
  { id: 'salary', icon: Banknote, label: 'Payroll' },
  { id: 'kiosk', icon: ScanIcon, label: 'Gate Kiosk' }
]


const QUICK_ACTIONS = [
  { label: 'Admit Student', icon: GraduationCap, color: '#1B4F72', bg: '#EBF5FB', module: 'students' },
  { label: 'Mark Attendance', icon: UserCheck, color: '#145A32', bg: '#EAFAF1', module: 'attendance' },
  { label: 'Collect Fee', icon: DollarSign, color: '#7D3C98', bg: '#F5EEF8', module: 'fees' },
  { label: 'View Reports', icon: BarChart3, color: '#D4AC0D', bg: '#FEF9E7', module: 'reports' }
]

function allowedModules(role: string): string[] {
  const all = ['dashboard', 'students', 'staff', 'attendance', 'classes', 'fees', 'reports', 'calendar', 'exams', 'awards', 'salary', 'kiosk']
  switch (role) {
    case 'super_admin':
    case 'admin': return all
    case 'principal': return all
    case 'teacher': return ['dashboard', 'students', 'attendance', 'classes', 'exams', 'calendar']
    case 'accountant': return ['dashboard', 'fees', 'reports', 'students']
    case 'staff': return ['dashboard', 'students', 'attendance', 'calendar']
    default: return ['dashboard']
  }
}

function getGreeting(name: string): string {
  const h = new Date().getHours()
  const first = name.split(' ')[0]
  if (h < 12) return `Good Morning, ${first} 👋`
  if (h < 17) return `Good Afternoon, ${first} 👋`
  return `Good Evening, ${first} 👋`
}

function formatDate(): string {
  return new Date().toLocaleDateString('en-PK', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

export default function Dashboard({ user, onLogout }: DashboardProps): React.JSX.Element {
  const [activeModule, setActiveModule] = useState('dashboard')
  const [kioskOpen, setKioskOpen] = useState(false)

  const canAccess = (moduleId: string): boolean => moduleId === 'settings' || allowedModules(user.role).includes(moduleId)
  useEffect(() => { if (!canAccess(activeModule)) setActiveModule('dashboard') }, [activeModule, user.role])
  const [collapsed, setCollapsed] = useState(false)
  const [stats, setStats] = useState<StatsOverview>({
    students: 0,
    teachers: 0,
    classes: 0,
    feesThisMonth: 0,
    attendance: 0
  })
  const [search, setSearch] = useState('')
  const [branding, setBranding] = useState<BrandingSettings>({
    school_name: 'Al-Rayan ERP',
    school_short_name: 'Al-Rayan',
    school_subtitle: 'Management System',
    school_logo_initials: 'ار',
    school_address: '',
    academic_year: ''
  })

  const [recentActivity, setRecentActivity] = useState<{ text: string; time: string; module: string; dot: string }[]>([])
  const [noticesOpen, setNoticesOpen] = useState(false)
  const [notices, setNotices] = useState<Record<string, unknown>[]>([])
  const [noticesLoading, setNoticesLoading] = useState(false)

  const loadBranding = (): void => {
    window.api.settings.getBranding().then(r => { if (r.success && r.data) setBranding(r.data) })
  }

  const loadNotices = useCallback(async (): Promise<void> => {
    setNoticesLoading(true)
    const res = await window.api.notices.list({ audience: 'all' })
    if (res.success) setNotices((res.data ?? []).slice(0, 10))
    setNoticesLoading(false)
  }, [])

  useEffect(() => {
    if (noticesOpen) loadNotices()
  }, [noticesOpen, loadNotices])

  useEffect(() => {
    const name = branding.school_name || branding.school_short_name || 'Al-Rayan ERP'
    const subtitle = branding.school_subtitle || 'School Management System'
    document.title = `${name} — ${subtitle}`
  }, [branding.school_name, branding.school_short_name, branding.school_subtitle])

  useEffect(() => {
    loadBranding()
    window.api.stats.overview().then((r) => { if (r.success) setStats(r.data) })
    window.api.activity.recent().then((r) => { if (r.success) setRecentActivity(r.data) })
  }, [])

  const statCards = [
    {
      label: 'Total Students',
      value: stats.students.toLocaleString(),
      icon: GraduationCap,
      color: '#1B4F72',
      bg: '#EBF5FB',
      change: 'Click to manage students',
      trend: 'up' as const,
      module: 'students'
    },
    {
      label: 'Teaching Staff',
      value: stats.teachers.toLocaleString(),
      icon: Users,
      color: '#145A32',
      bg: '#EAFAF1',
      change: 'Click to manage staff',
      trend: 'neutral' as const,
      module: 'staff'
    },
    {
      label: 'Active Classes',
      value: stats.classes.toLocaleString(),
      icon: BookOpen,
      color: '#7D3C98',
      bg: '#F5EEF8',
      change: 'Click to view classes',
      trend: 'up' as const,
      module: 'classes'
    },
    {
      label: 'Avg Attendance',
      value: `${stats.attendance}%`,
      icon: TrendingUp,
      color: '#D4AC0D',
      bg: '#FEF9E7',
      change: 'Click to mark attendance',
      trend: 'up' as const,
      module: 'attendance'
    }
  ]

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: '#F7F9FC' }}>
      {/* ── Titlebar ── */}
      <div
        className="drag-region flex items-center justify-between px-4 h-8 flex-shrink-0 select-none"
        style={{ background: '#0d3558', zIndex: 100 }}
      >
        <span className="text-white text-xs font-medium opacity-70 pointer-events-none">
          {branding.school_name || branding.school_short_name || 'Al-Rayan ERP'} — {branding.school_subtitle || 'School Management System'}
        </span>
        <div className="no-drag flex items-center gap-1.5">
          <button
            onClick={() => window.api.window.minimize()}
            className="w-3 h-3 rounded-full transition-opacity hover:opacity-80"
            style={{ background: '#F5A623' }}
            title="Minimize"
          />
          <button
            onClick={() => window.api.window.maximize()}
            className="w-3 h-3 rounded-full transition-opacity hover:opacity-80"
            style={{ background: '#27AE60' }}
            title="Maximize"
          />
          <button
            onClick={() => window.api.window.close()}
            className="w-3 h-3 rounded-full transition-opacity hover:opacity-80"
            style={{ background: '#E74C3C' }}
            title="Close"
          />
        </div>
      </div>

      {/* ── Main layout ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Sidebar ── */}
        <aside
          className="flex flex-col flex-shrink-0 transition-all duration-250 overflow-hidden"
          style={{
            background: '#1B4F72',
            width: collapsed ? 56 : 216
          }}
        >
          {/* School brand */}
          <div
            className="flex items-center gap-3 px-3.5 py-4 flex-shrink-0"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{
                background: 'rgba(212,172,13,0.22)',
                border: '1px solid rgba(212,172,13,0.4)'
              }}
            >
              <span className="text-sm font-bold" style={{ color: '#D4AC0D' }}>
                {branding.school_logo_initials || 'ار'}
              </span>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-white text-sm font-bold leading-tight truncate">{branding.school_short_name || 'Al-Rayan'}</p>
                <p className="text-blue-300 text-[10px] opacity-70 truncate">{branding.school_subtitle || 'Management System'}</p>
              </div>
            )}
          </div>

          {/* Nav */}
          <nav className="flex-1 py-2 overflow-y-auto overflow-x-hidden">
            {NAV_ITEMS.filter(item => canAccess(item.id)).map((item) => {
              const Icon = item.icon
              const isActive = activeModule === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => !item.comingSoon && setActiveModule(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 transition-all duration-150 relative
                    ${collapsed ? 'px-4 py-3 justify-center' : 'px-3.5 py-2.5'}
                    ${isActive ? 'text-white' : 'text-blue-200 hover:text-white'}
                    ${item.comingSoon ? 'opacity-50 cursor-default' : 'cursor-pointer'}
                  `}
                  style={isActive ? { background: 'rgba(255,255,255,0.14)' } : undefined}
                >
                  {isActive && (
                    <span
                      className="absolute left-0 top-1 bottom-1 w-0.5 rounded-r-full"
                      style={{ background: '#D4AC0D' }}
                    />
                  )}
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="text-sm flex-1 text-left truncate">{item.label}</span>
                      {item.comingSoon && (
                        <span
                          className="text-[9px] px-1 py-0.5 rounded font-medium"
                          style={{ background: 'rgba(212,172,13,0.2)', color: '#D4AC0D' }}
                        >
                          SOON
                        </span>
                      )}
                      {isActive && !item.comingSoon && (
                        <ChevronRight className="w-3 h-3 opacity-40" />
                      )}
                    </>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Bottom */}
          <div
            className="flex-shrink-0 py-2"
            style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}
          >
            <button
              onClick={() => setActiveModule('settings')}
              title={collapsed ? 'Settings' : undefined}
              className={`w-full flex items-center gap-3 text-blue-200 hover:text-white transition-colors
                ${collapsed ? 'px-4 py-3 justify-center' : 'px-3.5 py-2.5'}`}
            >
              <Settings className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span className="text-sm">Settings</span>}
            </button>
            <button
              onClick={onLogout}
              title={collapsed ? 'Sign Out' : undefined}
              className={`w-full flex items-center gap-3 text-blue-200 hover:text-red-300 transition-colors
                ${collapsed ? 'px-4 py-3 justify-center' : 'px-3.5 py-2.5'}`}
            >
              <LogOut className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span className="text-sm">Sign Out</span>}
            </button>
            {!collapsed && (
              <div className="px-3.5 pb-2 pt-1">
                <p className="text-[9px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.18)' }}>
                  Built &amp; designed by<br />
                  <span style={{ color: 'rgba(212,172,13,0.5)' }}>HyperCloud.pk</span> · Abdul Wakeel<br />
                  <span style={{ color: 'rgba(255,255,255,0.25)' }}>03139986357</span>
                </p>
              </div>
            )}
          </div>
        </aside>

        {/* ── Content area ── */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top bar */}
          <header className="flex items-center gap-4 px-5 h-14 bg-white flex-shrink-0 shadow-sm">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors flex-shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex-1 max-w-lg">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search students, staff, reports..."
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-700 placeholder-gray-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all bg-gray-50 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <div className="relative">
                <button onClick={() => setNoticesOpen(o => !o)}
                  className="relative p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 border-2 border-white" />
                </button>

                {noticesOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                      <p className="text-sm font-bold text-gray-800">Announcements</p>
                      <button onClick={() => setNoticesOpen(false)} className="text-xs text-gray-400 hover:text-gray-600">Close</button>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {noticesLoading ? (
                        <div className="py-8 text-center text-gray-400 text-sm">Loading…</div>
                      ) : notices.length === 0 ? (
                        <div className="py-8 text-center text-gray-400 text-sm px-4">No announcements yet</div>
                      ) : (
                        notices.map((n, i) => (
                          <div key={i} className="px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors">
                            <p className="text-sm font-semibold text-gray-800">{String(n.title ?? 'Notice')}</p>
                            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{String(n.content ?? '')}</p>
                            <p className="text-[10px] text-gray-400 mt-1">{String(n.created_at ?? '').slice(0, 10)}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 pl-3 ml-1 border-l border-gray-100">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-sm"
                  style={{ background: 'linear-gradient(135deg, #1B4F72 0%, #145A32 100%)' }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold text-gray-800 leading-tight">{user.name}</p>
                  <p className="text-[10px] text-gray-400 capitalize leading-tight">
                    {user.role.replace('_', ' ')}
                  </p>
                </div>
              </div>
            </div>
          </header>

          {/* ── Dashboard Page Content ── */}
          <main className="flex-1 overflow-y-auto p-5">
            {activeModule === 'dashboard' && (
              <div className="h-full flex flex-col">
                {/* Greeting */}
                <div className="mb-5">
                  <h1
                    className="text-[22px] font-extrabold tracking-tight"
                    style={{ color: '#1A2332' }}
                  >
                    {getGreeting(user.name)}
                  </h1>
                  <p className="text-gray-500 text-sm mt-0.5">{formatDate()}</p>
                </div>

                {/* Stat cards */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
                  {statCards.map((card, i) => {
                    const Icon = card.icon
                    const TrendIcon = card.trend === 'up' ? TrendingUp : Minus
                    const trendColor = card.trend === 'up' ? '#27AE60' : '#6B7A8D'
                    return (
                      <motion.div
                        key={card.label}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        onClick={() => setActiveModule(card.module)}
                        className="card p-5 hover:shadow-card-hover transition-all cursor-pointer group hover:-translate-y-0.5 hover:border-blue-200"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center"
                            style={{ background: card.bg }}
                          >
                            <Icon className="w-5 h-5" style={{ color: card.color }} />
                          </div>
                          <div className="flex items-center gap-1" style={{ color: trendColor }}>
                            <TrendIcon className="w-3.5 h-3.5" />
                          </div>
                        </div>
                        <p
                          className="text-2xl font-extrabold tracking-tight"
                          style={{ color: '#1A2332' }}
                        >
                          {card.value}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{card.label}</p>
                        <p className="text-[10px] mt-2 font-medium flex items-center gap-1 group-hover:gap-2 transition-all" style={{ color: card.color }}>
                          {card.change} <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </p>
                      </motion.div>
                    )
                  })}
                </div>

                {/* Module navigation strip */}
                <div className="grid grid-cols-4 md:grid-cols-8 gap-2 mb-5">
                  {NAV_ITEMS.filter(n => n.id !== 'dashboard' && canAccess(n.id)).map(nav => {
                    const Icon = nav.icon
                    return (
                      <button key={nav.id}
                        onClick={() => !nav.comingSoon && setActiveModule(nav.id)}
                        className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-gray-100 transition-all group
                          ${nav.comingSoon ? 'opacity-40 cursor-default' : 'hover:border-blue-200 hover:bg-blue-50 hover:-translate-y-0.5 cursor-pointer'}`}>
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-gray-100 group-hover:bg-blue-100 transition-colors">
                          <Icon className="w-4 h-4 text-gray-500 group-hover:text-blue-600 transition-colors" />
                        </div>
                        <span className="text-[10px] font-semibold text-gray-500 group-hover:text-blue-600 transition-colors leading-tight text-center">{nav.label}</span>
                        {nav.comingSoon && <span className="text-[8px] text-amber-500 font-bold">SOON</span>}
                      </button>
                    )
                  })}
                </div>

                {/* Quick actions + Activity */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 flex-1 min-h-0">
                  {/* Quick Actions */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35, duration: 0.4 }}
                    className="card p-5 flex flex-col"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-gray-800">Quick Actions</h3>
                      <Plus className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {QUICK_ACTIONS.filter(a => canAccess(a.module)).map((action) => {
                        const Icon = action.icon
                        return (
                          <button
                            key={action.label}
                            onClick={() => setActiveModule(action.module)}
                            className="flex flex-col items-center gap-2 p-3.5 rounded-xl border border-gray-100 hover:border-blue-200 hover:shadow-sm hover:-translate-y-0.5 transition-all text-center group cursor-pointer"
                          >
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                              style={{ background: action.bg }}
                            >
                              <Icon className="w-4 h-4" style={{ color: action.color }} />
                            </div>
                            <span className="text-[11px] font-semibold leading-tight" style={{ color: action.color }}>
                              {action.label}
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    {/* School info card */}
                    <div
                      className="mt-4 rounded-xl p-3.5"
                      style={{
                        background: 'linear-gradient(135deg, #1B4F72 0%, #145A32 100%)'
                      }}
                    >
                      <p className="text-white text-xs font-bold">{branding.school_name || 'Al-Rayan ERP'}</p>
                      <p className="text-blue-200 text-[10px] mt-0.5 leading-relaxed">
                        {branding.academic_year ? `Academic Year ${branding.academic_year}` : 'Academic Year 2025–2026'}
                        {branding.school_address && <><br />{branding.school_address}</>}
                      </p>
                      <div
                        className="inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full text-[9px] font-semibold"
                        style={{ background: 'rgba(212,172,13,0.25)', color: '#D4AC0D' }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                        System Healthy
                      </div>
                    </div>
                  </motion.div>

                  {/* Recent Activity */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.45, duration: 0.4 }}
                    className="xl:col-span-2 card p-5 flex flex-col"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-gray-800">Recent Activity</h3>
                      <button
                        className="text-xs font-semibold transition-colors"
                        style={{ color: '#1B4F72' }}
                      >
                        View all
                      </button>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                      {recentActivity.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <p className="text-gray-300 text-sm">No recent activity</p>
                        <p className="text-gray-300 text-xs mt-1">Activity will appear here as data is added</p>
                      </div>
                    ) : recentActivity.map((item, i) => (
                        <div
                          key={i}
                          onClick={() => setActiveModule(item.module)}
                          className="flex items-start gap-3 py-3 border-b border-gray-50 last:border-0 cursor-pointer hover:bg-gray-50 -mx-2 px-2 rounded-lg transition-colors group"
                        >
                          <div
                            className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                            style={{ background: item.dot }}
                          />
                          <p className="text-sm text-gray-700 flex-1 leading-snug group-hover:text-gray-900">{item.text}</p>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <span className="text-[11px] text-gray-400 whitespace-nowrap">{item.time}</span>
                            <ArrowRight className="w-3 h-3 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </div>
            )}

            {activeModule === 'students' && <StudentsPage />}
            {activeModule === 'staff' && <StaffPage />}
            {activeModule === 'attendance' && <AttendancePage />}
            {activeModule === 'classes' && <ClassesPage />}
            {activeModule === 'fees' && <FeesPage />}
            {activeModule === 'reports' && <ReportsPage />}
            {activeModule === 'calendar' && <CalendarPage />}
            {activeModule === 'exams' && <ExamsPage />}
            {activeModule === 'awards' && <AwardsPage />}
            {activeModule === 'salary' && <SalaryPage />}
            {activeModule === 'kiosk' && (
              <div className="flex flex-col items-center justify-center h-full gap-6">
                <div className="text-center">
                  <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4" style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
                    <ScanIcon className="w-10 h-10 text-white" />
                  </div>
                  <h2 className="text-2xl font-extrabold text-gray-800">Smart Attendance Gate</h2>
                  <p className="text-gray-500 text-sm mt-1 max-w-sm">Launch the fullscreen kiosk terminal for scanning student ID cards at the school entrance</p>
                </div>
                <button onClick={() => setKioskOpen(true)}
                  className="flex items-center gap-3 px-8 py-4 rounded-2xl text-white font-bold text-lg hover:opacity-90 transition-all shadow-lg"
                  style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
                  <ScanIcon className="w-6 h-6" /> Launch Kiosk Mode
                </button>
                <p className="text-xs text-gray-400">Connect a USB QR/Barcode scanner before launching</p>
              </div>
            )}
            {activeModule === 'settings' && <SettingsPanel isPage onClose={() => setActiveModule('dashboard')} onBrandingChange={loadBranding} />}
          </main>
        </div>
      </div>
      {kioskOpen && <AttendanceKiosk onExit={() => setKioskOpen(false)} />}
    </div>
  )
}
