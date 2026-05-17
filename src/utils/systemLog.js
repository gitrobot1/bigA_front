const STORAGE_KEY = 'biga_system_logs'
const MAX_LOGS = 300

/**
 * @typedef {'info' | 'warn' | 'error'} LogLevel
 */

/**
 * @typedef {Object} SystemLogEntry
 * @property {string} id
 * @property {string} time ISO8601
 * @property {LogLevel} level
 * @property {string} source
 * @property {string} message
 * @property {string | null} [detail]
 * @property {number} [count]
 */

function loadLogs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveLogs(logs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs.slice(0, MAX_LOGS)))
}

/**
 * @param {Object} entry
 * @param {LogLevel} [entry.level]
 * @param {string} entry.source
 * @param {string} entry.message
 * @param {string} [entry.detail]
 * @param {string} [entry.time]
 * @param {string} [entry.id] 相同 id 仅保留一条并更新时间与次数
 */
export function addSystemLog({
  level = 'info',
  source,
  message,
  detail = null,
  time,
  id,
}) {
  const logs = loadLogs()
  const entryId = id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const next = {
    id: entryId,
    time: time || new Date().toISOString(),
    level,
    source,
    message,
    detail,
    count: 1,
  }

  const existIdx = logs.findIndex((l) => l.id === entryId)
  if (existIdx >= 0) {
    const prev = logs[existIdx]
    logs.splice(existIdx, 1)
    next.count = (prev.count || 1) + 1
  }

  logs.unshift(next)
  saveLogs(logs)
  return next
}

/** @returns {SystemLogEntry[]} */
export function getSystemLogs() {
  return loadLogs()
}

export function clearSystemLogs() {
  localStorage.removeItem(STORAGE_KEY)
}
