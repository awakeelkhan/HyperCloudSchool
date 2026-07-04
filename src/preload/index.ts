import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  auth: {
    login: (username: string, password: string) =>
      ipcRenderer.invoke('auth:login', { username, password }),
    logout: () => ipcRenderer.invoke('auth:logout'),
    session: () => ipcRenderer.invoke('auth:session')
  },
  stats: {
    overview: () => ipcRenderer.invoke('stats:overview')
  },
  students: {
    list: (params: { page?: number; limit?: number; search?: string }) =>
      ipcRenderer.invoke('students:list', params),
    getById: (id: number) => ipcRenderer.invoke('students:getById', id),
    add: (data: Record<string, unknown>) => ipcRenderer.invoke('students:add', data),
    edit: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('students:edit', id, data),
    updateStatus: (id: number, status: number, leftDate: string | null) => ipcRenderer.invoke('students:updateStatus', id, status, leftDate),
    delete: (id: number) => ipcRenderer.invoke('students:delete', id)
  },
  staff: {
    list: (params?: { search?: string }) => ipcRenderer.invoke('staff:list', params),
    getById: (id: number) => ipcRenderer.invoke('staff:getById', id),
    add: (data: Record<string, unknown>) => ipcRenderer.invoke('staff:add', data),
    edit: (id: number, data: Record<string, unknown>) => ipcRenderer.invoke('staff:edit', id, data),
    delete: (id: number) => ipcRenderer.invoke('staff:delete', id)
  },
  classes: {
    list: () => ipcRenderer.invoke('classes:list'),
    getWithStudents: (classId: number) => ipcRenderer.invoke('classes:getWithStudents', classId),
    add: (data: Record<string, unknown>) => ipcRenderer.invoke('classes:add', data),
    updateTeacher: (classId: number, teacherId: number | null) => ipcRenderer.invoke('classes:updateTeacher', classId, teacherId)
  },
  attendance: {
    getByClassDate: (classId: number, date: string) => ipcRenderer.invoke('attendance:getByClassDate', classId, date),
    markBulk: (classId: number, date: string, records: { studentId: number; status: string }[]) =>
      ipcRenderer.invoke('attendance:markBulk', classId, date, records),
    summary: (classId: number, month: string) => ipcRenderer.invoke('attendance:summary', classId, month)
  },
  fees: {
    collect: (data: Record<string, unknown>) => ipcRenderer.invoke('fees:collect', data),
    listPayments: (params?: { studentId?: number; limit?: number }) => ipcRenderer.invoke('fees:listPayments', params)
  },
  users: {
    list: () => ipcRenderer.invoke('users:list'),
    add: (data: Record<string, string>) => ipcRenderer.invoke('users:add', data),
    edit: (id: number, data: Record<string, string>) => ipcRenderer.invoke('users:edit', id, data),
    changePassword: (id: number, password: string) => ipcRenderer.invoke('users:changePassword', id, password),
    delete: (id: number) => ipcRenderer.invoke('users:delete', id)
  },
  settings: {
    get: (key: string) => ipcRenderer.invoke('settings:get', key),
    set: (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value),
    getBranding: () => ipcRenderer.invoke('settings:getBranding'),
    saveGeneral: (data: Record<string, string>) => ipcRenderer.invoke('settings:saveGeneral', data),
    feeSettings: () => ipcRenderer.invoke('settings:feeSettings'),
    saveFeeSettings: (config: { default_monthly_fee: string; late_fee_percent: string; late_fee_after_day: string; fee_notes: string }) =>
      ipcRenderer.invoke('settings:saveFeeSettings', config),
    classFees: () => ipcRenderer.invoke('settings:classFees'),
    saveClassFee: (classId: number, monthlyFee: string) => ipcRenderer.invoke('settings:saveClassFee', classId, monthlyFee)
  },
  activation: {
    status: () => ipcRenderer.invoke('activation:status'),
    activate: (key: string) => ipcRenderer.invoke('activation:activate', key),
    reset: () => ipcRenderer.invoke('activation:reset'),
    startTrial: () => ipcRenderer.invoke('activation:startTrial')
  },
  splash: {
    getConfig: () => ipcRenderer.invoke('splash:config'),
    setConfig: (config: { enabled: boolean; duration: number; tagline: string }) =>
      ipcRenderer.invoke('splash:setConfig', config)
  },
  kiosk: {
    scan: (admissionNo: string) => ipcRenderer.invoke('kiosk:scan', admissionNo),
    todayLog: () => ipcRenderer.invoke('kiosk:todayLog'),
    getIdCardData: (studentId: number) => ipcRenderer.invoke('kiosk:getIdCardData', studentId),
  },
  exams: {
    list: (params?: { class_id?: number | null; status?: string; academic_year?: string }) => ipcRenderer.invoke('exams:list', params ?? {}),
    getById: (id: number) => ipcRenderer.invoke('exams:getById', id),
    schedule: (data: Record<string, unknown>) => ipcRenderer.invoke('exams:schedule', data),
    updateStatus: (id: number, status: string) => ipcRenderer.invoke('exams:updateStatus', id, status),
    delete: (id: number) => ipcRenderer.invoke('exams:delete', id),
    saveResults: (examId: number, results: { student_id: number; marks_obtained: number | null; is_absent: boolean; remarks?: string }[]) =>
      ipcRenderer.invoke('exams:saveResults', examId, results),
    getStudentResults: (studentId: number) => ipcRenderer.invoke('exams:getStudentResults', studentId),
    classResultSummary: (classId: number, academicYear: string) => ipcRenderer.invoke('exams:classResultSummary', classId, academicYear)
  },
  evaluations: {
    student: {
      save: (data: Record<string, unknown>) => ipcRenderer.invoke('evaluations:student:save', data),
      list: (studentId: number) => ipcRenderer.invoke('evaluations:student:list', studentId),
      delete: (id: number) => ipcRenderer.invoke('evaluations:student:delete', id)
    },
    staff: {
      save: (data: Record<string, unknown>) => ipcRenderer.invoke('evaluations:staff:save', data),
      list: (staffId: number) => ipcRenderer.invoke('evaluations:staff:list', staffId),
      delete: (id: number) => ipcRenderer.invoke('evaluations:staff:delete', id)
    }
  },
  reports: {
    studentEnrollment: (params?: Record<string, unknown>) => ipcRenderer.invoke('reports:studentEnrollment', params ?? {}),
    staffDirectory: (params?: Record<string, unknown>) => ipcRenderer.invoke('reports:staffDirectory', params ?? {}),
    feeCollection: (params?: Record<string, unknown>) => ipcRenderer.invoke('reports:feeCollection', params ?? {}),
    attendanceSummary: (params?: Record<string, unknown>) => ipcRenderer.invoke('reports:attendanceSummary', params ?? {}),
    examResults: (params?: Record<string, unknown>) => ipcRenderer.invoke('reports:examResults', params ?? {}),
    classStats: () => ipcRenderer.invoke('reports:classStats'),
  },
  leaves: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('leaves:list', params ?? {}),
    apply: (data: Record<string, unknown>) => ipcRenderer.invoke('leaves:apply', data),
    action: (id: number, action: string, note: string, actor: string) => ipcRenderer.invoke('leaves:action', id, action, note, actor),
    delete: (id: number) => ipcRenderer.invoke('leaves:delete', id),
  },
  salary: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('salary:list', params ?? {}),
    generate: (month: string, year: string) => ipcRenderer.invoke('salary:generate', month, year),
    save: (data: Record<string, unknown>) => ipcRenderer.invoke('salary:save', data),
    markPaid: (id: number) => ipcRenderer.invoke('salary:markPaid', id),
    delete: (id: number) => ipcRenderer.invoke('salary:delete', id),
  },
  workflows: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('workflows:list', params ?? {}),
    sign: (workflowId: number, stepOrder: number, action: string, note: string, actorName: string) => ipcRenderer.invoke('workflows:sign', workflowId, stepOrder, action, note, actorName),
    create: (data: Record<string, unknown>) => ipcRenderer.invoke('workflows:create', data),
  },
  notices: {
    list: (params?: Record<string, unknown>) => ipcRenderer.invoke('notices:list', params ?? {}),
    save: (data: Record<string, unknown>) => ipcRenderer.invoke('notices:save', data),
    delete: (id: number) => ipcRenderer.invoke('notices:delete', id),
    acknowledge: (noticeId: number, signerType: string, signerName: string, signerId: number | null) => ipcRenderer.invoke('notices:acknowledge', noticeId, signerType, signerName, signerId),
    acks: (noticeId: number) => ipcRenderer.invoke('notices:acks', noticeId),
  },
  idcard: {
    staff: (staffId: number) => ipcRenderer.invoke('idcard:staff', staffId),
  },
  activity: {
    recent: () => ipcRenderer.invoke('activity:recent'),
  },
  db: {
    remoteConfig: () => ipcRenderer.invoke('db:remoteConfig'),
    saveRemoteConfig: (config: { host: string; port: string; username: string; password: string; database: string; enabled: boolean }) =>
      ipcRenderer.invoke('db:saveRemoteConfig', config),
    testRemote: (config: { host: string; port: string }) => ipcRenderer.invoke('db:testRemote', config)
  },
  print: {
    html: (html: string, title?: string) => ipcRenderer.invoke('print:html', html, title)
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close')
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (for non-isolated contexts)
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}
