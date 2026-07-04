import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Award, Star, Trophy, Medal, TrendingUp, GraduationCap } from 'lucide-react'

interface Student { id: number; full_name: string; class_name?: string; admission_no?: string }

const AWARD_CATEGORIES = [
  { label: 'Honor Roll', icon: Star, color: '#D4AC0D', bg: 'rgba(212,172,13,0.1)', desc: 'Top academic performers' },
  { label: 'Most Improved', icon: TrendingUp, color: '#10B981', bg: 'rgba(16,185,129,0.1)', desc: 'Greatest progress this term' },
  { label: 'Perfect Attendance', icon: GraduationCap, color: '#3B82F6', bg: 'rgba(59,130,246,0.1)', desc: '100% attendance this month' },
  { label: 'Leadership Award', icon: Award, color: '#8B5CF6', bg: 'rgba(139,92,246,0.1)', desc: 'Outstanding leadership qualities' },
]

const RECENT_AWARDS = [
  { student: 'Zainab Khan', class: 'Class 9A', award: 'Honor Roll', date: 'June 2025', icon: Star, color: '#D4AC0D' },
  { student: 'Ahmad Nawaz', class: 'Class 10B', award: 'Perfect Attendance', date: 'June 2025', icon: GraduationCap, color: '#3B82F6' },
  { student: 'Sara Ahmed', class: 'Class 8A', award: 'Most Improved', date: 'May 2025', icon: TrendingUp, color: '#10B981' },
  { student: 'Bilal Hassan', class: 'Class 10A', award: 'Leadership Award', date: 'May 2025', icon: Award, color: '#8B5CF6' },
  { student: 'Fatima Malik', class: 'Class 7C', award: 'Honor Roll', date: 'April 2025', icon: Star, color: '#D4AC0D' },
  { student: 'Usman Ali', class: 'Class 9B', award: 'Perfect Attendance', date: 'April 2025', icon: GraduationCap, color: '#3B82F6' },
]

const HALL_OF_FAME = [
  { name: 'Zainab Khan', class: 'Class 9A', awards: 3, rank: 1 },
  { name: 'Ahmad Nawaz', class: 'Class 10B', awards: 2, rank: 2 },
  { name: 'Bilal Hassan', class: 'Class 10A', awards: 2, rank: 3 },
  { name: 'Fatima Malik', class: 'Class 7C', awards: 1, rank: 4 },
  { name: 'Sara Ahmed', class: 'Class 8A', awards: 1, rank: 5 },
]

const RANK_COLORS = ['#D4AC0D', '#9CA3AF', '#CD7F32', '#4B5563', '#4B5563']
const RANK_ICONS = [Trophy, Medal, Medal, Award, Award]

export default function AwardsPage(): React.JSX.Element {
  const [totalStudents, setTotalStudents] = useState(0)

  useEffect(() => {
    window.api.stats.overview().then(r => { if (r.success) setTotalStudents(r.data.students) })
  }, [])

  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Achievements & Awards</h1>
          <p className="text-gray-500 text-sm mt-0.5">Recognize and celebrate student excellence</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-all"
          style={{ background: 'linear-gradient(135deg,#D4AC0D,#B8960C)' }}>
          <Award size={15} /> Grant Award
        </button>
      </div>

      {/* Award categories */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {AWARD_CATEGORIES.map((c, i) => {
          const Icon = c.icon
          return (
            <motion.div key={c.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
              className="card p-5 cursor-pointer hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-3" style={{ background: c.bg }}>
                <Icon size={20} style={{ color: c.color }} />
              </div>
              <p className="text-sm font-bold text-gray-800">{c.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">{c.desc}</p>
            </motion.div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Hall of Fame */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Trophy size={16} style={{ color: '#D4AC0D' }} />
            <h3 className="text-sm font-bold text-gray-800">Hall of Fame</h3>
          </div>
          <div className="space-y-3">
            {HALL_OF_FAME.map((s, i) => {
              const RankIcon = RANK_ICONS[i]
              return (
                <div key={s.name} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: `${RANK_COLORS[i]}20` }}>
                    <RankIcon size={14} style={{ color: RANK_COLORS[i] }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{s.name}</p>
                    <p className="text-xs text-gray-400">{s.class}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star size={11} style={{ color: '#D4AC0D' }} />
                    <span className="text-xs font-bold text-gray-600">{s.awards}</span>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-400">Based on {totalStudents || '—'} enrolled students</p>
          </div>
        </motion.div>

        {/* Recent Awards */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="xl:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-800">Recent Awards</h3>
            <button className="text-xs font-semibold" style={{ color: '#1B4F72' }}>View all</button>
          </div>
          <div className="space-y-0">
            {RECENT_AWARDS.map((a, i) => {
              const Icon = a.icon
              return (
                <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.06 }}
                  className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${a.color}15` }}>
                    <Icon size={15} style={{ color: a.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800">{a.student}</p>
                    <p className="text-xs text-gray-400">{a.class}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-semibold" style={{ color: a.color }}>{a.award}</p>
                    <p className="text-[10px] text-gray-400">{a.date}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>
      </div>

      {/* Stats banner */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
        className="mt-4 rounded-2xl p-5 grid grid-cols-2 xl:grid-cols-4 gap-4"
        style={{ background: 'linear-gradient(135deg, #1B4F72 0%, #145A32 100%)' }}>
        {[
          { label: 'Total Awards Given', value: '24', icon: Award },
          { label: 'Students Recognized', value: '18', icon: Star },
          { label: 'This Month', value: '6', icon: Trophy },
          { label: 'Categories', value: '4', icon: Medal },
        ].map((s, i) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.12)' }}>
                <Icon size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xl font-extrabold text-white">{s.value}</p>
                <p className="text-blue-200 text-xs">{s.label}</p>
              </div>
            </div>
          )
        })}
      </motion.div>
    </div>
  )
}
