type Level = 'debug' | 'info' | 'warn' | 'error'

export interface LogEntry {
  ts: number
  level: Level
  scope: string
  msg: string
  data?: unknown
}

const RING_SIZE = 200
const ring: LogEntry[] = []

function push(level: Level, scope: string, msg: string, data?: unknown) {
  const entry: LogEntry = { ts: Date.now(), level, scope, msg, data }
  ring.push(entry)
  if (ring.length > RING_SIZE) ring.shift()
  const c = console[level === 'debug' ? 'log' : level]
  c(`[${scope}]`, msg, data ?? '')
}

export const log = {
  debug: (scope: string, msg: string, data?: unknown) => push('debug', scope, msg, data),
  info: (scope: string, msg: string, data?: unknown) => push('info', scope, msg, data),
  warn: (scope: string, msg: string, data?: unknown) => push('warn', scope, msg, data),
  error: (scope: string, msg: string, data?: unknown) => push('error', scope, msg, data),
}

export function getLogs(): readonly LogEntry[] {
  return ring
}
