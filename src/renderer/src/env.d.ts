/// <reference types="vite/client" />

export interface User {
  id: number
  username: string
  name: string
  role: string
  email?: string
}

export interface StatsOverview {
  students: number
  teachers: number
  classes: number
  feesThisMonth: number
  attendance: number
}

export interface Student {
  id: number
  admission_no: string
  full_name: string
  father_name: string
  mother_name?: string
  class_id: number
  class_name?: string
  section: string
  roll_no?: string
  date_of_birth?: string
  gender: string
  phone?: string
  guardian_phone?: string
  address?: string
  admission_date?: string
  left_date?: string
  monthly_fee?: number
  blood_group?: string
  emergency_contact?: string
  notes?: string
  is_active: number
  created_at: string
}

export interface StudentDetail extends Student {
  fees: FeePayment[]
  feeByYear: { year: string; total: number; payments: number }[]
  classmates: number
  monthlyAttendance: { month: string; total: number; present: number }[]
  attendanceStats: { total: number; present: number; rate: number }
  class_name?: string
  class_section?: string
  academic_year?: string
  teacher_name?: string
  teacher_phone?: string
  teacher_subject?: string
}

export interface StaffMember {
  id: number
  employee_id: string
  full_name: string
  role: string
  designation?: string
  subject?: string
  phone?: string
  email?: string
  cnic?: string
  joining_date?: string
  salary?: number
  address?: string
  blood_group?: string
  notes?: string
  is_active: number
}

export interface StaffDetail extends StaffMember {
  classes: (ClassItem & { student_count?: number })[]
  totalStudents: number
  sessionCount: number
  attendanceSummary: { month: string; total: number; present: number }[]
}

export interface ClassItem {
  id: number
  name: string
  section?: string
  class_teacher?: number
  teacher_name?: string
  teacher_subject?: string
  academic_year?: string
  room?: string
  capacity?: number
}

export interface ClassStudent extends Student {
  att_total: number
  att_present: number
  total_paid: number
  payment_count: number
}

export interface ClassAlumni {
  id: number
  admission_no: string
  full_name: string
  father_name?: string
  roll_no?: string
  gender: string
  admission_date?: string
  left_date?: string
  is_active: number
}

export interface ClassDetail extends ClassItem {
  students: ClassStudent[]
  studentCount: number
  alumni: ClassAlumni[]
  alumniCount: number
  maleCount: number
  femaleCount: number
  teacher_id?: number
  teacher_phone?: string
  teacher_email?: string
  teacher_designation?: string
  teacher_joining?: string
  teacher_emp_id?: string
  teacher_address?: string
  teacher_blood_group?: string
  feeStats: { monthly_expected: number; collected_this_month: number }
  attendanceDays: { date: string; total: number; present: number; absent: number }[]
}

export interface AttendanceEntry {
  id: number
  full_name: string
  admission_no: string
  roll_no?: string
  status: string | null
}

export interface FeePayment {
  id: number
  student_id: number
  full_name: string
  admission_no: string
  amount: number
  month: string
  year: string
  payment_date: string
  payment_method: string
  receipt_no: string
  remarks?: string
}

export interface UserAccount {
  id: number
  username: string
  full_name: string
  role: string
  email?: string
  is_active: number
  created_at: string
  last_login?: string
}

export interface KioskStudent {
  id: number
  admission_no: string
  full_name: string
  father_name?: string
  gender?: string
  blood_group?: string
  class_name?: string
  class_section?: string
  class_id?: number
  phone?: string
  guardian_phone?: string
}

export interface KioskScanResult {
  success: boolean
  already?: boolean
  student?: KioskStudent
  status?: string
  time?: string
  error?: string
}

export interface IdCardBranding {
  name: string
  address: string
  phone: string
  initials: string
}

export interface Exam {
  id: number
  title: string
  exam_type: string
  class_id?: number
  class_name?: string
  class_section?: string
  subject: string
  exam_date: string
  start_time?: string
  duration_min?: number
  total_marks: number
  passing_marks: number
  academic_year?: string
  term?: string
  status: 'scheduled' | 'ongoing' | 'completed' | 'cancelled'
  venue?: string
  examiner_name?: string
  notes?: string
  results_entered?: number
  class_size?: number
  created_at?: string
}

export interface ExamResult {
  id?: number
  exam_id: number
  student_id: number
  full_name?: string
  admission_no?: string
  roll_no?: string
  father_name?: string
  marks_obtained: number | null
  grade?: string
  remarks?: string
  is_absent: number
}

export interface ExamDetail extends Exam {
  results: ExamResult[]
  stats: {
    total: number
    appeared: number
    absent: number
    passed: number
    highest: number
    lowest: number
    average: number
  }
}

export interface StudentEvaluation {
  id?: number
  student_id: number
  term: string
  academic_year?: string
  eval_date?: string
  conduct: number
  academic_effort: number
  cocurricular: number
  punctuality: number
  hygiene: number
  overall_grade?: string
  teacher_remarks?: string
  teacher_name?: string
  teacher_signed?: number
  principal_comments?: string
  principal_signed?: number
  created_at?: string
}

export interface StaffEvaluation {
  id?: number
  staff_id: number
  period: string
  academic_year?: string
  eval_date?: string
  teaching_quality: number
  punctuality: number
  student_relations: number
  admin_compliance: number
  professional_dev: number
  overall_grade?: string
  evaluator_remarks?: string
  principal_comments?: string
  principal_signed?: number
  created_at?: string
}

export interface BrandingSettings {
  school_name: string
  school_short_name: string
  school_subtitle: string
  school_logo_initials: string
  school_address: string
  academic_year: string
}

export interface ActivationStatus {
  status: 'activated' | 'trial' | 'expired'
  daysLeft: number | null
  key: string
}

export interface SplashConfig {
  enabled: boolean
  duration: number
  tagline: string
  schoolName: string
}

declare global {
  interface Window {
    api: {
      auth: {
        login: (
          username: string,
          password: string
        ) => Promise<{ success: boolean; user?: User; error?: string }>
        logout: () => Promise<{ success: boolean }>
        session: () => Promise<{ loggedIn: boolean; user: User | null }>
      }
      stats: {
        overview: () => Promise<{ success: boolean; data: StatsOverview }>
      }
      students: {
        list: (params: { page?: number; limit?: number; search?: string; class_id?: number | null; gender?: string; status?: 'active' | 'inactive' | 'all' }) => Promise<{ success: boolean; data: Student[]; total: number }>
        getById: (id: number) => Promise<{ success: boolean; data: StudentDetail }>
        add: (data: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
        edit: (id: number, data: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
        updateStatus: (id: number, status: number, leftDate: string | null) => Promise<{ success: boolean }>
        delete: (id: number) => Promise<{ success: boolean }>
      }
      staff: {
        list: (params?: { search?: string }) => Promise<{ success: boolean; data: StaffMember[] }>
        getById: (id: number) => Promise<{ success: boolean; data: StaffDetail }>
        add: (data: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
        edit: (id: number, data: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
        delete: (id: number) => Promise<{ success: boolean }>
      }
      classes: {
        list: () => Promise<{ success: boolean; data: ClassItem[] }>
        getWithStudents: (classId: number) => Promise<{ success: boolean; data: ClassDetail; error?: string }>
        add: (data: Record<string, unknown>) => Promise<{ success: boolean; error?: string }>
        updateTeacher: (classId: number, teacherId: number | null) => Promise<{ success: boolean; error?: string }>
      }
      attendance: {
        getByClassDate: (classId: number, date: string) => Promise<{ success: boolean; data: AttendanceEntry[] }>
        markBulk: (classId: number, date: string, records: { studentId: number; status: string }[]) => Promise<{ success: boolean; count?: number }>
        summary: (classId: number, month: string) => Promise<{ success: boolean; data: unknown[] }>
      }
      fees: {
        collect: (data: Record<string, unknown>) => Promise<{ success: boolean; receipt_no?: string; error?: string }>
        listPayments: (params?: { studentId?: number; limit?: number }) => Promise<{ success: boolean; data: FeePayment[] }>
      }
      users: {
        list: () => Promise<{ success: boolean; data: UserAccount[] }>
        add: (data: Record<string, string>) => Promise<{ success: boolean; error?: string }>
        edit: (id: number, data: Record<string, string>) => Promise<{ success: boolean; error?: string }>
        changePassword: (id: number, password: string) => Promise<{ success: boolean; error?: string }>
        delete: (id: number) => Promise<{ success: boolean }>
      }
      settings: {
        get: (key: string) => Promise<string | null>
        set: (key: string, value: string) => Promise<{ success: boolean }>
        getBranding: () => Promise<{ success: boolean; data: BrandingSettings }>
        saveGeneral: (data: Record<string, string>) => Promise<{ success: boolean; error?: string }>
        feeSettings: () => Promise<{ success: boolean; data: { default_monthly_fee: string; late_fee_percent: string; late_fee_after_day: string; fee_notes: string }; error?: string }>
        saveFeeSettings: (config: { default_monthly_fee: string; late_fee_percent: string; late_fee_after_day: string; fee_notes: string }) => Promise<{ success: boolean; error?: string }>
        classFees: () => Promise<{ success: boolean; data: { class_id: number; class_name: string; section: string; monthly_fee: string }[]; error?: string }>
        saveClassFee: (classId: number, monthlyFee: string) => Promise<{ success: boolean; error?: string }>
      }
      activation: {
        status: () => Promise<ActivationStatus>
        activate: (key: string) => Promise<{ success: boolean; message: string }>
        reset: () => Promise<{ success: boolean }>
        startTrial: () => Promise<{ success: boolean }>
      }
      splash: {
        getConfig: () => Promise<SplashConfig>
        setConfig: (config: { enabled: boolean; duration: number; tagline: string }) => Promise<{ success: boolean }>
      }
      kiosk: {
        scan: (admissionNo: string) => Promise<KioskScanResult>
        todayLog: () => Promise<{ success: boolean; data: (KioskStudent & { status: string; created_at: string })[]; total: number; present: number }>
        getIdCardData: (studentId: number) => Promise<{ success: boolean; student?: Record<string, unknown>; branding?: IdCardBranding; error?: string }>
      }
      exams: {
        list: (params?: { class_id?: number | null; status?: string; academic_year?: string }) => Promise<{ success: boolean; data: Exam[] }>
        getById: (id: number) => Promise<{ success: boolean; data: ExamDetail }>
        schedule: (data: Record<string, unknown>) => Promise<{ success: boolean; id?: number; error?: string }>
        updateStatus: (id: number, status: string) => Promise<{ success: boolean }>
        delete: (id: number) => Promise<{ success: boolean }>
        saveResults: (examId: number, results: { student_id: number; marks_obtained: number | null; is_absent: boolean; remarks?: string }[]) => Promise<{ success: boolean; error?: string }>
        getStudentResults: (studentId: number) => Promise<{ success: boolean; data: (ExamResult & Exam)[] }>
        classResultSummary: (classId: number, academicYear: string) => Promise<{ success: boolean; data: unknown[] }>
      }
      evaluations: {
        student: {
          save: (data: Record<string, unknown>) => Promise<{ success: boolean; id?: number; error?: string }>
          list: (studentId: number) => Promise<{ success: boolean; data: StudentEvaluation[] }>
          delete: (id: number) => Promise<{ success: boolean }>
        }
        staff: {
          save: (data: Record<string, unknown>) => Promise<{ success: boolean; id?: number; error?: string }>
          list: (staffId: number) => Promise<{ success: boolean; data: StaffEvaluation[] }>
          delete: (id: number) => Promise<{ success: boolean }>
        }
      }
      reports: {
        studentEnrollment: (params?: { class_id?: number | null; gender?: string; status?: string; academic_year?: string }) => Promise<{ success: boolean; data: Record<string, unknown>[]; error?: string }>
        staffDirectory: (params?: { role?: string }) => Promise<{ success: boolean; data: Record<string, unknown>[]; error?: string }>
        feeCollection: (params?: { month?: string; year?: string; class_id?: number | null }) => Promise<{ success: boolean; data: Record<string, unknown>[]; total: number; error?: string }>
        attendanceSummary: (params?: { class_id?: number | null; month?: string }) => Promise<{ success: boolean; data: Record<string, unknown>[]; error?: string }>
        examResults: (params?: { class_id?: number | null; academic_year?: string; exam_type?: string }) => Promise<{ success: boolean; data: Record<string, unknown>[]; error?: string }>
        classStats: () => Promise<{ success: boolean; data: Record<string, unknown>[]; error?: string }>
      }
      leaves: {
        list: (params?: { staff_id?: number; status?: string }) => Promise<{ success: boolean; data: Record<string, unknown>[] }>
        apply: (data: Record<string, unknown>) => Promise<{ success: boolean; id?: number; error?: string }>
        action: (id: number, action: string, note: string, actor: string) => Promise<{ success: boolean; error?: string }>
        delete: (id: number) => Promise<{ success: boolean }>
      }
      salary: {
        list: (params?: { month?: string; year?: string; staff_id?: number }) => Promise<{ success: boolean; data: Record<string, unknown>[] }>
        generate: (month: string, year: string) => Promise<{ success: boolean; generated: number; error?: string }>
        save: (data: Record<string, unknown>) => Promise<{ success: boolean; id?: number; error?: string }>
        markPaid: (id: number) => Promise<{ success: boolean }>
        delete: (id: number) => Promise<{ success: boolean }>
      }
      workflows: {
        list: (params?: { type?: string; status?: string }) => Promise<{ success: boolean; data: Record<string, unknown>[] }>
        sign: (workflowId: number, stepOrder: number, action: string, note: string, actorName: string) => Promise<{ success: boolean; error?: string }>
        create: (data: Record<string, unknown>) => Promise<{ success: boolean; id?: number; error?: string }>
      }
      notices: {
        list: (params?: { audience?: string }) => Promise<{ success: boolean; data: Record<string, unknown>[] }>
        save: (data: Record<string, unknown>) => Promise<{ success: boolean; id?: number; error?: string }>
        delete: (id: number) => Promise<{ success: boolean }>
        acknowledge: (noticeId: number, signerType: string, signerName: string, signerId: number | null) => Promise<{ success: boolean }>
        acks: (noticeId: number) => Promise<{ success: boolean; data: Record<string, unknown>[] }>
      }
      idcard: {
        staff: (staffId: number) => Promise<{ success: boolean; staff?: Record<string, unknown>; branding?: IdCardBranding; error?: string }>
      }
      db: {
        remoteConfig: () => Promise<{ success: boolean; data: { host: string; port: string; username: string; password: string; database: string; enabled: boolean }; error?: string }>
        saveRemoteConfig: (config: { host: string; port: string; username: string; password: string; database: string; enabled: boolean }) => Promise<{ success: boolean; error?: string }>
        testRemote: (config: { host: string; port: string }) => Promise<{ success: boolean; message: string }>
      }
      activity: {
        recent: () => Promise<{ success: boolean; data: { text: string; time: string; module: string; dot: string }[] }>
      }
      print: {
        html: (html: string, title?: string) => Promise<{ success: boolean }>
      }
      window: {
        minimize: () => Promise<void>
        maximize: () => Promise<void>
        close: () => Promise<void>
      }
    }
  }
}
