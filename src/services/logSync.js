import { fetchMarketStatus } from '@/composables/useMarketStatus'
import { getHealth } from '@/api/system'
import { addSystemLog } from '@/utils/systemLog'

/** 同步后端行情服务最近错误（按刷新时间去重） */
export async function syncMarketStatusLog() {
  const status = await fetchMarketStatus()
  const cache = status?.cache || {}
  const err = cache.last_error
  const refreshAt = cache.last_refresh

  if (err) {
    addSystemLog({
      id: `market-error:${refreshAt || err}`,
      level: 'error',
      source: '行情服务',
      message: err,
      time: refreshAt || undefined,
      detail: `缓存 ${cache.quote_count ?? 0} 条 · 轮询 ${status.poll_interval_seconds}s · Redis ${cache.redis_connected ? '已连接' : '未连接'}`,
    })
  }

  return status
}

/** 健康检查写入日志 */
export async function syncHealthLog() {
  try {
    const health = await getHealth()
    // 兼容扩展字段 database_ok、last_refresh 等；仍以 status === 'ok' 为主
    const ok = health.status === 'ok' && health.redis !== false
    addSystemLog({
      id: `health:${health.status}:${health.redis}`,
      level: ok ? 'info' : 'warn',
      source: '健康检查',
      message: ok ? '服务运行正常' : '健康检查存在异常',
      detail: JSON.stringify(health),
    })
    return health
  } catch (e) {
    addSystemLog({
      level: 'error',
      source: '健康检查',
      message: '无法连接后端服务',
      detail: e?.message || String(e),
    })
    throw e
  }
}

/** 拉取并汇总服务端状态到日志 */
export async function syncAllServerLogs() {
  await syncHealthLog()
  return syncMarketStatusLog()
}
