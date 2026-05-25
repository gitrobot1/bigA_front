<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import ProDialog from '@/components/ProDialog/index.vue'
import PageHeader from '@/components/PageHeader.vue'
import PageSection from '@/components/PageSection.vue'
import { getAlerts, createAlert, deleteAlert, getAlertEvents } from '@/api/alerts'
import { searchSymbols } from '@/api/market'
import {
  ASSET_TYPES,
  ASSET_TYPE_MAP,
  ALERT_CONDITIONS,
  ALERT_CONDITION_MAP,
} from '@/constants/enums'
import { formatDateTime, formatPct, formatPrice, pctClass } from '@/utils/format'
import { getApiErrorMessage } from '@/utils/apiError'

const loading = ref(false)
const alerts = ref([])
const events = ref([])
const dialogVisible = ref(false)
const searchLoading = ref(false)
const searchOptions = ref([])

const form = ref({
  symbol: '',
  asset_type: 'stock',
  name: '',
  condition_type: 'change_pct_below',
  threshold: -3,
})

const alertFields = [
  {
    name: '资产类型',
    prop: 'asset_type',
    type: 'select',
    options: ASSET_TYPES.map((t) => ({ label: t.label, value: t.value })),
  },
  { name: '标的代码', prop: 'symbol', placeholder: '如 600519' },
  { name: '显示名称', prop: 'name', placeholder: '可选' },
  {
    name: '触发条件',
    prop: 'condition_type',
    type: 'select',
    options: ALERT_CONDITIONS.map((c) => ({ label: c.label, value: c.value })),
  },
  { name: '阈值', prop: 'threshold', type: 'number' },
]

const alertRules = {
  symbol: [{ required: true, message: '请输入标的代码', trigger: 'blur' }],
  asset_type: [{ required: true, message: '请选择资产类型', trigger: 'change' }],
  condition_type: [{ required: true, message: '请选择条件', trigger: 'change' }],
  threshold: [{ required: true, message: '请输入阈值', trigger: 'blur' }],
}

const alertColumns = [
  { name: '代码', prop: 'symbol' },
  { name: '名称', prop: 'name' },
  { name: '类型', prop: 'asset_type' },
  { name: '条件', prop: 'condition_type' },
  { name: '阈值', prop: 'threshold' },
  { name: '状态', prop: 'is_active' },
  { name: '操作', prop: 'actions' },
]

const eventColumns = [
  { name: '代码', prop: 'symbol' },
  { name: '类型', prop: 'asset_type' },
  { name: '说明', prop: 'message' },
  { name: '价格', prop: 'price', align: 'right' },
  { name: '涨跌幅', prop: 'change_pct', align: 'right' },
  { name: '时间', prop: 'created_at' },
]

async function loadData() {
  loading.value = true
  try {
    const [alertList, eventList] = await Promise.all([
      getAlerts(),
      getAlertEvents({ limit: 50 }),
    ])
    alerts.value = alertList || []
    events.value = eventList || []
  } finally {
    loading.value = false
  }
}

function openCreate() {
  form.value = {
    symbol: '',
    asset_type: 'stock',
    name: '',
    condition_type: 'change_pct_below',
    threshold: -3,
  }
  searchOptions.value = []
  dialogVisible.value = true
}

async function remoteSearch(query) {
  if (!query?.trim()) {
    searchOptions.value = []
    return
  }
  searchLoading.value = true
  try {
    searchOptions.value = await searchSymbols({
      q: query.trim(),
      asset_type: form.value.asset_type,
      limit: 20,
    })
  } catch (e) {
    searchOptions.value = []
    ElMessage.error(getApiErrorMessage(e))
  } finally {
    searchLoading.value = false
  }
}

async function onCreate(data) {
  await createAlert({
    symbol: data.symbol.trim(),
    asset_type: data.asset_type,
    name: data.name?.trim() || undefined,
    condition_type: data.condition_type,
    threshold: Number(data.threshold),
  })
  dialogVisible.value = false
  ElMessage.success('提醒已创建')
  await loadData()
}

async function onDelete(row) {
  await ElMessageBox.confirm(`确定删除 ${row.symbol} 的提醒？`, '提示', { type: 'warning' })
  await deleteAlert(row.id)
  ElMessage.success('已删除')
  await loadData()
}

onMounted(loadData)
</script>

<template>
  <div v-loading="loading" class="page">
    <PageHeader description="为自选标的设置涨跌幅或价格阈值，触发后可在下方查看记录">
      <template #actions>
        <el-button type="primary" @click="openCreate">新建提醒</el-button>
      </template>
    </PageHeader>

    <PageSection title="涨跌提醒">
      <ProTable :columns="alertColumns" :data="alerts" stripe border empty-text="暂无提醒">
        <template #asset_type="{ value }">{{ ASSET_TYPE_MAP[value] || value }}</template>
        <template #name="{ value }">{{ value || '-' }}</template>
        <template #condition_type="{ value }">{{ ALERT_CONDITION_MAP[value] || value }}</template>
        <template #is_active="{ value }">
          <el-tag :type="value === 1 ? 'success' : 'info'">{{ value === 1 ? '监控中' : '已停用' }}</el-tag>
        </template>
        <template #actions="{ row }">
          <el-button link type="danger" @click="onDelete(row)">删除</el-button>
        </template>
      </ProTable>
    </PageSection>

    <PageSection title="触发记录">
      <ProTable :columns="eventColumns" :data="events" stripe border empty-text="暂无触发记录">
        <template #asset_type="{ value }">{{ ASSET_TYPE_MAP[value] || value }}</template>
        <template #price="{ value }">
          <span class="cell-num">{{ value != null ? formatPrice(value) : '-' }}</span>
        </template>
        <template #change_pct="{ value }">
          <span v-if="value != null" class="cell-num" :class="pctClass(value)">
            {{ formatPct(value) }}
          </span>
          <span v-else>-</span>
        </template>
        <template #created_at="{ value }">{{ formatDateTime(value) }}</template>
      </ProTable>
    </PageSection>

    <ProDialog
      v-model="dialogVisible"
      v-model:form="form"
      title="新建涨跌提醒"
      :fields="alertFields"
      :rules="alertRules"
      width="520px"
      @submit="onCreate"
    >
      <template #symbol>
        <el-select
          v-model="form.symbol"
          filterable
          remote
          reserve-keyword
          placeholder="输入代码或名称搜索"
          :remote-method="remoteSearch"
          :loading="searchLoading"
          style="width: 100%"
        >
          <el-option
            v-for="opt in searchOptions"
            :key="`${opt.asset_type}-${opt.symbol}`"
            :label="`${opt.name} (${opt.symbol})`"
            :value="opt.symbol"
          />
        </el-select>
      </template>
    </ProDialog>
  </div>
</template>

