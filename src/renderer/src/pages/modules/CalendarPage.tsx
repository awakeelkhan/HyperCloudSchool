import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Plus, CalendarDays } from 'lucide-react'

interface CalEvent {
  date: number
  month: number
  year: number
  title: string
  color: string
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

const SAMPLE_EVENTS: CalEvent[] = [
  { date: 3, month: new Date().getMonth(), year: new Date().getFullYear(), title: 'Parent-Teacher Meeting', color: '#3B82F6' },
  { date: 7, month: new Date().getMonth(), year: new Date().getFullYear(), title: 'Mid-Term Exams Begin', color: '#EF4444' },
  { date: 14, month: new Date().getMonth(), year: new Date().getFullYear(), title: 'Independence Day Holiday', color: '#10B981' },
  { date: 21, month: new Date().getMonth(), year: new Date().getFullYear(), title: 'Science Fair', color: '#F59E0B' },
  { date: 25, month: new Date().getMonth(), year: new Date().getFullYear(), title: 'Annual Sports Day', color: '#8B5CF6' },
  { date: 28, month: new Date().getMonth(), year: new Date().getFullYear(), title: 'Term End', color: '#EC4899' },
]

const EVENT_TYPES = [
  { label: 'Exams', color: '#EF4444' },
  { label: 'Holidays', color: '#10B981' },
  { label: 'Events', color: '#3B82F6' },
  { label: 'Meetings', color: '#F59E0B' },
]

export default function CalendarPage(): React.JSX.Element {
  const today = new Date()
  const [current, setCurrent] = useState({ month: today.getMonth(), year: today.getFullYear() })

  const firstDay = new Date(current.year, current.month, 1).getDay()
  const daysInMonth = new Date(current.year, current.month + 1, 0).getDate()

  const prev = () => setCurrent(c => c.month === 0 ? { month: 11, year: c.year - 1 } : { month: c.month - 1, year: c.year })
  const next = () => setCurrent(c => c.month === 11 ? { month: 0, year: c.year + 1 } : { month: c.month + 1, year: c.year })

  const monthEvents = SAMPLE_EVENTS.filter(e => e.month === current.month && e.year === current.year)
  const getEvents = (day: number) => monthEvents.filter(e => e.date === day)

  const upcomingEvents = [...SAMPLE_EVENTS]
    .filter(e => {
      const d = new Date(e.year, e.month, e.date)
      return d >= today
    })
    .sort((a, b) => new Date(a.year, a.month, a.date).getTime() - new Date(b.year, b.month, b.date).getTime())
    .slice(0, 6)

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ]

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: '#1A2332' }}>Academic Calendar</h1>
          <p className="text-gray-500 text-sm mt-0.5">Schedule events, holidays and important dates</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
          style={{ background: 'linear-gradient(135deg,#1B4F72,#2980B9)' }}>
          <Plus size={15} /> Add Event
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Calendar Grid */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="xl:col-span-3 card p-5">
          {/* Month nav */}
          <div className="flex items-center justify-between mb-5">
            <button onClick={prev} className="p-2 rounded-lg hover:bg-gray-100 transition-colors"><ChevronLeft size={16} /></button>
            <h2 className="text-base font-bold text-gray-800">{MONTHS[current.month]} {current.year}</h2>
            <button onClick={next} className="p-2 rounded-lg hover:bg-gray-100 transition-colors"><ChevronRight size={16} /></button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 mb-2">
            {DAYS.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-gray-400 py-1">{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              const isToday = day === today.getDate() && current.month === today.getMonth() && current.year === today.getFullYear()
              const events = day ? getEvents(day) : []
              return (
                <div key={i} className={`min-h-[70px] p-1.5 rounded-xl border transition-colors cursor-pointer
                  ${day ? 'hover:bg-blue-50 hover:border-blue-100' : ''}
                  ${isToday ? 'border-blue-300 bg-blue-50' : 'border-transparent'}`}>
                  {day && (
                    <>
                      <span className={`text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full
                        ${isToday ? 'bg-blue-600 text-white' : 'text-gray-700'}`}>
                        {day}
                      </span>
                      <div className="mt-0.5 space-y-0.5">
                        {events.slice(0, 2).map((e, j) => (
                          <div key={j} className="text-[9px] font-medium px-1 py-0.5 rounded truncate"
                            style={{ background: `${e.color}20`, color: e.color }}>
                            {e.title}
                          </div>
                        ))}
                        {events.length > 2 && (
                          <div className="text-[9px] text-gray-400">+{events.length - 2} more</div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100">
            {EVENT_TYPES.map(t => (
              <div key={t.label} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: t.color }} />
                <span className="text-xs text-gray-500">{t.label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Upcoming Events */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <CalendarDays size={15} className="text-blue-600" />
            <h3 className="text-sm font-bold text-gray-800">Upcoming Events</h3>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">No upcoming events</p>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((e, i) => {
                const d = new Date(e.year, e.month, e.date)
                const diffDays = Math.ceil((d.getTime() - today.getTime()) / 86400000)
                return (
                  <div key={i} className="flex gap-3 items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl flex flex-col items-center justify-center text-white text-[10px] font-bold"
                      style={{ background: e.color }}>
                      <span className="text-sm leading-none">{e.date}</span>
                      <span className="text-[9px] opacity-80">{MONTHS[e.month].slice(0,3)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-700 leading-snug">{e.title}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {diffDays === 0 ? 'Today' : diffDays === 1 ? 'Tomorrow' : `In ${diffDays} days`}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
