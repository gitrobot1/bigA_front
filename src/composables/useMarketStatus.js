import { computed, ref } from 'vue'
import { getMarketSummary } from '@/api/market'
import { formatDateTime } from '@/utils/format'

const status = ref(null)
const loading = ref(false)
let pollTimer = null
let pollRefCount = 0

/** 将 /market/summary 归一为与 /market/status 相近的结构，便于顶栏与监控页复用 */
export function normalizeMarketSummary(summary) {
  if (!summary) return null
  const cache = { ...(summary.cache || {}) }
  if (summary.refresh) {
    cache.refresh = summary.refresh
  }
  return {
    poll_interval_seconds: summary.poll_interval_seconds,
    macro_refresh_every_n_polls: summary.macro_refresh_every_n_polls,
    indices: summary.indices || [],
    cache,
  }
}

export async function fetchMarketStatus() {
  loading.value = true
  try {
    const summary = await getMarketSummary()
    status.value = normalizeMarketSummary(summary)
  } catch {
    status.value = null
  } finally {
    loading.value = false
  }
  return status.value
}

/** @returns {Promise<{ indices: Array, cache: object, poll_interval_seconds: number } | null>} */
export async function fetchMarketSummary() {
  const normalized = await fetchMarketStatus()
  if (!normalized) return null
  return {
    indices: normalized.indices,
    cache: normalized.cache,
    poll_interval_seconds: normalized.poll_interval_seconds,
    macro_refresh_every_n_polls: normalized.macro_refresh_every_n_polls,
  }
}

function startPolling(intervalMs = 30000) {
  if (pollTimer) return
  pollTimer = setInterval(() => {
    fetchMarketStatus().catch(() => {})
  }, intervalMs)
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

/** @param {{ poll?: boolean, intervalMs?: number }} [options] */
export function useMarketStatus(options = {}) {
  const { poll = false, intervalMs = 30000 } = options

  if (poll) {
    pollRefCount += 1
    if (pollRefCount === 1) {
      fetchMarketStatus().catch(() => {})
      startPolling(intervalMs)
    }
  }

  const cache = computed(() => status.value?.cache || {})
  const indices = computed(() => status.value?.indices || [])
  const lastRefresh = computed(() => cache.value.last_refresh || '')
  const lastRefreshText = computed(() =>
    lastRefresh.value ? formatDateTime(lastRefresh.value) : '尚未刷新',
  )
  const lastError = computed(() => cache.value.last_error || '')
  const quoteCount = computed(() => cache.value.quote_count ?? 0)
  const refreshRunning = computed(() => {
    const r = cache.value.refresh || status.value?.refresh
    return r?.status === 'running'
  })

  const statusLevel = computed(() => {
    if (!status.value) return 'unknown'
    if (lastError.value) return 'error'
    if (refreshRunning.value) return 'running'
    return 'ok'
  })

  const statusLabel = computed(() => {
    if (statusLevel.value === 'unknown') return '行情状态未知'
    if (statusLevel.value === 'error') return '上次刷新异常'
    if (statusLevel.value === 'running') return '正在刷新行情'
    return '行情服务正常'
  })

  return {
    status,
    loading,
    cache,
    indices,
    lastRefresh,
    lastRefreshText,
    lastError,
    quoteCount,
    refreshRunning,
    statusLevel,
    statusLabel,
    fetchMarketStatus,
    fetchMarketSummary,
  }
}

export function teardownMarketStatusPoll() {
  pollRefCount = Math.max(0, pollRefCount - 1)
  if (pollRefCount === 0) stopPolling()
}
