import { app } from 'electron'
import { join } from 'path'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'fs'
import type { Database } from 'sql.js'

let db: Database
let _dbPath: string

export async function initDatabase(): Promise<void> {
  const initSqlJs = require('sql.js')
  const SQL = await initSqlJs({
    locateFile: (file: string) => join(__dirname, '../../node_modules/sql.js/dist/', file)
  })

  const userDataPath = app.getPath('userData')
  const dbDir = join(userDataPath, 'database')
  mkdirSync(dbDir, { recursive: true })
  _dbPath = join(dbDir, 'alrayan.db')

  if (existsSync(_dbPath)) {
    const fileBuffer = readFileSync(_dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  db.run('PRAGMA foreign_keys = ON')
  createSchema()
  migrateSchema()
  seedInitialData()
  saveDatabase()
}

export function saveDatabase(): void {
  if (db && _dbPath) {
    const data = db.export()
    writeFileSync(_dbPath, Buffer.from(data))
  }
}

export function dbQueryOne<T = Record<string, unknown>>(sql: string, params: (number | string | null)[] = []): T | undefined {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const row = stmt.step() ? (stmt.getAsObject() as T) : undefined
  stmt.free()
  return row
}

export function dbQueryAll<T = Record<string, unknown>>(sql: string, params: (number | string | null)[] = []): T[] {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows: T[] = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T)
  }
  stmt.free()
  return rows
}

export function dbRun(sql: string, params: (number | string | null)[] = []): void {
  db.run(sql, params)
  saveDatabase()
}

export function getDb(): Database {
  return db
}

function migrateSchema(): void {
  const alterMigrations = [
    "ALTER TABLE students ADD COLUMN admission_date TEXT",
    "ALTER TABLE students ADD COLUMN left_date TEXT",
    "ALTER TABLE students ADD COLUMN monthly_fee REAL DEFAULT 0",
    "ALTER TABLE students ADD COLUMN blood_group TEXT",
    "ALTER TABLE students ADD COLUMN emergency_contact TEXT",
    "ALTER TABLE students ADD COLUMN notes TEXT",
    "ALTER TABLE staff ADD COLUMN address TEXT",
    "ALTER TABLE staff ADD COLUMN blood_group TEXT",
    "ALTER TABLE staff ADD COLUMN notes TEXT",
    "ALTER TABLE classes ADD COLUMN room TEXT",
    "ALTER TABLE classes ADD COLUMN capacity INTEGER DEFAULT 40",
  ]
  for (const sql of alterMigrations) {
    try { db.run(sql) } catch { /* column already exists */ }
  }

  // Table migrations — safe to run on any existing database
  const tableMigrations = [
    `CREATE TABLE IF NOT EXISTS exams (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      title         TEXT NOT NULL,
      exam_type     TEXT NOT NULL DEFAULT 'midterm',
      class_id      INTEGER,
      subject       TEXT NOT NULL,
      exam_date     TEXT NOT NULL,
      start_time    TEXT,
      duration_min  INTEGER DEFAULT 120,
      total_marks   INTEGER NOT NULL DEFAULT 100,
      passing_marks INTEGER NOT NULL DEFAULT 40,
      academic_year TEXT,
      term          TEXT,
      status        TEXT NOT NULL DEFAULT 'scheduled',
      venue         TEXT,
      examiner_id   INTEGER,
      notes         TEXT,
      created_by    INTEGER,
      created_at    TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS exam_results (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id        INTEGER NOT NULL,
      student_id     INTEGER NOT NULL,
      marks_obtained REAL,
      grade          TEXT,
      remarks        TEXT,
      is_absent      INTEGER DEFAULT 0,
      entered_by     INTEGER,
      created_at     TEXT DEFAULT (datetime('now')),
      UNIQUE(exam_id, student_id)
    )`,
    `CREATE TABLE IF NOT EXISTS student_evaluations (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id          INTEGER NOT NULL,
      term                TEXT NOT NULL,
      academic_year       TEXT,
      eval_date           TEXT DEFAULT (date('now')),
      conduct             INTEGER DEFAULT 0,
      academic_effort     INTEGER DEFAULT 0,
      cocurricular        INTEGER DEFAULT 0,
      punctuality         INTEGER DEFAULT 0,
      hygiene             INTEGER DEFAULT 0,
      overall_grade       TEXT,
      teacher_remarks     TEXT,
      teacher_name        TEXT,
      teacher_signed      INTEGER DEFAULT 0,
      principal_comments  TEXT,
      principal_signed    INTEGER DEFAULT 0,
      created_by          INTEGER,
      created_at          TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS staff_evaluations (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id            INTEGER NOT NULL,
      period              TEXT NOT NULL,
      academic_year       TEXT,
      eval_date           TEXT DEFAULT (date('now')),
      teaching_quality    INTEGER DEFAULT 0,
      punctuality         INTEGER DEFAULT 0,
      student_relations   INTEGER DEFAULT 0,
      admin_compliance    INTEGER DEFAULT 0,
      professional_dev    INTEGER DEFAULT 0,
      overall_grade       TEXT,
      evaluator_remarks   TEXT,
      principal_comments  TEXT,
      principal_signed    INTEGER DEFAULT 0,
      created_by          INTEGER,
      created_at          TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS leaves (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id        INTEGER NOT NULL,
      leave_type      TEXT NOT NULL DEFAULT 'casual',
      from_date       TEXT NOT NULL,
      to_date         TEXT NOT NULL,
      days            INTEGER NOT NULL DEFAULT 1,
      reason          TEXT,
      status          TEXT NOT NULL DEFAULT 'pending',
      applied_by      TEXT,
      teacher_note    TEXT,
      principal_note  TEXT,
      approved_by     TEXT,
      approved_at     TEXT,
      created_at      TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (staff_id) REFERENCES staff(id)
    )`,
    `CREATE TABLE IF NOT EXISTS salary_records (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id        INTEGER NOT NULL,
      month           TEXT NOT NULL,
      year            TEXT NOT NULL,
      basic_salary    REAL NOT NULL DEFAULT 0,
      allowances      REAL DEFAULT 0,
      deductions      REAL DEFAULT 0,
      advance         REAL DEFAULT 0,
      leave_deduction REAL DEFAULT 0,
      net_salary      REAL NOT NULL DEFAULT 0,
      payment_method  TEXT DEFAULT 'cash',
      paid_on         TEXT,
      status          TEXT NOT NULL DEFAULT 'pending',
      notes           TEXT,
      generated_by    INTEGER,
      created_at      TEXT DEFAULT (datetime('now')),
      UNIQUE(staff_id, month, year),
      FOREIGN KEY (staff_id) REFERENCES staff(id)
    )`,
    `CREATE TABLE IF NOT EXISTS workflows (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      type            TEXT NOT NULL,
      title           TEXT NOT NULL,
      description     TEXT,
      ref_id          INTEGER,
      ref_table       TEXT,
      status          TEXT NOT NULL DEFAULT 'pending',
      priority        TEXT DEFAULT 'normal',
      initiated_by    TEXT,
      created_at      TEXT DEFAULT (datetime('now')),
      resolved_at     TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS workflow_steps (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      workflow_id     INTEGER NOT NULL,
      step_order      INTEGER NOT NULL DEFAULT 1,
      role            TEXT NOT NULL,
      actor_name      TEXT,
      action          TEXT DEFAULT 'pending',
      note            TEXT,
      signed_at       TEXT,
      created_at      TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (workflow_id) REFERENCES workflows(id)
    )`,
    `CREATE TABLE IF NOT EXISTS notices (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      title           TEXT NOT NULL,
      body            TEXT NOT NULL,
      type            TEXT DEFAULT 'general',
      audience        TEXT DEFAULT 'all',
      priority        TEXT DEFAULT 'normal',
      issued_by       TEXT,
      issue_date      TEXT DEFAULT (date('now')),
      expiry_date     TEXT,
      requires_sign   INTEGER DEFAULT 0,
      created_at      TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS notice_acknowledgements (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      notice_id       INTEGER NOT NULL,
      signer_type     TEXT NOT NULL,
      signer_id       INTEGER,
      signer_name     TEXT,
      signed_at       TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (notice_id) REFERENCES notices(id)
    )`,
  ]
  for (const sql of tableMigrations) {
    try { db.run(sql) } catch (e) { console.error('Table migration error:', e) }
  }
}

function createSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      username    TEXT UNIQUE NOT NULL,
      password    TEXT NOT NULL,
      full_name   TEXT NOT NULL,
      role        TEXT NOT NULL DEFAULT 'admin',
      email       TEXT,
      avatar      TEXT,
      is_active   INTEGER DEFAULT 1,
      created_at  TEXT DEFAULT (datetime('now')),
      last_login  TEXT
    );

    CREATE TABLE IF NOT EXISTS students (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      admission_no  TEXT UNIQUE NOT NULL,
      full_name     TEXT NOT NULL,
      father_name   TEXT,
      mother_name   TEXT,
      class_id      INTEGER,
      section       TEXT,
      roll_no       TEXT,
      date_of_birth TEXT,
      gender        TEXT,
      phone         TEXT,
      guardian_phone TEXT,
      address       TEXT,
      photo         TEXT,
      is_active     INTEGER DEFAULT 1,
      created_at    TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (class_id) REFERENCES classes(id)
    );

    CREATE TABLE IF NOT EXISTS staff (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id TEXT UNIQUE NOT NULL,
      full_name   TEXT NOT NULL,
      role        TEXT DEFAULT 'teacher',
      designation TEXT,
      subject     TEXT,
      phone       TEXT,
      email       TEXT,
      cnic        TEXT,
      joining_date TEXT,
      salary      REAL DEFAULT 0,
      is_active   INTEGER DEFAULT 1,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS classes (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      section       TEXT,
      class_teacher INTEGER,
      academic_year TEXT,
      is_active     INTEGER DEFAULT 1,
      FOREIGN KEY (class_teacher) REFERENCES staff(id)
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      class_id   INTEGER NOT NULL,
      date       TEXT NOT NULL,
      status     TEXT NOT NULL DEFAULT 'present',
      remarks    TEXT,
      marked_by  INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(student_id, date),
      FOREIGN KEY (student_id) REFERENCES students(id),
      FOREIGN KEY (class_id) REFERENCES classes(id)
    );

    CREATE TABLE IF NOT EXISTS fee_structures (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      name         TEXT NOT NULL,
      class_id     INTEGER,
      amount       REAL NOT NULL,
      frequency    TEXT DEFAULT 'monthly',
      is_active    INTEGER DEFAULT 1,
      academic_year TEXT,
      FOREIGN KEY (class_id) REFERENCES classes(id)
    );

    CREATE TABLE IF NOT EXISTS fee_payments (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id    INTEGER NOT NULL,
      amount        REAL NOT NULL,
      month         TEXT,
      year          TEXT,
      payment_date  TEXT DEFAULT (date('now')),
      payment_method TEXT DEFAULT 'cash',
      receipt_no    TEXT UNIQUE,
      remarks       TEXT,
      collected_by  INTEGER,
      created_at    TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER,
      action     TEXT NOT NULL,
      entity     TEXT,
      entity_id  INTEGER,
      details    TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS exams (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      title         TEXT NOT NULL,
      exam_type     TEXT NOT NULL DEFAULT 'midterm',
      class_id      INTEGER,
      subject       TEXT NOT NULL,
      exam_date     TEXT NOT NULL,
      start_time    TEXT,
      duration_min  INTEGER DEFAULT 120,
      total_marks   INTEGER NOT NULL DEFAULT 100,
      passing_marks INTEGER NOT NULL DEFAULT 40,
      academic_year TEXT,
      term          TEXT,
      status        TEXT NOT NULL DEFAULT 'scheduled',
      venue         TEXT,
      examiner_id   INTEGER,
      notes         TEXT,
      created_by    INTEGER,
      created_at    TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (class_id) REFERENCES classes(id),
      FOREIGN KEY (examiner_id) REFERENCES staff(id)
    );

    CREATE TABLE IF NOT EXISTS exam_results (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id       INTEGER NOT NULL,
      student_id    INTEGER NOT NULL,
      marks_obtained REAL,
      grade         TEXT,
      remarks       TEXT,
      is_absent     INTEGER DEFAULT 0,
      entered_by    INTEGER,
      created_at    TEXT DEFAULT (datetime('now')),
      UNIQUE(exam_id, student_id),
      FOREIGN KEY (exam_id) REFERENCES exams(id),
      FOREIGN KEY (student_id) REFERENCES students(id)
    );

    CREATE TABLE IF NOT EXISTS student_evaluations (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id          INTEGER NOT NULL,
      term                TEXT NOT NULL,
      academic_year       TEXT,
      eval_date           TEXT DEFAULT (date('now')),
      conduct             INTEGER DEFAULT 0,
      academic_effort     INTEGER DEFAULT 0,
      cocurricular        INTEGER DEFAULT 0,
      punctuality         INTEGER DEFAULT 0,
      hygiene             INTEGER DEFAULT 0,
      overall_grade       TEXT,
      teacher_remarks     TEXT,
      teacher_name        TEXT,
      teacher_signed      INTEGER DEFAULT 0,
      principal_comments  TEXT,
      principal_signed    INTEGER DEFAULT 0,
      created_by          INTEGER,
      created_at          TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (student_id) REFERENCES students(id)
    );

    CREATE TABLE IF NOT EXISTS staff_evaluations (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id            INTEGER NOT NULL,
      period              TEXT NOT NULL,
      academic_year       TEXT,
      eval_date           TEXT DEFAULT (date('now')),
      teaching_quality    INTEGER DEFAULT 0,
      punctuality         INTEGER DEFAULT 0,
      student_relations   INTEGER DEFAULT 0,
      admin_compliance    INTEGER DEFAULT 0,
      professional_dev    INTEGER DEFAULT 0,
      overall_grade       TEXT,
      evaluator_remarks   TEXT,
      principal_comments  TEXT,
      principal_signed    INTEGER DEFAULT 0,
      created_by          INTEGER,
      created_at          TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (staff_id) REFERENCES staff(id)
    );
  `)
}

function seedInitialData(): void {
  const row = dbQueryOne<{ count: number }>('SELECT COUNT(*) as count FROM users')
  if (row && row.count > 0) return

  db.run('INSERT INTO users (username, password, full_name, role, email) VALUES (?, ?, ?, ?, ?)', [
    'admin', 'admin123', 'System Administrator', 'super_admin', 'admin@alrayan.edu.pk'
  ])
  db.run('INSERT INTO users (username, password, full_name, role, email) VALUES (?, ?, ?, ?, ?)', [
    'principal', 'principal123', 'School Principal', 'principal', 'principal@alrayan.edu.pk'
  ])

  const classes = ['Nursery', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10']
  classes.forEach((name) =>
    db.run('INSERT INTO classes (name, section, academic_year) VALUES (?, ?, ?)', [name, 'A', '2025-2026'])
  )

  const demoStaff = [
    ['EMP-001', 'Muhammad Asif', 'teacher', 'Mathematics', '0300-1234567'],
    ['EMP-002', 'Zainab Bibi', 'teacher', 'English', '0301-2345678'],
    ['EMP-003', 'Irfanullah Khan', 'teacher', 'Physics', '0302-3456789'],
    ['EMP-004', 'Fatima Gul', 'teacher', 'Biology', '0303-4567890'],
    ['EMP-005', 'Abdul Hameed', 'teacher', 'Islamiat', '0304-5678901']
  ]
  demoStaff.forEach((s) =>
    db.run('INSERT INTO staff (employee_id, full_name, role, subject, phone) VALUES (?, ?, ?, ?, ?)', s)
  )

  const demoStudents: (number | string)[][] = [
    ['AR-2026-001', 'Ahmad Nawaz', 'Nawaz Khan', 9, 'A', 'male'],
    ['AR-2026-002', 'Zainab Khan', 'Khan Bahadur', 9, 'A', 'female'],
    ['AR-2026-003', 'Ali Hassan', 'Hassan Jan', 10, 'A', 'male'],
    ['AR-2026-004', 'Fatima Bibi', 'Bibi Gul', 8, 'A', 'female'],
    ['AR-2026-005', 'Usman Ghani', 'Abdul Ghani', 7, 'A', 'male']
  ]
  demoStudents.forEach((s) =>
    db.run('INSERT INTO students (admission_no, full_name, father_name, class_id, section, gender) VALUES (?, ?, ?, ?, ?, ?)', s)
  )

  db.run("INSERT INTO settings (key, value) VALUES ('school_name', 'Al-Rayan Education System & Research Center')")
  db.run("INSERT INTO settings (key, value) VALUES ('school_short_name', 'Al-Rayan')")
  db.run("INSERT INTO settings (key, value) VALUES ('school_subtitle', 'Management System')")
  db.run("INSERT INTO settings (key, value) VALUES ('school_logo_initials', 'ار')")
  db.run("INSERT INTO settings (key, value) VALUES ('school_address', 'Buner, Khyber Pakhtunkhwa, Pakistan')")
  db.run("INSERT INTO settings (key, value) VALUES ('academic_year', '2025-2026')")
  db.run("INSERT INTO settings (key, value) VALUES ('db_mode', 'local')")
  db.run("INSERT INTO settings (key, value) VALUES ('splash_enabled', 'true')")
  db.run("INSERT INTO settings (key, value) VALUES ('splash_duration', '3')")
  db.run("INSERT INTO settings (key, value) VALUES ('splash_tagline', 'Excellence in Education')")
  const trialStart = new Date().toISOString().split('T')[0]
  db.run(`INSERT INTO settings (key, value) VALUES ('activation_status', 'trial')`)
  db.run(`INSERT INTO settings (key, value) VALUES ('activation_trial_start', '${trialStart}')`)
  db.run(`INSERT INTO settings (key, value) VALUES ('activation_trial_days', '30')`)
  db.run(`INSERT INTO settings (key, value) VALUES ('activation_key', '')`)
}
