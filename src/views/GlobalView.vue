<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import SymbolChartPanel from '@/components/SymbolChartPanel.vue'
import { getGlobalIndices } from '@/api/global'
import { GLOBAL_REGIONS, GLOBAL_REGION_MAP } from '@/constants/enums'
import { formatPct, formatPrice, pctClass } from '@/utils/format'

const loading = ref(false)
const refreshing = ref(false)
const regionFilter = ref('')
const indices = ref([])
const selected = ref(null)

const filteredList = computed(() => {
  if (!regionFilter.value) return indices.value
  return indices.value.filter((i) => i.region === regionFilter.value)
})

const columns = [
  { name: '代码', prop: 'symbol' },
  { name: '名称', prop: 'name' },
  { name: '区域', prop: 'region' },
  { name: '最新价', prop: 'price' },
  { name: '涨跌幅', prop: 'change_pct' },
  { name: '涨跌额', prop: 'change_amount' },
  { name: '操作', prop: 'actions' },
]

async function loadData(refresh = false) {
  loading.value = true
  try {
    indices.value = await getGlobalIndices(refresh ? { refresh: true } : undefined)
  } finally {
    loading.value = false
  }
}

async function handleRefresh() {
  refreshing.value = true
  try {
    await loadData(true)
    ElMessage.success('已请求刷新全球股指')
  } finally {
    refreshing.value = false
  }
}

function selectRow(row) {
  selected.value = {
    symbol: row.symbol,
    name: row.name,
  }
}

function rowClassName({ row }) {
  if (selected.value?.symbol === row.symbol) return 'row-selected'
  return ''
}

onMounted(() => loadData())
</script>

<template>
  <div v-loading="loading" class="page">
    <div class="toolbar">
      <el-radio-group v-model="regionFilter" size="small">
        <el-radio-button v-for="r in GLOBAL_REGIONS" :key="r.value" :value="r.value">
          {{ r.label }}
        </el-radio-button>
      </el-radio-group>
      <el-button type="primary" :loading="refreshing" @click="handleRefresh">刷新数据</el-button>
    </div>

    <el-card shadow="never">
      <ProTable
        :columns="columns"
        :data="filteredList"
        stripe
        border
        highlight-current-row
        :row-class-name="rowClassName"
        empty-text="暂无全球股指数据"
        @row-click="selectRow"
      >
        <template #region="{ value }">
          {{ GLOBAL_REGION_MAP[value] || value }}
        </template>
        <template #price="{ value }">
          {{ formatPrice(value) }}
        </template>
        <template #change_pct="{ value }">
          <span :class="pctClass(value)">{{ formatPct(value) }}</span>
        </template>
        <template #change_amount="{ value }">
          <span v-if="value != null" :class="pctClass(value)">{{ formatPrice(value) }}</span>
          <span v-else>-</span>
        </template>
        <template #actions="{ row }">
          <el-button link type="primary" @click.stop="selectRow(row)">走势</el-button>
        </template>
      </ProTable>
    </el-card>

    <SymbolChartPanel
      v-if="selected"
      chart-source="global"
      :symbol="selected.symbol"
      :name="selected.name"
      @close="selected = null"
    />
  </div>
</template>

<style scoped>
.page {
  padding: 4px 0 24px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

:deep(.row-selected) {
  background-color: #ecf5ff !important;
}

:deep(.el-table__row) {
  cursor: pointer;
}
</style>
