<script setup>
import { onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import PageHeader from '@/components/PageHeader.vue'
import PageSection from '@/components/PageSection.vue'
import SymbolChartPanel from '@/components/SymbolChartPanel.vue'
import { getGlobalIndices } from '@/api/global'
import { GLOBAL_REGIONS, GLOBAL_REGION_MAP } from '@/constants/enums'
import { formatPct, formatPrice, pctClass } from '@/utils/format'

const loading = ref(false)
const refreshing = ref(false)
const regionFilter = ref('')
const indices = ref([])
const selected = ref(null)

const columns = [
  { name: '代码', prop: 'symbol' },
  { name: '名称', prop: 'name' },
  { name: '区域', prop: 'region' },
  { name: '最新价', prop: 'price', align: 'right' },
  { name: '涨跌幅', prop: 'change_pct', align: 'right' },
  { name: '涨跌额', prop: 'change_amount', align: 'right' },
  { name: '操作', prop: 'actions' },
]

function buildParams(refresh = false) {
  const params = {}
  if (refresh) params.refresh = true
  if (regionFilter.value) params.region = regionFilter.value
  return Object.keys(params).length ? params : undefined
}

async function loadData(refresh = false) {
  loading.value = true
  try {
    indices.value = (await getGlobalIndices(buildParams(refresh))) || []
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

watch(regionFilter, () => {
  loadData()
})

onMounted(() => loadData())
</script>

<template>
  <div v-loading="loading" class="page">
    <PageHeader description="全球主要股指行情，支持按区域筛选">
      <template #actions>
        <el-button type="primary" :loading="refreshing" @click="handleRefresh">刷新数据</el-button>
      </template>
      <el-radio-group v-model="regionFilter" size="default">
        <el-radio-button v-for="r in GLOBAL_REGIONS" :key="r.value" :value="r.value">
          {{ r.label }}
        </el-radio-button>
      </el-radio-group>
    </PageHeader>

    <PageSection title="指数列表" description="点击行查看走势">
      <ProTable
        :columns="columns"
        :data="indices"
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
          <span class="cell-num">{{ formatPrice(value) }}</span>
        </template>
        <template #change_pct="{ value }">
          <span class="cell-num" :class="pctClass(value)">{{ formatPct(value) }}</span>
        </template>
        <template #change_amount="{ value }">
          <span v-if="value != null" class="cell-num" :class="pctClass(value)">
            {{ formatPrice(value) }}
          </span>
          <span v-else>-</span>
        </template>
        <template #actions="{ row }">
          <el-button link type="primary" @click.stop="selectRow(row)">走势</el-button>
        </template>
      </ProTable>
    </PageSection>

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
:deep(.el-table__row) {
  cursor: pointer;
}
</style>
