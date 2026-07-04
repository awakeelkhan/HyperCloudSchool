"use strict";
const electron = require("electron");
const electronAPI = {
  ipcRenderer: {
    send(channel, ...args) {
      electron.ipcRenderer.send(channel, ...args);
    },
    sendTo(webContentsId, channel, ...args) {
      const electronVer = process.versions.electron;
      const electronMajorVer = electronVer ? parseInt(electronVer.split(".")[0]) : 0;
      if (electronMajorVer >= 28) {
        throw new Error('"sendTo" method has been removed since Electron 28.');
      } else {
        electron.ipcRenderer.sendTo(webContentsId, channel, ...args);
      }
    },
    sendSync(channel, ...args) {
      return electron.ipcRenderer.sendSync(channel, ...args);
    },
    sendToHost(channel, ...args) {
      electron.ipcRenderer.sendToHost(channel, ...args);
    },
    postMessage(channel, message, transfer) {
      electron.ipcRenderer.postMessage(channel, message, transfer);
    },
    invoke(channel, ...args) {
      return electron.ipcRenderer.invoke(channel, ...args);
    },
    on(channel, listener) {
      electron.ipcRenderer.on(channel, listener);
      return () => {
        electron.ipcRenderer.removeListener(channel, listener);
      };
    },
    once(channel, listener) {
      electron.ipcRenderer.once(channel, listener);
      return () => {
        electron.ipcRenderer.removeListener(channel, listener);
      };
    },
    removeListener(channel, listener) {
      electron.ipcRenderer.removeListener(channel, listener);
      return this;
    },
    removeAllListeners(channel) {
      electron.ipcRenderer.removeAllListeners(channel);
    }
  },
  webFrame: {
    insertCSS(css) {
      return electron.webFrame.insertCSS(css);
    },
    setZoomFactor(factor) {
      if (typeof factor === "number" && factor > 0) {
        electron.webFrame.setZoomFactor(factor);
      }
    },
    setZoomLevel(level) {
      if (typeof level === "number") {
        electron.webFrame.setZoomLevel(level);
      }
    }
  },
  webUtils: {
    getPathForFile(file) {
      return electron.webUtils.getPathForFile(file);
    }
  },
  process: {
    get platform() {
      return process.platform;
    },
    get versions() {
      return process.versions;
    },
    get env() {
      return { ...process.env };
    }
  }
};
const api = {
  auth: {
    login: (username, password) => electron.ipcRenderer.invoke("auth:login", { username, password }),
    logout: () => electron.ipcRenderer.invoke("auth:logout"),
    session: () => electron.ipcRenderer.invoke("auth:session")
  },
  stats: {
    overview: () => electron.ipcRenderer.invoke("stats:overview")
  },
  students: {
    list: (params) => electron.ipcRenderer.invoke("students:list", params),
    getById: (id) => electron.ipcRenderer.invoke("students:getById", id),
    add: (data) => electron.ipcRenderer.invoke("students:add", data),
    edit: (id, data) => electron.ipcRenderer.invoke("students:edit", id, data),
    updateStatus: (id, status, leftDate) => electron.ipcRenderer.invoke("students:updateStatus", id, status, leftDate),
    delete: (id) => electron.ipcRenderer.invoke("students:delete", id)
  },
  staff: {
    list: (params) => electron.ipcRenderer.invoke("staff:list", params),
    getById: (id) => electron.ipcRenderer.invoke("staff:getById", id),
    add: (data) => electron.ipcRenderer.invoke("staff:add", data),
    edit: (id, data) => electron.ipcRenderer.invoke("staff:edit", id, data),
    delete: (id) => electron.ipcRenderer.invoke("staff:delete", id)
  },
  classes: {
    list: () => electron.ipcRenderer.invoke("classes:list"),
    getWithStudents: (classId) => electron.ipcRenderer.invoke("classes:getWithStudents", classId),
    add: (data) => electron.ipcRenderer.invoke("classes:add", data),
    updateTeacher: (classId, teacherId) => electron.ipcRenderer.invoke("classes:updateTeacher", classId, teacherId)
  },
  attendance: {
    getByClassDate: (classId, date) => electron.ipcRenderer.invoke("attendance:getByClassDate", classId, date),
    markBulk: (classId, date, records) => electron.ipcRenderer.invoke("attendance:markBulk", classId, date, records),
    summary: (classId, month) => electron.ipcRenderer.invoke("attendance:summary", classId, month)
  },
  fees: {
    collect: (data) => electron.ipcRenderer.invoke("fees:collect", data),
    listPayments: (params) => electron.ipcRenderer.invoke("fees:listPayments", params)
  },
  users: {
    list: () => electron.ipcRenderer.invoke("users:list"),
    add: (data) => electron.ipcRenderer.invoke("users:add", data),
    edit: (id, data) => electron.ipcRenderer.invoke("users:edit", id, data),
    changePassword: (id, password) => electron.ipcRenderer.invoke("users:changePassword", id, password),
    delete: (id) => electron.ipcRenderer.invoke("users:delete", id)
  },
  settings: {
    get: (key) => electron.ipcRenderer.invoke("settings:get", key),
    set: (key, value) => electron.ipcRenderer.invoke("settings:set", key, value),
    getBranding: () => electron.ipcRenderer.invoke("settings:getBranding"),
    saveGeneral: (data) => electron.ipcRenderer.invoke("settings:saveGeneral", data),
    feeSettings: () => electron.ipcRenderer.invoke("settings:feeSettings"),
    saveFeeSettings: (config) => electron.ipcRenderer.invoke("settings:saveFeeSettings", config),
    classFees: () => electron.ipcRenderer.invoke("settings:classFees"),
    saveClassFee: (classId, monthlyFee) => electron.ipcRenderer.invoke("settings:saveClassFee", classId, monthlyFee)
  },
  activation: {
    status: () => electron.ipcRenderer.invoke("activation:status"),
    activate: (key) => electron.ipcRenderer.invoke("activation:activate", key),
    reset: () => electron.ipcRenderer.invoke("activation:reset"),
    startTrial: () => electron.ipcRenderer.invoke("activation:startTrial")
  },
  splash: {
    getConfig: () => electron.ipcRenderer.invoke("splash:config"),
    setConfig: (config) => electron.ipcRenderer.invoke("splash:setConfig", config)
  },
  kiosk: {
    scan: (admissionNo) => electron.ipcRenderer.invoke("kiosk:scan", admissionNo),
    todayLog: () => electron.ipcRenderer.invoke("kiosk:todayLog"),
    getIdCardData: (studentId) => electron.ipcRenderer.invoke("kiosk:getIdCardData", studentId)
  },
  exams: {
    list: (params) => electron.ipcRenderer.invoke("exams:list", params ?? {}),
    getById: (id) => electron.ipcRenderer.invoke("exams:getById", id),
    schedule: (data) => electron.ipcRenderer.invoke("exams:schedule", data),
    updateStatus: (id, status) => electron.ipcRenderer.invoke("exams:updateStatus", id, status),
    delete: (id) => electron.ipcRenderer.invoke("exams:delete", id),
    saveResults: (examId, results) => electron.ipcRenderer.invoke("exams:saveResults", examId, results),
    getStudentResults: (studentId) => electron.ipcRenderer.invoke("exams:getStudentResults", studentId),
    classResultSummary: (classId, academicYear) => electron.ipcRenderer.invoke("exams:classResultSummary", classId, academicYear)
  },
  evaluations: {
    student: {
      save: (data) => electron.ipcRenderer.invoke("evaluations:student:save", data),
      list: (studentId) => electron.ipcRenderer.invoke("evaluations:student:list", studentId),
      delete: (id) => electron.ipcRenderer.invoke("evaluations:student:delete", id)
    },
    staff: {
      save: (data) => electron.ipcRenderer.invoke("evaluations:staff:save", data),
      list: (staffId) => electron.ipcRenderer.invoke("evaluations:staff:list", staffId),
      delete: (id) => electron.ipcRenderer.invoke("evaluations:staff:delete", id)
    }
  },
  reports: {
    studentEnrollment: (params) => electron.ipcRenderer.invoke("reports:studentEnrollment", params ?? {}),
    staffDirectory: (params) => electron.ipcRenderer.invoke("reports:staffDirectory", params ?? {}),
    feeCollection: (params) => electron.ipcRenderer.invoke("reports:feeCollection", params ?? {}),
    attendanceSummary: (params) => electron.ipcRenderer.invoke("reports:attendanceSummary", params ?? {}),
    examResults: (params) => electron.ipcRenderer.invoke("reports:examResults", params ?? {}),
    classStats: () => electron.ipcRenderer.invoke("reports:classStats")
  },
  leaves: {
    list: (params) => electron.ipcRenderer.invoke("leaves:list", params ?? {}),
    apply: (data) => electron.ipcRenderer.invoke("leaves:apply", data),
    action: (id, action, note, actor) => electron.ipcRenderer.invoke("leaves:action", id, action, note, actor),
    delete: (id) => electron.ipcRenderer.invoke("leaves:delete", id)
  },
  salary: {
    list: (params) => electron.ipcRenderer.invoke("salary:list", params ?? {}),
    generate: (month, year) => electron.ipcRenderer.invoke("salary:generate", month, year),
    save: (data) => electron.ipcRenderer.invoke("salary:save", data),
    markPaid: (id) => electron.ipcRenderer.invoke("salary:markPaid", id),
    delete: (id) => electron.ipcRenderer.invoke("salary:delete", id)
  },
  workflows: {
    list: (params) => electron.ipcRenderer.invoke("workflows:list", params ?? {}),
    sign: (workflowId, stepOrder, action, note, actorName) => electron.ipcRenderer.invoke("workflows:sign", workflowId, stepOrder, action, note, actorName),
    create: (data) => electron.ipcRenderer.invoke("workflows:create", data)
  },
  notices: {
    list: (params) => electron.ipcRenderer.invoke("notices:list", params ?? {}),
    save: (data) => electron.ipcRenderer.invoke("notices:save", data),
    delete: (id) => electron.ipcRenderer.invoke("notices:delete", id),
    acknowledge: (noticeId, signerType, signerName, signerId) => electron.ipcRenderer.invoke("notices:acknowledge", noticeId, signerType, signerName, signerId),
    acks: (noticeId) => electron.ipcRenderer.invoke("notices:acks", noticeId)
  },
  idcard: {
    staff: (staffId) => electron.ipcRenderer.invoke("idcard:staff", staffId)
  },
  activity: {
    recent: () => electron.ipcRenderer.invoke("activity:recent")
  },
  db: {
    remoteConfig: () => electron.ipcRenderer.invoke("db:remoteConfig"),
    saveRemoteConfig: (config) => electron.ipcRenderer.invoke("db:saveRemoteConfig", config),
    testRemote: (config) => electron.ipcRenderer.invoke("db:testRemote", config)
  },
  print: {
    html: (html, title) => electron.ipcRenderer.invoke("print:html", html, title)
  },
  window: {
    minimize: () => electron.ipcRenderer.invoke("window:minimize"),
    maximize: () => electron.ipcRenderer.invoke("window:maximize"),
    close: () => electron.ipcRenderer.invoke("window:close")
  }
};
if (process.contextIsolated) {
  try {
    electron.contextBridge.exposeInMainWorld("electron", electronAPI);
    electron.contextBridge.exposeInMainWorld("api", api);
  } catch (error) {
    console.error(error);
  }
} else {
  window.electron = electronAPI;
  window.api = api;
}
