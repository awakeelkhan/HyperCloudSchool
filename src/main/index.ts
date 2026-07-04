import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { initDatabase, dbQueryOne, dbQueryAll, dbRun } from './db'
import Store from 'electron-store'

const store = new Store()

// ── Shared log-to-server helper ────────────────────────────────────────────
function sendLog(https: typeof import('https'), payload: Record<string, unknown>): void {
  ;(async () => {
    try {
      const os = require('os') as typeof import('os')
      const body = JSON.stringify({
        ...payload,
        hostname:   os.hostname(),
        platform:   os.platform(),
        os_release: os.release(),
        username:   os.userInfo().username,
        timestamp:  new Date().toISOString()
      })
      const LOG_URL = 'https://hypercloud.pk/hypercloudschool/log.php'
      const urlObj = new URL(LOG_URL)
      const req = https.request({
        hostname: urlObj.hostname,
        port: 443,
        path: urlObj.pathname,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
      }, (res) => { res.resume() })
      req.on('error', () => {})
      req.setTimeout(5000, () => { req.destroy() })
      req.write(body)
      req.end()
    } catch { /* never throw */ }
  })()
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: false,
    backgroundColor: '#F7F9FC',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.alrayan.erp')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  try {
    await initDatabase()
    console.log('[DB] Database initialized successfully')
  } catch (err) {
    console.error('[DB] INIT ERROR:', err)
  }
  registerIpcHandlers()
  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
}).catch((err) => {
  console.error('[APP] STARTUP ERROR:', err)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

function calcGrade(marks: number | null, total: number): string {
  if (marks === null || marks === undefined) return '—'
  const pct = (marks / total) * 100
  if (pct >= 90) return 'A+'
  if (pct >= 80) return 'A'
  if (pct >= 70) return 'B'
  if (pct >= 60) return 'C'
  if (pct >= 50) return 'D'
  if (pct >= 40) return 'E'
  return 'F'
}

function registerIpcHandlers(): void {
  ipcMain.handle('auth:login', async (_, { username, password }) => {
    try {
      const user = dbQueryOne<{ id: number; username: string; full_name: string; role: string; email: string }>(
        'SELECT id, username, full_name, role, email FROM users WHERE username = ? AND password = ? AND is_active = 1',
        [username, password]
      )
      if (user) {
        dbRun("UPDATE users SET last_login = datetime('now') WHERE id = ?", [user.id])
        const userData = { id: user.id, username: user.username, name: user.full_name, role: user.role, email: user.email }
        store.set('session.user', userData)
        store.set('session.loggedIn', true)
        return { success: true, user: userData }
      }
      return { success: false, error: 'Invalid username or password.' }
    } catch (err) {
      return { success: false, error: 'Database error. Please try again.' }
    }
  })

  ipcMain.handle('auth:logout', () => {
    store.delete('session')
    return { success: true }
  })

  ipcMain.handle('auth:session', () => {
    const loggedIn = store.get('session.loggedIn', false)
    const user = store.get('session.user', null)
    return { loggedIn, user }
  })

  ipcMain.handle('stats:overview', () => {
    try {
      const students = (dbQueryOne<{ c: number }>('SELECT COUNT(*) as c FROM students WHERE is_active = 1') ?? { c: 0 }).c
      const teachers = (dbQueryOne<{ c: number }>("SELECT COUNT(*) as c FROM staff WHERE role = 'teacher' AND is_active = 1") ?? { c: 0 }).c
      const classes = (dbQueryOne<{ c: number }>('SELECT COUNT(*) as c FROM classes WHERE is_active = 1') ?? { c: 0 }).c
      const feesRow = dbQueryOne<{ total: number }>(
        "SELECT COALESCE(SUM(amount), 0) as total FROM fee_payments WHERE strftime('%Y-%m', payment_date) = strftime('%Y-%m', 'now')"
      )
      return { success: true, data: { students, teachers, classes, feesThisMonth: feesRow?.total ?? 0, attendance: 94.2 } }
    } catch {
      return { success: false, data: { students: 0, teachers: 0, classes: 0, feesThisMonth: 0, attendance: 0 } }
    }
  })

  ipcMain.handle('students:list', (_, { page = 1, limit = 20, search = '', class_id = null, gender = '', status = 'active' } = {}) => {
    try {
      const offset = (page - 1) * limit
      const conditions: string[] = []
      const params: (string | number | null)[] = []

      if (status === 'active') { conditions.push('s.is_active = 1') }
      else if (status === 'inactive') { conditions.push('s.is_active = 0') }

      if (search) {
        const like = `%${search}%`
        conditions.push('(s.full_name LIKE ? OR s.admission_no LIKE ? OR s.father_name LIKE ? OR s.phone LIKE ?)')
        params.push(like, like, like, like)
      }
      if (class_id) { conditions.push('s.class_id = ?'); params.push(Number(class_id)) }
      if (gender) { conditions.push('s.gender = ?'); params.push(gender) }

      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
      const rows = dbQueryAll(
        `SELECT s.*, c.name as class_name FROM students s LEFT JOIN classes c ON s.class_id = c.id ${where} ORDER BY s.full_name ASC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      )
      const total = (dbQueryOne<{ c: number }>(
        `SELECT COUNT(*) as c FROM students s ${where}`, params
      ) ?? { c: 0 }).c

      return { success: true, data: rows, total, page, limit }
    } catch (err) {
      return { success: false, data: [], total: 0 }
    }
  })

  ipcMain.handle('students:add', (_, data: Record<string, string | number | null>) => {
    try {
      const existing = dbQueryOne('SELECT id FROM students WHERE admission_no = ?', [data.admission_no as string])
      if (existing) return { success: false, error: 'Admission number already exists.' }
      const admissionDate = (data.admission_date as string) || new Date().toISOString().split('T')[0]
      dbRun(
        `INSERT INTO students (admission_no, full_name, father_name, mother_name, class_id, section, roll_no, date_of_birth, gender, phone, guardian_phone, address, admission_date, monthly_fee, blood_group, emergency_contact, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [data.admission_no, data.full_name, data.father_name, data.mother_name, data.class_id, data.section, data.roll_no, data.date_of_birth, data.gender, data.phone, data.guardian_phone, data.address, admissionDate, data.monthly_fee ?? 0, data.blood_group ?? null, data.emergency_contact ?? null, data.notes ?? null] as (string | number | null)[]
      )
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('students:edit', (_, id: number, data: Record<string, string | number | null>) => {
    try {
      dbRun(
        `UPDATE students SET full_name=?, father_name=?, mother_name=?, class_id=?, section=?, roll_no=?, date_of_birth=?, gender=?, phone=?, guardian_phone=?, address=?, admission_date=?, left_date=?, monthly_fee=?, blood_group=?, emergency_contact=?, notes=? WHERE id=?`,
        [data.full_name, data.father_name, data.mother_name, data.class_id, data.section, data.roll_no, data.date_of_birth, data.gender, data.phone, data.guardian_phone, data.address, data.admission_date ?? null, data.left_date ?? null, data.monthly_fee ?? 0, data.blood_group ?? null, data.emergency_contact ?? null, data.notes ?? null, id] as (string | number | null)[]
      )
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('students:getById', (_, id: number) => {
    try {
      const student = dbQueryOne<Record<string, unknown>>(
        `SELECT s.*, c.name as class_name, c.section as class_section, c.academic_year,
          t.full_name as teacher_name, t.phone as teacher_phone, t.subject as teacher_subject
         FROM students s
         LEFT JOIN classes c ON s.class_id = c.id
         LEFT JOIN staff t ON c.class_teacher = t.id
         WHERE s.id = ?`, [id]
      )
      if (!student) return { success: false, error: 'Student not found' }

      const fees = dbQueryAll<Record<string, unknown>>(
        `SELECT * FROM fee_payments WHERE student_id = ? ORDER BY year DESC, CAST(month AS INTEGER) DESC`, [id]
      )

      // Overall attendance stats
      const attendanceStats = dbQueryOne<Record<string, unknown>>(
        `SELECT COUNT(*) as total, SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present FROM attendance WHERE student_id = ?`, [id]
      )
      const totalDays = Number(attendanceStats?.total ?? 0)
      const presentDays = Number(attendanceStats?.present ?? 0)
      const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0

      // Monthly attendance breakdown (last 6 months)
      const monthlyAttendance = dbQueryAll<Record<string, unknown>>(
        `SELECT strftime('%Y-%m', date) as month,
          COUNT(*) as total,
          SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present
         FROM attendance WHERE student_id = ?
         GROUP BY strftime('%Y-%m', date)
         ORDER BY month DESC LIMIT 6`, [id]
      )

      // Classmates count
      const classmatesRow = dbQueryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM students WHERE class_id = ? AND is_active = 1 AND id != ?`,
        [student.class_id as number, id]
      )
      const classmates = classmatesRow?.count ?? 0

      // Fee summary by year
      const feeByYear = dbQueryAll<Record<string, unknown>>(
        `SELECT year, SUM(amount) as total, COUNT(*) as payments FROM fee_payments WHERE student_id = ? GROUP BY year ORDER BY year DESC`, [id]
      )

      return {
        success: true,
        data: {
          ...student, fees, feeByYear, classmates, monthlyAttendance,
          attendanceStats: { total: totalDays, present: presentDays, rate: attendanceRate }
        }
      }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('students:updateStatus', (_, id: number, status: number, leftDate: string | null) => {
    try {
      dbRun('UPDATE students SET is_active = ?, left_date = ? WHERE id = ?', [status, leftDate, id])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('students:delete', (_, id: number) => {
    try {
      dbRun('UPDATE students SET is_active = 0 WHERE id = ?', [id])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('staff:getById', (_, id: number) => {
    try {
      const staff = dbQueryOne<Record<string, unknown>>('SELECT * FROM staff WHERE id = ?', [id])
      if (!staff) return { success: false, error: 'Staff not found' }

      const classes = dbQueryAll<Record<string, unknown>>(
        `SELECT c.*, (SELECT COUNT(*) FROM students WHERE class_id = c.id AND is_active=1) as student_count
         FROM classes c WHERE c.class_teacher = ? AND c.is_active = 1`, [id]
      )

      // Total students under this teacher across all classes
      const studentCountRow = dbQueryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM students s JOIN classes c ON s.class_id = c.id WHERE c.class_teacher = ? AND s.is_active = 1`, [id]
      )
      const totalStudents = studentCountRow?.count ?? 0

      // Attendance sessions marked (dates teacher's classes had attendance recorded)
      const attendanceSessions = dbQueryOne<{ count: number }>(
        `SELECT COUNT(DISTINCT date) as count FROM attendance a JOIN classes c ON a.class_id = c.id WHERE c.class_teacher = ?`, [id]
      )
      const sessionCount = attendanceSessions?.count ?? 0

      // Monthly attendance summary for teacher's classes (last 3 months)
      const attendanceSummary = dbQueryAll<Record<string, unknown>>(
        `SELECT strftime('%Y-%m', a.date) as month,
          COUNT(*) as total,
          SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END) as present
         FROM attendance a JOIN classes c ON a.class_id = c.id
         WHERE c.class_teacher = ?
         GROUP BY strftime('%Y-%m', a.date)
         ORDER BY month DESC LIMIT 3`, [id]
      )

      return { success: true, data: { ...staff, classes, totalStudents, sessionCount, attendanceSummary } }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('staff:list', (_, { search = '' } = {}) => {
    try {
      let rows
      if (search) {
        const like = `%${search}%`
        rows = dbQueryAll(`SELECT * FROM staff WHERE is_active = 1 AND (full_name LIKE ? OR employee_id LIKE ? OR subject LIKE ? OR designation LIKE ?) ORDER BY full_name`, [like, like, like, like])
      } else {
        rows = dbQueryAll(`SELECT * FROM staff WHERE is_active = 1 ORDER BY full_name`)
      }
      return { success: true, data: rows }
    } catch (err) {
      return { success: false, data: [], error: String(err) }
    }
  })

  ipcMain.handle('staff:add', (_, data: Record<string, string | number | null>) => {
    try {
      const existing = dbQueryOne('SELECT id FROM staff WHERE employee_id = ?', [data.employee_id as string])
      if (existing) return { success: false, error: 'Employee ID already exists.' }
      dbRun(
        `INSERT INTO staff (employee_id, full_name, role, designation, subject, phone, email, cnic, joining_date, salary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [data.employee_id, data.full_name, data.role, data.designation, data.subject, data.phone, data.email, data.cnic, data.joining_date, data.salary] as (string | number | null)[]
      )
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('staff:edit', (_, id: number, data: Record<string, string | number | null>) => {
    try {
      dbRun(
        `UPDATE staff SET full_name=?, role=?, designation=?, subject=?, phone=?, email=?, cnic=?, joining_date=?, salary=?, address=?, blood_group=?, notes=? WHERE id=?`,
        [data.full_name, data.role, data.designation, data.subject, data.phone, data.email, data.cnic, data.joining_date, data.salary ?? 0, data.address ?? null, data.blood_group ?? null, data.notes ?? null, id] as (string | number | null)[]
      )
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('staff:delete', (_, id: number) => {
    try {
      dbRun('UPDATE staff SET is_active = 0 WHERE id = ?', [id])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('classes:list', () => {
    try {
      const rows = dbQueryAll(`SELECT c.*, s.full_name as teacher_name FROM classes c LEFT JOIN staff s ON c.class_teacher = s.id WHERE c.is_active = 1 ORDER BY c.id`)
      return { success: true, data: rows }
    } catch (err) {
      return { success: false, data: [], error: String(err) }
    }
  })

  ipcMain.handle('classes:getWithStudents', (_, classId: number) => {
    try {
      // Core class + teacher info
      const cls = dbQueryOne<Record<string, unknown>>(
        `SELECT c.*, s.full_name as teacher_name, s.subject as teacher_subject,
          s.phone as teacher_phone, s.email as teacher_email, s.designation as teacher_designation,
          s.joining_date as teacher_joining, s.employee_id as teacher_emp_id,
          s.address as teacher_address, s.blood_group as teacher_blood_group, s.id as teacher_id
        FROM classes c LEFT JOIN staff s ON c.class_teacher = s.id WHERE c.id = ?`, [classId]
      )
      if (!cls) return { success: false, error: 'Class not found' }

      // Active students with fee + attendance stats
      const students = dbQueryAll<Record<string, unknown>>(
        `SELECT s.id, s.admission_no, s.full_name, s.father_name, s.mother_name,
            s.roll_no, s.gender, s.phone, s.date_of_birth, s.blood_group,
            s.admission_date, s.monthly_fee, s.is_active, s.address,
            COALESCE(att.total,0) as att_total,
            COALESCE(att.present,0) as att_present,
            COALESCE(fee.total_paid,0) as total_paid,
            COALESCE(fee.payment_count,0) as payment_count
          FROM students s
          LEFT JOIN (
            SELECT student_id,
              COUNT(*) as total,
              SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present
            FROM attendance GROUP BY student_id
          ) att ON att.student_id = s.id
          LEFT JOIN (
            SELECT student_id, SUM(amount) as total_paid, COUNT(*) as payment_count
            FROM fee_payments GROUP BY student_id
          ) fee ON fee.student_id = s.id
          WHERE s.class_id = ? AND s.is_active = 1
          ORDER BY CAST(s.roll_no AS INTEGER), s.full_name`, [classId]
      )

      // Alumni — students who were in this class but have left
      const alumni = dbQueryAll<Record<string, unknown>>(
        `SELECT id, admission_no, full_name, father_name, roll_no, gender,
            admission_date, left_date, is_active
          FROM students WHERE class_id = ? AND is_active = 0
          ORDER BY left_date DESC`, [classId]
      )

      // Fee summary for class
      const feeStats = dbQueryOne<Record<string, number>>(
        `SELECT
          COALESCE(SUM(s.monthly_fee),0) as monthly_expected,
          COALESCE((SELECT SUM(fp.amount) FROM fee_payments fp JOIN students st ON fp.student_id=st.id WHERE st.class_id=? AND strftime('%Y-%m',fp.payment_date)=strftime('%Y-%m','now')),0) as collected_this_month
        FROM students s WHERE s.class_id=? AND s.is_active=1`, [classId, classId]
      )

      // Attendance summary last 30 days
      const attendanceDays = dbQueryAll<Record<string, unknown>>(
        `SELECT date,
          COUNT(*) as total,
          SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present,
          SUM(CASE WHEN status='absent' THEN 1 ELSE 0 END) as absent
        FROM attendance WHERE class_id=?
        AND date >= date('now','-30 days')
        GROUP BY date ORDER BY date DESC`, [classId]
      )

      // Gender breakdown
      const genderBreakdown = dbQueryAll<Record<string, unknown>>(
        `SELECT gender, COUNT(*) as count FROM students WHERE class_id=? AND is_active=1 GROUP BY gender`, [classId]
      )

      const maleCount = (genderBreakdown.find(g => g.gender === 'male') as Record<string,number> | undefined)?.count ?? 0
      const femaleCount = (genderBreakdown.find(g => g.gender === 'female') as Record<string,number> | undefined)?.count ?? 0

      return {
        success: true,
        data: {
          ...cls, students, studentCount: students.length,
          alumni, alumniCount: alumni.length,
          feeStats, attendanceDays,
          maleCount, femaleCount
        }
      }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('classes:add', (_, data: Record<string, string | number | null>) => {
    try {
      dbRun(`INSERT INTO classes (name, section, class_teacher, academic_year) VALUES (?, ?, ?, ?)`, [data.name, data.section, data.class_teacher, data.academic_year] as (string | number | null)[])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('classes:updateTeacher', (_, classId: number, teacherId: number | null) => {
    try {
      dbRun(`UPDATE classes SET class_teacher = ? WHERE id = ?`, [teacherId, classId])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('attendance:getByClassDate', (_, classId: number, date: string) => {
    try {
      const students = dbQueryAll(
        `SELECT s.id, s.full_name, s.roll_no, s.admission_no, a.status FROM students s LEFT JOIN attendance a ON a.student_id = s.id AND a.date = ? WHERE s.class_id = ? AND s.is_active = 1 ORDER BY s.roll_no, s.full_name`,
        [date, classId]
      )
      return { success: true, data: students }
    } catch (err) {
      return { success: false, data: [], error: String(err) }
    }
  })

  ipcMain.handle('attendance:markBulk', (_, classId: number, date: string, records: { studentId: number; status: string }[]) => {
    try {
      for (const r of records) {
        dbRun(
          `INSERT INTO attendance (student_id, class_id, date, status) VALUES (?, ?, ?, ?) ON CONFLICT(student_id, date) DO UPDATE SET status = excluded.status`,
          [r.studentId, classId, date, r.status]
        )
      }
      return { success: true, count: records.length }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('attendance:summary', (_, classId: number, month: string) => {
    try {
      const rows = dbQueryAll(
        `SELECT date, COUNT(*) as total, SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present FROM attendance WHERE class_id=? AND strftime('%Y-%m', date)=? GROUP BY date ORDER BY date DESC`,
        [classId, month]
      )
      return { success: true, data: rows }
    } catch (err) {
      return { success: false, data: [], error: String(err) }
    }
  })

  ipcMain.handle('fees:collect', (_, data: Record<string, string | number | null>) => {
    try {
      const receiptNo = `RCP-${Date.now()}`
      dbRun(
        `INSERT INTO fee_payments (student_id, amount, month, year, payment_method, receipt_no, remarks) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [data.student_id, data.amount, data.month, data.year, data.payment_method ?? 'cash', receiptNo, data.remarks] as (string | number | null)[]
      )
      return { success: true, receipt_no: receiptNo }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('fees:listPayments', (_, { studentId = null, limit = 50 } = {}) => {
    try {
      let rows
      if (studentId) {
        rows = dbQueryAll(
          `SELECT fp.*, s.full_name, s.admission_no FROM fee_payments fp JOIN students s ON fp.student_id = s.id WHERE fp.student_id = ? ORDER BY fp.created_at DESC LIMIT ?`,
          [studentId, limit]
        )
      } else {
        rows = dbQueryAll(
          `SELECT fp.*, s.full_name, s.admission_no FROM fee_payments fp JOIN students s ON fp.student_id = s.id ORDER BY fp.created_at DESC LIMIT ?`,
          [limit]
        )
      }
      return { success: true, data: rows }
    } catch (err) {
      return { success: false, data: [], error: String(err) }
    }
  })

  ipcMain.handle('settings:getBranding', () => {
    try {
      const keys = ['school_name', 'school_short_name', 'school_subtitle', 'school_logo_initials', 'school_address', 'academic_year']
      const result: Record<string, string> = {}
      for (const k of keys) {
        const row = dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', [k])
        result[k] = row?.value ?? ''
      }
      return { success: true, data: result }
    } catch {
      return { success: false, data: {} }
    }
  })

  ipcMain.handle('settings:saveGeneral', (_, data: Record<string, string>) => {
    try {
      const allowed = ['school_name', 'school_short_name', 'school_subtitle', 'school_logo_initials', 'school_address', 'academic_year']
      for (const key of allowed) {
        if (data[key] !== undefined) {
          dbRun("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')", [key, data[key]])
        }
      }
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('users:list', () => {
    try {
      const rows = dbQueryAll('SELECT id, username, full_name, role, email, is_active, created_at, last_login FROM users WHERE is_active = 1 ORDER BY id')
      return { success: true, data: rows }
    } catch (err) {
      return { success: false, data: [], error: String(err) }
    }
  })

  ipcMain.handle('users:add', (_, data: Record<string, string>) => {
    try {
      const existing = dbQueryOne('SELECT id FROM users WHERE username = ?', [data.username])
      if (existing) return { success: false, error: 'Username already exists.' }
      dbRun(
        'INSERT INTO users (username, password, full_name, role, email) VALUES (?, ?, ?, ?, ?)',
        [data.username, data.password, data.full_name, data.role ?? 'admin', data.email ?? '']
      )
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('users:edit', (_, id: number, data: Record<string, string>) => {
    try {
      dbRun('UPDATE users SET full_name=?, role=?, email=? WHERE id=?', [data.full_name, data.role, data.email ?? '', id])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('users:changePassword', (_, id: number, newPassword: string) => {
    try {
      dbRun('UPDATE users SET password=? WHERE id=?', [newPassword, id])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('users:delete', (_, id: number) => {
    try {
      dbRun('UPDATE users SET is_active=0 WHERE id=?', [id])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('settings:get', (_, key: string) => {
    try {
      const row = dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key])
      return row?.value ?? null
    } catch {
      return null
    }
  })

  ipcMain.handle('settings:set', (_, key: string, value: string) => {
    try {
      dbRun("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')", [key, value])
      return { success: true }
    } catch {
      return { success: false }
    }
  })

  ipcMain.handle('activation:status', () => {
    try {
      const get = (k: string) => dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', [k])?.value ?? ''
      const status    = get('activation_status')
      const keyVal    = get('activation_key')
      const expiry    = get('activation_expiry')
      const school    = get('activation_school')
      const plan      = get('activation_plan')
      const contact   = get('activation_contact')
      const trialStart = get('activation_trial_start')
      const trialDays = parseInt(get('activation_trial_days') || '30', 10)

      if (status === 'activated') {
        // Check if license has expired since last activation
        const today = new Date().toISOString().split('T')[0]
        if (expiry && expiry < today) {
          // Log expiry event once (only if not already logged)
          const alreadyLogged = get('activation_expiry_logged')
          if (alreadyLogged !== expiry) {
            const https = require('https') as typeof import('https')
            sendLog(https, {
              event:       'expiry',
              key:         keyVal,
              school,
              contact,
              plan,
              expiry,
              app_version: app.getVersion()
            })
            dbRun("INSERT INTO settings (key, value) VALUES ('activation_expiry_logged', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')", [expiry])
          }
          return { status: 'expired', daysLeft: 0, key: keyVal, school, plan, contact, expiry, message: `License expired on ${expiry}` }
        }
        const daysLeft = expiry
          ? Math.max(0, Math.ceil((new Date(expiry).getTime() - Date.now()) / 86400000))
          : null
        return { status: 'activated', daysLeft, key: keyVal, school, plan, contact, expiry }
      }

      if (trialStart) {
        const start = new Date(trialStart)
        const daysUsed = Math.floor((Date.now() - start.getTime()) / 86400000)
        const daysLeft = trialDays - daysUsed
        if (daysLeft > 0) return { status: 'trial', daysLeft, key: '' }
      }
      return { status: 'expired', daysLeft: 0, key: '' }
    } catch {
      return { status: 'trial', daysLeft: 30, key: '' }
    }
  })

  ipcMain.handle('activation:reset', () => {
    try {
      const keys = [
        'activation_status', 'activation_key', 'activation_school', 'activation_contact',
        'activation_expiry', 'activation_plan', 'activation_city', 'activation_expiry_logged',
        'activation_trial_start', 'activation_trial_days'
      ]
      for (const k of keys) {
        dbRun('DELETE FROM settings WHERE key = ?', [k])
      }
      return { success: true }
    } catch {
      return { success: false }
    }
  })

  ipcMain.handle('activation:activate', async (_, key: string) => {
    const normalized = key.trim().toUpperCase()
    const pattern = /^ALRY-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/
    if (!pattern.test(normalized)) {
      return { success: false, message: 'Invalid license key format. Expected: ALRY-XXXX-XXXX-XXXX' }
    }

    // ── Online license check ──────────────────────────────────────────────
    const LICENSE_URL = 'https://hypercloud.pk/hypercloudschool/licenses.json'
    try {
      const https = require('https') as typeof import('https')
      const http  = require('http')  as typeof import('http')
      const fetch = (url: string): Promise<string> => new Promise((resolve, reject) => {
        const lib = url.startsWith('https') ? https : http
        lib.get(url, (res) => {
          let data = ''
          res.on('data', (chunk: Buffer) => { data += chunk.toString() })
          res.on('end', () => resolve(data))
        }).on('error', reject)
      })

      const raw = await Promise.race([
        fetch(LICENSE_URL),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000))
      ]) as string

      const json = JSON.parse(raw) as {
        keys: Record<string, {
          school: string
          contact: string
          city?: string
          expiry: string
          plan: string
        }>
      }

      const entry = json.keys?.[normalized]

      if (!entry) {
        return { success: false, message: 'License key not found. Please contact HyperCloud.pk · 03139986357' }
      }

      // Check expiry
      const today = new Date().toISOString().split('T')[0]
      if (entry.expiry && entry.expiry < today) {
        return {
          success: false,
          message: `License expired on ${entry.expiry}. Please renew at HyperCloud.pk`
        }
      }

      // All good — save locally
      const save = (k: string, v: string) => dbRun(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
        [k, v]
      )
      save('activation_key',     normalized)
      save('activation_status',  'activated')
      save('activation_school',  entry.school)
      save('activation_contact', entry.contact)
      save('activation_expiry',  entry.expiry)
      save('activation_plan',    entry.plan)
      if (entry.city) save('activation_city', entry.city)

      // ── Fire-and-forget: POST activation log to server ───────────────────
      sendLog(https, {
        event:       'activation',
        key:         normalized,
        school:      entry.school,
        contact:     entry.contact,
        city:        entry.city ?? '',
        plan:        entry.plan,
        expiry:      entry.expiry,
        app_version: app.getVersion()
      })

      return {
        success: true,
        message: `Activated for ${entry.school} · Valid until ${entry.expiry}`
      }

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      // Network offline or timeout — reject, do NOT allow offline bypass
      if (msg === 'timeout' || msg.includes('ENOTFOUND') || msg.includes('ECONNREFUSED') || msg.includes('network')) {
        return {
          success: false,
          message: 'Cannot reach license server. Please check your internet connection and try again.'
        }
      }
      return { success: false, message: `Activation error: ${msg}` }
    }
  })

  ipcMain.handle('activation:startTrial', () => {
    try {
      const today = new Date().toISOString().split('T')[0]
      dbRun("INSERT INTO settings (key, value) VALUES ('activation_trial_start', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')", [today])
      dbRun("INSERT INTO settings (key, value) VALUES ('activation_status', 'trial') ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')")
      return { success: true }
    } catch {
      return { success: false }
    }
  })

  ipcMain.handle('splash:config', () => {
    try {
      const enabled = dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['splash_enabled'])
      const duration = dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['splash_duration'])
      const tagline = dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['splash_tagline'])
      const schoolName = dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['school_name'])
      return {
        enabled: enabled?.value !== 'false',
        duration: parseInt(duration?.value ?? '3', 10),
        tagline: tagline?.value ?? 'Excellence in Education',
        schoolName: schoolName?.value ?? 'Al-Rayan ERP'
      }
    } catch {
      return { enabled: true, duration: 3, tagline: 'Excellence in Education', schoolName: 'Al-Rayan ERP' }
    }
  })

  ipcMain.handle('splash:setConfig', (_, config: { enabled: boolean; duration: number; tagline: string }) => {
    try {
      dbRun("INSERT INTO settings (key, value) VALUES ('splash_enabled', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')", [config.enabled ? 'true' : 'false'])
      dbRun("INSERT INTO settings (key, value) VALUES ('splash_duration', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')", [String(config.duration)])
      dbRun("INSERT INTO settings (key, value) VALUES ('splash_tagline', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')", [config.tagline])
      return { success: true }
    } catch {
      return { success: false }
    }
  })

  // ── Attendance Kiosk ─────────────────────────────────────────────────────
  ipcMain.handle('kiosk:scan', (_, admissionNo: string) => {
    try {
      const student = dbQueryOne<Record<string, unknown>>(
        `SELECT s.id, s.admission_no, s.full_name, s.father_name, s.gender, s.blood_group,
                s.phone, s.guardian_phone, s.class_id, s.monthly_fee,
                c.name as class_name, c.section as class_section
         FROM students s
         LEFT JOIN classes c ON s.class_id = c.id
         WHERE s.admission_no = ? AND s.is_active = 1`, [admissionNo.trim()]
      )
      if (!student) return { success: false, error: `Student "${admissionNo}" not found or inactive.` }

      const today = new Date().toISOString().split('T')[0]
      const existing = dbQueryOne<{ status: string }>(
        'SELECT status FROM attendance WHERE student_id = ? AND date = ?', [student.id as number, today]
      )

      if (existing) {
        return { success: true, already: true, student, status: existing.status, time: new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' }) }
      }

      const hour = new Date().getHours()
      const status = hour >= 9 ? 'late' : 'present'

      dbRun(
        `INSERT INTO attendance (student_id, class_id, date, status) VALUES (?, ?, ?, ?)`,
        [student.id as number, student.class_id as number ?? 0, today, status] as (string | number | null)[]
      )

      return {
        success: true, already: false, student, status,
        time: new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })
      }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('kiosk:todayLog', () => {
    try {
      const today = new Date().toISOString().split('T')[0]
      const rows = dbQueryAll(
        `SELECT a.id, a.student_id, a.status, a.created_at,
                s.full_name, s.admission_no, s.class_id,
                c.name as class_name, c.section as class_section
         FROM attendance a
         JOIN students s ON a.student_id = s.id
         LEFT JOIN classes c ON s.class_id = c.id
         WHERE a.date = ?
         ORDER BY a.created_at DESC LIMIT 100`, [today]
      )
      const total = dbQueryOne<{ c: number }>('SELECT COUNT(*) as c FROM students WHERE is_active = 1')?.c ?? 0
      const present = rows.filter(r => r.status === 'present' || r.status === 'late').length
      return { success: true, data: rows, total, present }
    } catch (err) {
      return { success: false, data: [], total: 0, present: 0, error: String(err) }
    }
  })

  ipcMain.handle('kiosk:getIdCardData', (_, studentId: number) => {
    try {
      const student = dbQueryOne<Record<string, unknown>>(
        `SELECT s.id, s.admission_no, s.full_name, s.father_name, s.mother_name,
                s.gender, s.blood_group, s.phone, s.guardian_phone, s.emergency_contact,
                s.date_of_birth, s.address, s.admission_date, s.monthly_fee, s.roll_no,
                c.name as class_name, c.section as class_section, c.academic_year
         FROM students s
         LEFT JOIN classes c ON s.class_id = c.id
         WHERE s.id = ?`, [studentId]
      )
      if (!student) return { success: false, error: 'Student not found' }

      const branding = {
        name: dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['school_name'])?.value ?? 'Al-Rayan School',
        address: dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['school_address'])?.value ?? '',
        phone: dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['school_phone'])?.value ?? '',
        initials: dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['school_logo_initials'])?.value ?? 'AR',
      }

      return { success: true, student, branding }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  // ── Examinations ─────────────────────────────────────────────────────────
  ipcMain.handle('exams:list', (_, params: { class_id?: number | null; status?: string; academic_year?: string } = {}) => {
    try {
      let sql = `SELECT e.*, c.name as class_name, c.section as class_section,
          s.full_name as examiner_name,
          (SELECT COUNT(*) FROM exam_results er WHERE er.exam_id = e.id AND er.marks_obtained IS NOT NULL) as results_entered,
          (SELECT COUNT(*) FROM students st WHERE st.class_id = e.class_id AND st.is_active = 1) as class_size
        FROM exams e
        LEFT JOIN classes c ON e.class_id = c.id
        LEFT JOIN staff s ON e.examiner_id = s.id
        WHERE 1=1`
      const p: (string | number | null)[] = []
      if (params.class_id) { sql += ' AND e.class_id = ?'; p.push(params.class_id) }
      if (params.status && params.status !== 'all') { sql += ' AND e.status = ?'; p.push(params.status) }
      if (params.academic_year) { sql += ' AND e.academic_year = ?'; p.push(params.academic_year) }
      sql += ' ORDER BY e.exam_date DESC, e.created_at DESC'
      const rows = dbQueryAll(sql, p)
      return { success: true, data: rows }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('exams:getById', (_, id: number) => {
    try {
      const exam = dbQueryOne<Record<string, unknown>>(
        `SELECT e.*, c.name as class_name, c.section as class_section, s.full_name as examiner_name
         FROM exams e
         LEFT JOIN classes c ON e.class_id = c.id
         LEFT JOIN staff s ON e.examiner_id = s.id
         WHERE e.id = ?`, [id]
      )
      if (!exam) return { success: false, error: 'Exam not found' }

      const results = dbQueryAll<Record<string, unknown>>(
        `SELECT er.*, st.full_name, st.admission_no, st.roll_no, st.father_name
         FROM exam_results er
         JOIN students st ON er.student_id = st.id
         WHERE er.exam_id = ?
         ORDER BY CAST(st.roll_no AS INTEGER), st.full_name`, [id]
      )

      const stats = {
        total: results.length,
        appeared: results.filter(r => !r.is_absent).length,
        absent: results.filter(r => r.is_absent).length,
        passed: results.filter(r => !r.is_absent && r.marks_obtained !== null && Number(r.marks_obtained) >= Number(exam.passing_marks)).length,
        highest: results.length ? Math.max(...results.filter(r => r.marks_obtained !== null).map(r => Number(r.marks_obtained))) : 0,
        lowest: results.length ? Math.min(...results.filter(r => r.marks_obtained !== null).map(r => Number(r.marks_obtained))) : 0,
        average: results.length ? results.filter(r => r.marks_obtained !== null).reduce((s, r) => s + Number(r.marks_obtained), 0) / results.filter(r => r.marks_obtained !== null).length : 0,
      }

      return { success: true, data: { ...exam, results, stats } }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('exams:schedule', (_, data: Record<string, unknown>) => {
    try {
      dbRun(
        `INSERT INTO exams (title, exam_type, class_id, subject, exam_date, start_time, duration_min,
         total_marks, passing_marks, academic_year, term, status, venue, examiner_id, notes, created_by)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [data.title, data.exam_type ?? 'midterm', data.class_id ?? null, data.subject,
         data.exam_date, data.start_time ?? null, data.duration_min ?? 120,
         data.total_marks ?? 100, data.passing_marks ?? 40, data.academic_year ?? null,
         data.term ?? null, 'scheduled', data.venue ?? null, data.examiner_id ?? null,
         data.notes ?? null, data.created_by ?? null] as (string | number | null)[]
      )
      const last = dbQueryOne<{ id: number }>('SELECT last_insert_rowid() as id')
      return { success: true, id: last?.id }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('exams:updateStatus', (_, id: number, status: string) => {
    try {
      dbRun('UPDATE exams SET status = ? WHERE id = ?', [status, id])
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('exams:delete', (_, id: number) => {
    try {
      dbRun('DELETE FROM exam_results WHERE exam_id = ?', [id])
      dbRun('DELETE FROM exams WHERE id = ?', [id])
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('exams:saveResults', (_, examId: number, results: { student_id: number; marks_obtained: number | null; is_absent: boolean; remarks?: string }[]) => {
    try {
      const exam = dbQueryOne<{ total_marks: number; passing_marks: number }>('SELECT total_marks, passing_marks FROM exams WHERE id = ?', [examId])
      if (!exam) return { success: false, error: 'Exam not found' }

      for (const r of results) {
        const grade = r.is_absent ? null : calcGrade(r.marks_obtained, exam.total_marks)
        dbRun(
          `INSERT INTO exam_results (exam_id, student_id, marks_obtained, grade, remarks, is_absent)
           VALUES (?,?,?,?,?,?)
           ON CONFLICT(exam_id, student_id) DO UPDATE SET
             marks_obtained=excluded.marks_obtained, grade=excluded.grade,
             remarks=excluded.remarks, is_absent=excluded.is_absent`,
          [examId, r.student_id, r.is_absent ? null : r.marks_obtained,
           grade, r.remarks ?? null, r.is_absent ? 1 : 0] as (string | number | null)[]
        )
      }
      dbRun("UPDATE exams SET status = 'completed' WHERE id = ?", [examId])
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('exams:getStudentResults', (_, studentId: number) => {
    try {
      const rows = dbQueryAll<Record<string, unknown>>(
        `SELECT er.*, e.title, e.subject, e.exam_type, e.exam_date, e.total_marks, e.passing_marks, e.term, e.academic_year,
                c.name as class_name, c.section as class_section
         FROM exam_results er
         JOIN exams e ON er.exam_id = e.id
         LEFT JOIN classes c ON e.class_id = c.id
         WHERE er.student_id = ?
         ORDER BY e.exam_date DESC`, [studentId]
      )
      return { success: true, data: rows }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('exams:classResultSummary', (_, classId: number, academicYear: string) => {
    try {
      const exams = dbQueryAll<Record<string, unknown>>(
        `SELECT e.id, e.title, e.subject, e.exam_type, e.exam_date, e.total_marks, e.term,
                COUNT(er.id) as results_count,
                AVG(CASE WHEN er.is_absent=0 AND er.marks_obtained IS NOT NULL THEN er.marks_obtained END) as avg_marks,
                MAX(er.marks_obtained) as highest,
                MIN(CASE WHEN er.is_absent=0 THEN er.marks_obtained END) as lowest,
                SUM(CASE WHEN er.is_absent=1 THEN 1 ELSE 0 END) as absent_count
         FROM exams e
         LEFT JOIN exam_results er ON er.exam_id = e.id
         WHERE e.class_id = ? AND e.academic_year = ?
         GROUP BY e.id
         ORDER BY e.exam_date DESC`, [classId, academicYear]
      )
      return { success: true, data: exams }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  // ── Student Evaluations ──────────────────────────────────────────────────
  ipcMain.handle('evaluations:student:save', (_, data: Record<string, unknown>) => {
    try {
      if (data.id) {
        dbRun(
          `UPDATE student_evaluations SET term=?, academic_year=?, eval_date=?, conduct=?, academic_effort=?,
           cocurricular=?, punctuality=?, hygiene=?, overall_grade=?, teacher_remarks=?, teacher_name=?,
           teacher_signed=?, principal_comments=?, principal_signed=? WHERE id=?`,
          [data.term, data.academic_year, data.eval_date, data.conduct, data.academic_effort,
           data.cocurricular, data.punctuality, data.hygiene, data.overall_grade, data.teacher_remarks,
           data.teacher_name, data.teacher_signed ? 1 : 0, data.principal_comments,
           data.principal_signed ? 1 : 0, data.id] as (string | number | null)[]
        )
        return { success: true, id: data.id }
      } else {
        dbRun(
          `INSERT INTO student_evaluations
           (student_id, term, academic_year, eval_date, conduct, academic_effort, cocurricular,
            punctuality, hygiene, overall_grade, teacher_remarks, teacher_name, teacher_signed,
            principal_comments, principal_signed, created_by)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [data.student_id, data.term, data.academic_year, data.eval_date, data.conduct,
           data.academic_effort, data.cocurricular, data.punctuality, data.hygiene,
           data.overall_grade, data.teacher_remarks, data.teacher_name,
           data.teacher_signed ? 1 : 0, data.principal_comments,
           data.principal_signed ? 1 : 0, data.created_by ?? null] as (string | number | null)[]
        )
        const last = dbQueryOne<{ id: number }>('SELECT last_insert_rowid() as id')
        return { success: true, id: last?.id }
      }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('evaluations:student:list', (_, studentId: number) => {
    try {
      const rows = dbQueryAll(
        `SELECT * FROM student_evaluations WHERE student_id = ? ORDER BY eval_date DESC`, [studentId]
      )
      return { success: true, data: rows }
    } catch (err) {
      return { success: false, data: [], error: String(err) }
    }
  })

  ipcMain.handle('evaluations:student:delete', (_, id: number) => {
    try {
      dbRun('DELETE FROM student_evaluations WHERE id = ?', [id])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  // ── Staff Evaluations ────────────────────────────────────────────────────
  ipcMain.handle('evaluations:staff:save', (_, data: Record<string, unknown>) => {
    try {
      if (data.id) {
        dbRun(
          `UPDATE staff_evaluations SET period=?, academic_year=?, eval_date=?, teaching_quality=?,
           punctuality=?, student_relations=?, admin_compliance=?, professional_dev=?, overall_grade=?,
           evaluator_remarks=?, principal_comments=?, principal_signed=? WHERE id=?`,
          [data.period, data.academic_year, data.eval_date, data.teaching_quality, data.punctuality,
           data.student_relations, data.admin_compliance, data.professional_dev, data.overall_grade,
           data.evaluator_remarks, data.principal_comments, data.principal_signed ? 1 : 0,
           data.id] as (string | number | null)[]
        )
        return { success: true, id: data.id }
      } else {
        dbRun(
          `INSERT INTO staff_evaluations
           (staff_id, period, academic_year, eval_date, teaching_quality, punctuality,
            student_relations, admin_compliance, professional_dev, overall_grade,
            evaluator_remarks, principal_comments, principal_signed, created_by)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [data.staff_id, data.period, data.academic_year, data.eval_date, data.teaching_quality,
           data.punctuality, data.student_relations, data.admin_compliance, data.professional_dev,
           data.overall_grade, data.evaluator_remarks, data.principal_comments,
           data.principal_signed ? 1 : 0, data.created_by ?? null] as (string | number | null)[]
        )
        const last = dbQueryOne<{ id: number }>('SELECT last_insert_rowid() as id')
        return { success: true, id: last?.id }
      }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle('evaluations:staff:list', (_, staffId: number) => {
    try {
      const rows = dbQueryAll(
        `SELECT * FROM staff_evaluations WHERE staff_id = ? ORDER BY eval_date DESC`, [staffId]
      )
      return { success: true, data: rows }
    } catch (err) {
      return { success: false, data: [], error: String(err) }
    }
  })

  ipcMain.handle('evaluations:staff:delete', (_, id: number) => {
    try {
      dbRun('DELETE FROM staff_evaluations WHERE id = ?', [id])
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  // ── Reports ───────────────────────────────────────────────────────────────
  ipcMain.handle('reports:studentEnrollment', (_, params: { class_id?: number | null; gender?: string; status?: string; academic_year?: string } = {}) => {
    try {
      let sql = `SELECT s.id, s.admission_no, s.full_name, s.father_name, s.gender, s.phone,
                        s.guardian_phone, s.date_of_birth, s.blood_group, s.admission_date,
                        s.monthly_fee, s.roll_no, s.is_active,
                        c.name as class_name, c.section as class_section, c.academic_year
                 FROM students s
                 LEFT JOIN classes c ON s.class_id = c.id
                 WHERE 1=1`
      const p: (string | number | null)[] = []
      if (params.class_id) { sql += ' AND s.class_id = ?'; p.push(params.class_id) }
      if (params.gender && params.gender !== 'all') { sql += ' AND s.gender = ?'; p.push(params.gender) }
      if (params.status === 'active') { sql += ' AND s.is_active = 1' }
      else if (params.status === 'inactive') { sql += ' AND s.is_active = 0' }
      if (params.academic_year) { sql += ' AND c.academic_year = ?'; p.push(params.academic_year) }
      sql += ' ORDER BY c.name, s.roll_no, s.full_name'
      const rows = dbQueryAll(sql, p)
      return { success: true, data: rows }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('reports:staffDirectory', (_, params: { role?: string } = {}) => {
    try {
      let sql = `SELECT id, employee_id, full_name, role, designation, subject, phone, email,
                        cnic, joining_date, salary, address, blood_group, notes, is_active
                 FROM staff WHERE 1=1`
      const p: (string | number | null)[] = []
      if (params.role && params.role !== 'all') { sql += ' AND role = ?'; p.push(params.role) }
      sql += ' ORDER BY role, full_name'
      const rows = dbQueryAll(sql, p)
      return { success: true, data: rows }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('reports:feeCollection', (_, params: { month?: string; year?: string; class_id?: number | null } = {}) => {
    try {
      let sql = `SELECT fp.id, fp.student_id, fp.receipt_no, fp.amount, fp.month, fp.year, fp.payment_date,
                        fp.payment_method, fp.remarks,
                        s.full_name as student_name, s.admission_no, s.monthly_fee,
                        c.name as class_name, c.section as class_section
                 FROM fee_payments fp
                 JOIN students s ON fp.student_id = s.id
                 LEFT JOIN classes c ON s.class_id = c.id
                 WHERE 1=1`
      const p: (string | number | null)[] = []
      if (params.month) { sql += ' AND fp.month = ?'; p.push(params.month) }
      if (params.year)  { sql += ' AND fp.year = ?';  p.push(params.year) }
      if (params.class_id) { sql += ' AND s.class_id = ?'; p.push(params.class_id) }
      sql += ' ORDER BY fp.payment_date DESC'
      const rows = dbQueryAll(sql, p)
      const total = (rows as Record<string, unknown>[]).reduce((s, r) => s + Number(r.amount ?? 0), 0)
      return { success: true, data: rows, total }
    } catch (err) { return { success: false, data: [], total: 0, error: String(err) } }
  })

  ipcMain.handle('reports:attendanceSummary', (_, params: { class_id?: number | null; month?: string } = {}) => {
    try {
      let sql = `SELECT s.id, s.full_name, s.admission_no, s.roll_no,
                        c.name as class_name, c.section as class_section,
                        COUNT(a.id) as total_days,
                        SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END) as present_days,
                        SUM(CASE WHEN a.status='absent' THEN 1 ELSE 0 END) as absent_days,
                        SUM(CASE WHEN a.status='late' THEN 1 ELSE 0 END) as late_days
                 FROM students s
                 LEFT JOIN classes c ON s.class_id = c.id
                 LEFT JOIN attendance a ON a.student_id = s.id`
      const where: string[] = ['s.is_active = 1']
      const p: (string | number | null)[] = []
      if (params.class_id) { where.push('s.class_id = ?'); p.push(params.class_id) }
      if (params.month)    { where.push("strftime('%Y-%m', a.date) = ?"); p.push(params.month) }
      if (where.length) sql += ' WHERE ' + where.join(' AND ')
      sql += ' GROUP BY s.id ORDER BY c.name, s.roll_no'
      const rows = dbQueryAll(sql, p)
      return { success: true, data: rows }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('reports:examResults', (_, params: { class_id?: number | null; academic_year?: string; exam_type?: string } = {}) => {
    try {
      let sql = `SELECT e.id as exam_id, e.title, e.subject, e.exam_type, e.exam_date, e.total_marks, e.passing_marks, e.term, e.academic_year,
                        c.name as class_name, c.section as class_section,
                        COUNT(er.id) as total_students,
                        SUM(CASE WHEN er.is_absent=0 AND er.marks_obtained IS NOT NULL THEN 1 ELSE 0 END) as appeared,
                        SUM(CASE WHEN er.is_absent=1 THEN 1 ELSE 0 END) as absent,
                        SUM(CASE WHEN er.is_absent=0 AND er.marks_obtained >= e.passing_marks THEN 1 ELSE 0 END) as passed,
                        AVG(CASE WHEN er.is_absent=0 AND er.marks_obtained IS NOT NULL THEN er.marks_obtained END) as avg_marks,
                        MAX(er.marks_obtained) as highest, MIN(CASE WHEN er.is_absent=0 THEN er.marks_obtained END) as lowest
                 FROM exams e
                 LEFT JOIN classes c ON e.class_id = c.id
                 LEFT JOIN exam_results er ON er.exam_id = e.id
                 WHERE 1=1`
      const p: (string | number | null)[] = []
      if (params.class_id)      { sql += ' AND e.class_id = ?'; p.push(params.class_id) }
      if (params.academic_year) { sql += ' AND e.academic_year = ?'; p.push(params.academic_year) }
      if (params.exam_type && params.exam_type !== 'all') { sql += ' AND e.exam_type = ?'; p.push(params.exam_type) }
      sql += ' GROUP BY e.id ORDER BY e.exam_date DESC'
      const rows = dbQueryAll(sql, p)
      return { success: true, data: rows }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('reports:classStats', () => {
    try {
      const rows = dbQueryAll(
        `SELECT c.id, c.name, c.section, c.academic_year,
                COUNT(s.id) as student_count,
                SUM(CASE WHEN s.gender='male' THEN 1 ELSE 0 END) as male_count,
                SUM(CASE WHEN s.gender='female' THEN 1 ELSE 0 END) as female_count,
                AVG(s.monthly_fee) as avg_fee
         FROM classes c
         LEFT JOIN students s ON s.class_id = c.id AND s.is_active = 1
         WHERE c.is_active = 1
         GROUP BY c.id
         ORDER BY c.name`
      )
      return { success: true, data: rows }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  // ── Leaves ────────────────────────────────────────────────────────────────
  ipcMain.handle('leaves:list', (_, params: { staff_id?: number; status?: string } = {}) => {
    try {
      let sql = `SELECT l.*, s.full_name as staff_name, s.role as staff_role, s.employee_id
                 FROM leaves l JOIN staff s ON l.staff_id = s.id WHERE 1=1`
      const p: (string|number|null)[] = []
      if (params.staff_id) { sql += ' AND l.staff_id=?'; p.push(params.staff_id) }
      if (params.status && params.status !== 'all') { sql += ' AND l.status=?'; p.push(params.status) }
      sql += ' ORDER BY l.created_at DESC'
      return { success: true, data: dbQueryAll(sql, p) }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('leaves:apply', (_, data: Record<string, unknown>) => {
    try {
      const from = String(data.from_date ?? '')
      const to   = String(data.to_date   ?? '')
      const days = (from && to)
        ? Math.max(1, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1)
        : Number(data.days ?? 1)
      dbRun(
        `INSERT INTO leaves (staff_id,leave_type,from_date,to_date,days,reason,status,applied_by)
         VALUES (?,?,?,?,?,?,'pending',?)`,
        [data.staff_id, data.leave_type??'casual', from, to, days,
         data.reason??null, data.applied_by??null] as (string|number|null)[]
      )
      const lid = dbQueryOne<{ id: number }>('SELECT last_insert_rowid() as id')?.id ?? null
      dbRun(
        `INSERT INTO workflows (type,title,description,ref_id,ref_table,status,initiated_by)
         VALUES ('leave_approval',?,?,?,'leaves','pending',?)`,
        [`Leave — ${data.applied_by??'Staff'}`,
         `${data.leave_type??'casual'} leave from ${from} to ${to}`,
         lid, data.applied_by??null] as (string|number|null)[]
      )
      const wid = dbQueryOne<{ id: number }>('SELECT last_insert_rowid() as id')?.id
      if (wid) {
        dbRun(`INSERT INTO workflow_steps (workflow_id,step_order,role,action) VALUES (?,1,'teacher','approved')`, [wid])
        dbRun(`INSERT INTO workflow_steps (workflow_id,step_order,role,action) VALUES (?,2,'principal','pending')`, [wid])
      }
      return { success: true, id: lid }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('leaves:action', (_, id: number, action: string, note: string, actor: string) => {
    try {
      const status = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'cancelled'
      dbRun(`UPDATE leaves SET status=?,principal_note=?,approved_by=?,approved_at=datetime('now') WHERE id=?`,
        [status, note??null, actor??null, id] as (string|number|null)[])
      const wf = dbQueryOne<{ id: number }>(`SELECT id FROM workflows WHERE ref_id=? AND ref_table='leaves'`, [id])
      if (wf?.id) {
        dbRun(`UPDATE workflows SET status=?,resolved_at=datetime('now') WHERE id=?`, [status, wf.id])
        dbRun(`UPDATE workflow_steps SET action=?,note=?,signed_at=datetime('now') WHERE workflow_id=? AND step_order=2`,
          [action === 'approve' ? 'approved' : 'rejected', note??null, wf.id] as (string|number|null)[])
      }
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('leaves:delete', (_, id: number) => {
    try {
      const wf = dbQueryOne<{ id: number }>(`SELECT id FROM workflows WHERE ref_id=? AND ref_table='leaves'`, [id])
      if (wf?.id) {
        dbRun('DELETE FROM workflow_steps WHERE workflow_id=?', [wf.id])
        dbRun('DELETE FROM workflows WHERE id=?', [wf.id])
      }
      dbRun('DELETE FROM leaves WHERE id=?', [id])
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  // ── Salary ─────────────────────────────────────────────────────────────────
  ipcMain.handle('salary:list', (_, params: { month?: string; year?: string; staff_id?: number } = {}) => {
    try {
      let sql = `SELECT sr.*, s.full_name as staff_name, s.role as staff_role,
                        s.employee_id, s.phone as staff_phone, s.designation, s.subject
                 FROM salary_records sr JOIN staff s ON sr.staff_id=s.id WHERE 1=1`
      const p: (string|number|null)[] = []
      if (params.month)    { sql += ' AND sr.month=?';    p.push(params.month) }
      if (params.year)     { sql += ' AND sr.year=?';     p.push(params.year) }
      if (params.staff_id) { sql += ' AND sr.staff_id=?'; p.push(params.staff_id) }
      sql += ' ORDER BY sr.year DESC, sr.month DESC, s.full_name'
      return { success: true, data: dbQueryAll(sql, p) }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('salary:generate', (_, month: string, year: string) => {
    try {
      const staffList = dbQueryAll<Record<string, unknown>>(`SELECT id, salary FROM staff WHERE is_active=1`)
      let generated = 0
      for (const s of staffList) {
        const exists = dbQueryOne(`SELECT id FROM salary_records WHERE staff_id=? AND month=? AND year=?`,
          [s.id as number, month, year])
        if (exists) continue
        const basic = Number(s.salary ?? 0)
        const leaveCnt = dbQueryOne<{ cnt: number }>(
          `SELECT COUNT(*) as cnt FROM leaves WHERE staff_id=? AND status='approved'
           AND strftime('%m',from_date)=? AND strftime('%Y',from_date)=?`,
          [s.id as number, month.padStart(2,'0'), year]
        )?.cnt ?? 0
        const leaveDeduction = Math.round((basic / 26) * leaveCnt)
        const net = Math.max(0, basic - leaveDeduction)
        dbRun(
          `INSERT INTO salary_records (staff_id,month,year,basic_salary,allowances,deductions,advance,leave_deduction,net_salary,status)
           VALUES (?,?,?,?,0,0,0,?,?,'pending')`,
          [s.id as number, month, year, basic, leaveDeduction, net]
        )
        generated++
      }
      return { success: true, generated }
    } catch (err) { return { success: false, generated: 0, error: String(err) } }
  })

  ipcMain.handle('salary:save', (_, data: Record<string, unknown>) => {
    try {
      const net = Number(data.basic_salary??0) + Number(data.allowances??0)
                - Number(data.deductions??0) - Number(data.advance??0) - Number(data.leave_deduction??0)
      if (data.id) {
        dbRun(`UPDATE salary_records SET basic_salary=?,allowances=?,deductions=?,advance=?,
               leave_deduction=?,net_salary=?,payment_method=?,paid_on=?,status=?,notes=? WHERE id=?`,
          [data.basic_salary??0, data.allowances??0, data.deductions??0, data.advance??0,
           data.leave_deduction??0, net, data.payment_method??'cash', data.paid_on??null,
           data.status??'pending', data.notes??null, data.id] as (string|number|null)[])
      } else {
        dbRun(`INSERT INTO salary_records (staff_id,month,year,basic_salary,allowances,deductions,advance,leave_deduction,net_salary,payment_method,paid_on,status,notes)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [data.staff_id, data.month, data.year, data.basic_salary??0, data.allowances??0,
           data.deductions??0, data.advance??0, data.leave_deduction??0, net,
           data.payment_method??'cash', data.paid_on??null, data.status??'pending',
           data.notes??null] as (string|number|null)[])
        return { success: true, id: dbQueryOne<{ id: number }>('SELECT last_insert_rowid() as id')?.id }
      }
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('salary:markPaid', (_, id: number) => {
    try { dbRun(`UPDATE salary_records SET status='paid',paid_on=date('now') WHERE id=?`, [id]); return { success: true } }
    catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('salary:delete', (_, id: number) => {
    try { dbRun('DELETE FROM salary_records WHERE id=?', [id]); return { success: true } }
    catch (err) { return { success: false, error: String(err) } }
  })

  // ── Workflows ──────────────────────────────────────────────────────────────
  ipcMain.handle('workflows:list', (_, params: { type?: string; status?: string } = {}) => {
    try {
      let sql = `SELECT w.* FROM workflows w WHERE 1=1`
      const p: (string|number|null)[] = []
      if (params.type && params.type !== 'all')     { sql += ' AND w.type=?';   p.push(params.type) }
      if (params.status && params.status !== 'all') { sql += ' AND w.status=?'; p.push(params.status) }
      sql += ' ORDER BY w.created_at DESC'
      const rows = dbQueryAll<Record<string, unknown>>(sql, p)
      const result = rows.map(w => {
        const steps = dbQueryAll(`SELECT * FROM workflow_steps WHERE workflow_id=? ORDER BY step_order`, [w.id as number])
        return { ...w, steps }
      })
      return { success: true, data: result }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('workflows:sign', (_, workflowId: number, stepOrder: number, action: string, note: string, actorName: string) => {
    try {
      dbRun(`UPDATE workflow_steps SET action=?,note=?,actor_name=?,signed_at=datetime('now') WHERE workflow_id=? AND step_order=?`,
        [action, note??null, actorName??null, workflowId, stepOrder] as (string|number|null)[])
      const steps = dbQueryAll<Record<string, unknown>>(`SELECT * FROM workflow_steps WHERE workflow_id=? ORDER BY step_order`, [workflowId])
      const allDone = steps.every(s => s.action !== 'pending')
      const anyRejected = steps.some(s => s.action === 'rejected')
      if (allDone || anyRejected) {
        const finalStatus = anyRejected ? 'rejected' : 'approved'
        dbRun(`UPDATE workflows SET status=?,resolved_at=datetime('now') WHERE id=?`, [finalStatus, workflowId])
        const wf = dbQueryOne<Record<string, unknown>>(`SELECT * FROM workflows WHERE id=?`, [workflowId])
        if (wf?.ref_table === 'leaves' && wf.ref_id) {
          dbRun(`UPDATE leaves SET status=?,approved_by=?,approved_at=datetime('now') WHERE id=?`,
            [finalStatus, actorName??null, wf.ref_id] as (string|number|null)[])
        }
      }
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('workflows:create', (_, data: Record<string, unknown>) => {
    try {
      dbRun(`INSERT INTO workflows (type,title,description,ref_id,ref_table,status,priority,initiated_by)
             VALUES (?,?,?,?,?,?,?,?)`,
        [data.type, data.title, data.description??null, data.ref_id??null, data.ref_table??null,
         'pending', data.priority??'normal', data.initiated_by??null] as (string|number|null)[])
      const wid = dbQueryOne<{ id: number }>('SELECT last_insert_rowid() as id')?.id
      const stepsArr = data.steps as { role: string; actor_name?: string }[] ?? []
      stepsArr.forEach((step, idx) => {
        dbRun(`INSERT INTO workflow_steps (workflow_id,step_order,role,actor_name,action) VALUES (?,?,?,?,'pending')`,
          [wid, idx + 1, step.role, step.actor_name??null] as (string|number|null)[])
      })
      return { success: true, id: wid }
    } catch (err) { return { success: false, error: String(err) } }
  })

  // ── Notices ────────────────────────────────────────────────────────────────
  ipcMain.handle('notices:list', (_, params: { audience?: string } = {}) => {
    try {
      let sql = `SELECT n.*, (SELECT COUNT(*) FROM notice_acknowledgements na WHERE na.notice_id=n.id) as ack_count
                 FROM notices n WHERE 1=1`
      const p: (string|number|null)[] = []
      if (params.audience && params.audience !== 'all') { sql += ' AND n.audience=?'; p.push(params.audience) }
      sql += ' ORDER BY n.created_at DESC'
      return { success: true, data: dbQueryAll(sql, p) }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('notices:save', (_, data: Record<string, unknown>) => {
    try {
      if (data.id) {
        dbRun(`UPDATE notices SET title=?,body=?,type=?,audience=?,priority=?,issued_by=?,issue_date=?,expiry_date=?,requires_sign=? WHERE id=?`,
          [data.title, data.body, data.type??'general', data.audience??'all', data.priority??'normal',
           data.issued_by??null, data.issue_date??null, data.expiry_date??null,
           data.requires_sign ? 1 : 0, data.id] as (string|number|null)[])
        return { success: true }
      }
      dbRun(`INSERT INTO notices (title,body,type,audience,priority,issued_by,issue_date,expiry_date,requires_sign)
             VALUES (?,?,?,?,?,?,?,?,?)`,
        [data.title, data.body, data.type??'general', data.audience??'all', data.priority??'normal',
         data.issued_by??null, data.issue_date??null, data.expiry_date??null,
         data.requires_sign ? 1 : 0] as (string|number|null)[])
      return { success: true, id: dbQueryOne<{ id: number }>('SELECT last_insert_rowid() as id')?.id }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('notices:delete', (_, id: number) => {
    try {
      dbRun('DELETE FROM notice_acknowledgements WHERE notice_id=?', [id])
      dbRun('DELETE FROM notices WHERE id=?', [id])
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('notices:acknowledge', (_, noticeId: number, signerType: string, signerName: string, signerId: number | null) => {
    try {
      const existing = dbQueryOne(`SELECT id FROM notice_acknowledgements WHERE notice_id=? AND signer_name=?`, [noticeId, signerName])
      if (!existing) {
        dbRun(`INSERT INTO notice_acknowledgements (notice_id,signer_type,signer_id,signer_name) VALUES (?,?,?,?)`,
          [noticeId, signerType, signerId??null, signerName] as (string|number|null)[])
      }
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('notices:acks', (_, noticeId: number) => {
    try {
      return { success: true, data: dbQueryAll(`SELECT * FROM notice_acknowledgements WHERE notice_id=? ORDER BY signed_at DESC`, [noticeId]) }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  // ── Fee Settings ───────────────────────────────────────────────────────────
  ipcMain.handle('settings:feeSettings', () => {
    try {
      const get = (k: string, def: string) => dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', [k])?.value ?? def
      return {
        success: true,
        data: {
          default_monthly_fee: get('default_monthly_fee', '0'),
          late_fee_percent: get('late_fee_percent', '0'),
          late_fee_after_day: get('late_fee_after_day', '10'),
          fee_notes: get('fee_notes', '')
        }
      }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('settings:saveFeeSettings', (_, config: { default_monthly_fee: string; late_fee_percent: string; late_fee_after_day: string; fee_notes: string }) => {
    try {
      const save = (k: string, v: string) => dbRun(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
        [k, v]
      )
      save('default_monthly_fee', config.default_monthly_fee ?? '0')
      save('late_fee_percent', config.late_fee_percent ?? '0')
      save('late_fee_after_day', config.late_fee_after_day ?? '10')
      save('fee_notes', config.fee_notes ?? '')
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('settings:classFees', () => {
    try {
      const classes = dbQueryAll<{ id: number; name: string; section?: string }>(`SELECT id, name, section FROM classes WHERE is_active = 1 ORDER BY name`)
      const fees = classes.map(c => {
        const row = dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', [`class_fee_${c.id}`])
        return { class_id: c.id, class_name: c.name, section: c.section ?? '', monthly_fee: row?.value ?? '0' }
      })
      return { success: true, data: fees }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('settings:saveClassFee', (_, classId: number, monthlyFee: string) => {
    try {
      dbRun(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
        [`class_fee_${classId}`, monthlyFee ?? '0']
      )
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  // ── Remote Database Configuration ──────────────────────────────────────────
  ipcMain.handle('db:remoteConfig', () => {
    try {
      const get = (k: string) => dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', [k])?.value ?? ''
      return {
        success: true,
        data: {
          host: get('remote_db_host'),
          port: get('remote_db_port') || '5432',
          username: get('remote_db_username'),
          password: get('remote_db_password'),
          database: get('remote_db_name'),
          enabled: get('remote_db_enabled') === 'true'
        }
      }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('db:saveRemoteConfig', (_, config: { host: string; port: string; username: string; password: string; database: string; enabled: boolean }) => {
    try {
      const save = (k: string, v: string) => dbRun(
        "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
        [k, v]
      )
      save('remote_db_host', config.host ?? '')
      save('remote_db_port', config.port ?? '5432')
      save('remote_db_username', config.username ?? '')
      save('remote_db_password', config.password ?? '')
      save('remote_db_name', config.database ?? '')
      save('remote_db_enabled', config.enabled ? 'true' : 'false')
      return { success: true }
    } catch (err) { return { success: false, error: String(err) } }
  })

  ipcMain.handle('db:testRemote', async (_, config: { host: string; port: string }) => {
    try {
      const net = require('net') as typeof import('net')
      const port = parseInt(config.port || '5432', 10)
      await new Promise<void>((resolve, reject) => {
        const socket = new net.Socket()
        socket.setTimeout(5000)
        socket.on('connect', () => { socket.destroy(); resolve() })
        socket.on('error', reject)
        socket.on('timeout', () => { socket.destroy(); reject(new Error('Connection timeout')) })
        socket.connect(port, config.host)
      })
      return { success: true, message: `Host reachable on port ${port}` }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      return { success: false, message: msg }
    }
  })

  // ── Staff ID Card data ─────────────────────────────────────────────────────
  ipcMain.handle('idcard:staff', (_, staffId: number) => {
    try {
      const member = dbQueryOne<Record<string, unknown>>(
        `SELECT s.*, c.name as class_name FROM staff s LEFT JOIN classes c ON c.class_teacher=s.id WHERE s.id=?`, [staffId]
      )
      if (!member) return { success: false, error: 'Staff not found' }
      const branding = {
        name: dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['school_name'])?.value ?? 'Al-Rayan School',
        address: dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['school_address'])?.value ?? '',
        phone: dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['school_phone'])?.value ?? '',
        initials: dbQueryOne<{ value: string }>('SELECT value FROM settings WHERE key = ?', ['school_logo_initials'])?.value ?? 'AR'
      }
      return { success: true, staff: member, branding }
    } catch (err) { return { success: false, error: String(err) } }
  })

  // ── Activity Feed ─────────────────────────────────────────────────────────
  ipcMain.handle('activity:recent', () => {
    try {
      const items: { text: string; time: string; module: string; dot: string; ts: number }[] = []

      // Recent student admissions
      const newStudents = dbQueryAll<Record<string, unknown>>(
        `SELECT s.full_name, s.admission_no, c.name as class_name, s.created_at
         FROM students s LEFT JOIN classes c ON s.class_id=c.id
         WHERE s.created_at >= datetime('now','-7 days')
         ORDER BY s.created_at DESC LIMIT 4`
      )
      newStudents.forEach(s => {
        items.push({
          text: `New student admitted — ${s.full_name} (${s.class_name ?? 'N/A'})`,
          time: String(s.created_at ?? ''),
          module: 'students', dot: '#1B4F72',
          ts: new Date(String(s.created_at ?? 0)).getTime()
        })
      })

      // Recent fee payments
      const fees = dbQueryAll<Record<string, unknown>>(
        `SELECT fp.amount, fp.created_at, fp.receipt_no, s.full_name, c.name as class_name
         FROM fee_payments fp JOIN students s ON fp.student_id=s.id
         LEFT JOIN classes c ON s.class_id=c.id
         WHERE fp.created_at >= datetime('now','-7 days')
         ORDER BY fp.created_at DESC LIMIT 4`
      )
      fees.forEach(f => {
        items.push({
          text: `Fee collected — PKR ${Number(f.amount).toLocaleString()} — ${f.full_name} (${f.class_name ?? 'N/A'})`,
          time: String(f.created_at ?? ''),
          module: 'fees', dot: '#145A32',
          ts: new Date(String(f.created_at ?? 0)).getTime()
        })
      })

      // Recent attendance sessions
      const att = dbQueryAll<Record<string, unknown>>(
        `SELECT a.date, c.name as class_name, c.section,
                COUNT(*) as total,
                SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END) as present
         FROM attendance a JOIN classes c ON a.class_id=c.id
         WHERE a.date >= date('now','-7 days')
         GROUP BY a.class_id, a.date
         ORDER BY a.date DESC LIMIT 4`
      )
      att.forEach(a => {
        items.push({
          text: `Attendance marked — ${a.class_name}${a.section ? ` ${a.section}` : ''} — ${a.present}/${a.total} present`,
          time: String(a.date ?? ''),
          module: 'attendance', dot: '#D4AC0D',
          ts: new Date(String(a.date ?? 0)).getTime()
        })
      })

      // Recent staff additions
      const newStaff = dbQueryAll<Record<string, unknown>>(
        `SELECT full_name, subject, created_at FROM staff
         WHERE created_at >= datetime('now','-7 days')
         ORDER BY created_at DESC LIMIT 3`
      )
      newStaff.forEach(s => {
        items.push({
          text: `New staff onboarded — ${s.full_name}${s.subject ? ` (${s.subject})` : ''}`,
          time: String(s.created_at ?? ''),
          module: 'staff', dot: '#7D3C98',
          ts: new Date(String(s.created_at ?? 0)).getTime()
        })
      })

      // Sort by timestamp descending, take top 10
      items.sort((a, b) => b.ts - a.ts)
      const result = items.slice(0, 10).map(item => {
        const date = new Date(item.ts)
        const now = Date.now()
        const diff = now - item.ts
        let timeLabel: string
        if (diff < 3600000) timeLabel = `${Math.floor(diff / 60000)} min ago`
        else if (diff < 86400000) timeLabel = `${Math.floor(diff / 3600000)} hr ago`
        else if (diff < 172800000) timeLabel = 'Yesterday'
        else timeLabel = date.toLocaleDateString('en-PK', { day: '2-digit', month: 'short' })
        return { text: item.text, time: timeLabel, module: item.module, dot: item.dot }
      })

      return { success: true, data: result }
    } catch (err) { return { success: false, data: [], error: String(err) } }
  })

  ipcMain.handle('print:html', (_, html: string, title = 'Print') => {
    const printWindow = new BrowserWindow({
      width: 720, height: 900, show: true,
      webPreferences: { nodeIntegration: false, contextIsolation: true }
    })
    printWindow.setTitle(title)
    printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
    printWindow.webContents.on('did-finish-load', () => {
      setTimeout(() => {
        printWindow.webContents.print({ silent: false, printBackground: true }, (success, failureReason) => {
          if (!success) console.error('[PRINT] failed:', failureReason)
          printWindow.close()
        })
      }, 600)
    })
    return { success: true }
  })

  ipcMain.handle('window:minimize', () => BrowserWindow.getFocusedWindow()?.minimize())
  ipcMain.handle('window:maximize', () => {
    const win = BrowserWindow.getFocusedWindow()
    win?.isMaximized() ? win.restore() : win?.maximize()
  })
  ipcMain.handle('window:close', () => BrowserWindow.getFocusedWindow()?.close())
}
