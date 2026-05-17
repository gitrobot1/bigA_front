<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import { getMarketStatus } from '@/api/market'
import { getHealth } from '@/api/system'
import { syncAllServerLogs } from '@/services/logSync'
import { clearSystemLogs, getSystemLogs } from '@/utils/systemLog'
import { formatDateTime } from '@/utils/format'

const loading = ref(false)
const logs = ref([])
const marketStatus = ref(null)
const healthStatus = ref(null)
const levelFilter = ref('')
const keyword = ref('')

const columns = [
  { name: '时间', prop: 'time' },
  { name: '级别', prop: 'level' },
  { name: '来源', prop: 'source' },
  { name: '消息', prop: 'message' },
  { name: '次数', prop: 'count' },
  { name: '详情', prop: 'detail' },
]

const levelTypeMap = {
  info: 'info',
  warn: 'warning',
  error: 'danger',
}

const levelLabelMap = {
  info: '信息',
  warn: '警告',
  error: '错误',
}

const statusItems = computed(() => {
  const cache = marketStatus.value?.cache || {}
  const refresh = cache.refresh || {}
  return [
    {
      label: '轮询间隔',
      value: `${marketStatus.value?.poll_interval_seconds ?? '-'} 秒`,
    },
    {
      label: '上次刷新',
      value: cache.last_refresh ? formatDateTime(cache.last_refresh) : '-',
    },
    {
      label: '刷新任务',
      value: refresh.status || 'idle',
      type: refresh.status === 'running' ? 'up' : '',
    },
    {
      label: 'Redis',
      value: cache.redis_connected ? '已连接' : '未连接',
      type: cache.redis_connected ? 'success' : 'danger',
    },
    {
      label: '数据库',
      value: cache.database || '-',
    },
    {
      label: '服务健康',
      value: healthStatus.value?.status === 'ok' ? '正常' : '异常',
      type: healthStatus.value?.status === 'ok' ? 'success' : 'danger',
    },
    { label: 'A 股缓存', value: cache.quote_count ?? 0 },
    { label: '指数缓存', value: cache.index_count ?? 0 },
    { label: '全球股指', value: cache.global_index_count ?? 0 },
    { label: '债券收益率', value: cache.bond_yield_count ?? 0 },
  ]
})

const filteredLogs = computed(() => {
  let list = logs.value
  if (levelFilter.value) {
    list = list.filter((l) => l.level === levelFilter.value)
  }
  const kw = keyword.value.trim().toLowerCase()
  if (kw) {
    list = list.filter(
      (l) =>
        l.message?.toLowerCase().includes(kw) ||
        l.source?.toLowerCase().includes(kw) ||
        l.detail?.toLowerCase().includes(kw),
    )
  }
  return list
})

const hasServerError = computed(() => Boolean(marketStatus.value?.cache?.last_error))

function reloadLocal() {
  logs.value = getSystemLogs()
}

async function loadPage() {
  loading.value = true
  try {
    await syncAllServerLogs()
    const [status, health] = await Promise.all([getMarketStatus(), getHealth()])
    marketStatus.value = status
    healthStatus.value = health
    reloadLocal()
  } finally {
    loading.value = false
  }
}

async function handleClear() {
  await ElMessageBox.confirm('确定清空本地事件日志？', '提示', { type: 'warning' })
  clearSystemLogs()
  reloadLocal()
  ElMessage.success('已清空')
}

onMounted(loadPage)
</script>

<template>
  <div v-loading="loading" class="page monitor-page">
    <el-card shadow="never" class="status-card">
      <h3 class="section-title">服务连接与缓存</h3>
      <el-row :gutter="12">
        <el-col
          v-for="item in statusItems"
          :key="item.label"
          :xs="12"
          :sm="8"
          :md="6"
          :lg="3"
        >
          <div class="stat-item">
            <p class="stat-label">{{ item.label }}</p>
            <p class="stat-value" :class="item.type">{{ item.value }}</p>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <el-alert
      v-if="hasServerError"
      type="error"
      :closable="false"
      show-icon
      class="status-alert"
      title="行情服务最近错误"
      :description="marketStatus.cache.last_error"
    />

    <el-card shadow="never" class="toolbar-card">
      <h3 class="section-title">事件日志</h3>
      <div class="toolbar">
        <div class="filters">
          <el-select v-model="levelFilter" placeholder="全部级别" clearable style="width: 120px">
            <el-option label="信息" value="info" />
            <el-option label="警告" value="warn" />
            <el-option label="错误" value="error" />
          </el-select>
          <el-input
            v-model="keyword"
            placeholder="搜索消息 / 来源 / 详情"
            clearable
            style="width: 240px"
          />
        </div>
        <div class="actions">
          <el-button @click="loadPage">刷新监控</el-button>
          <el-button type="danger" plain @click="handleClear">清空日志</el-button>
        </div>
      </div>
      <p class="hint">
        记录行情服务错误、健康检查、API 请求失败与手动刷新结果；数据保存在浏览器本地。
      </p>
    </el-card>

    <el-card shadow="never">
      <ProTable
        :columns="columns"
        :data="filteredLogs"
        stripe
        border
        empty-text="暂无事件日志，点击「刷新监控」拉取最新状态"
      >
        <template #time="{ value }">
          {{ formatDateTime(value) }}
        </template>
        <template #level="{ value }">
          <el-tag :type="levelTypeMap[value] || 'info'" size="small">
            {{ levelLabelMap[value] || value }}
          </el-tag>
        </template>
        <template #message="{ value }">
          <span class="log-message">{{ value }}</span>
        </template>
        <template #count="{ value }">
          {{ value > 1 ? `×${value}` : '1' }}
        </template>
        <template #detail="{ value }">
          <span class="log-detail">{{ value || '-' }}</span>
        </template>
      </ProTable>
    </el-card>
  </div>
</template>

<style scoped>
.page {
  padding: 4px 0 24px;
}

.section-title {
  font-size: 0.95rem;
  font-weight: 600;
  margin: 0 0 12px;
  color: var(--text);
}

.status-card {
  margin-bottom: 16px;
}

.stat-item {
  padding: 12px 14px;
  background: var(--bg-subtle);
  border-radius: 8px;
  border: 1px solid var(--border-light);
  margin-bottom: 12px;
  min-height: 72px;
}

.stat-label {
  font-size: 0.75rem;
  color: var(--muted);
  margin-bottom: 6px;
}

.stat-value {
  font-size: 1rem;
  font-weight: 600;
  word-break: break-all;
  color: var(--text);
}

.stat-value.success {
  color: var(--down);
}

.stat-value.danger {
  color: var(--up);
}

.stat-value.up {
  color: var(--up);
}

.status-alert {
  margin-bottom: 16px;
}

.toolbar-card {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}

.filters,
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.hint {
  margin: 0;
  font-size: 0.8rem;
  color: var(--muted);
}

.log-message {
  word-break: break-all;
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 0.85rem;
}

.log-detail {
  color: var(--muted);
  font-size: 0.8rem;
  word-break: break-all;
}
</style>
