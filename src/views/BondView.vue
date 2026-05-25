<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import PageHeader from '@/components/PageHeader.vue'
import PageSection from '@/components/PageSection.vue'
import SymbolChartPanel from '@/components/SymbolChartPanel.vue'
import { getBondYields } from '@/api/bond'
import { BOND_MARKETS, BOND_MARKET_MAP } from '@/constants/enums'
import { formatPct, pctClass } from '@/utils/format'

const loading = ref(false)
const refreshing = ref(false)
const marketFilter = ref('')
const yields = ref([])
const selected = ref(null)

const filteredList = computed(() => {
  if (!marketFilter.value) return yields.value
  return yields.value.filter((i) => i.market === marketFilter.value)
})

const columns = [
  { name: '代码', prop: 'symbol' },
  { name: '名称', prop: 'name' },
  { name: '市场', prop: 'market' },
  { name: '期限', prop: 'term' },
  { name: '收益率(%)', prop: 'yield', align: 'right' },
  { name: '涨跌(bp)', prop: 'change', align: 'right' },
  { name: '涨跌幅', prop: 'change_pct', align: 'right' },
  { name: '更新日期', prop: 'updated_at' },
  { name: '操作', prop: 'actions' },
]

function formatYield(v) {
  const n = Number(v)
  if (Number.isNaN(n)) return '-'
  return `${n.toFixed(4)}%`
}

async function loadData(refresh = false) {
  loading.value = true
  try {
    yields.value = await getBondYields(refresh ? { refresh: true } : undefined)
  } finally {
    loading.value = false
  }
}

async function handleRefresh() {
  refreshing.value = true
  try {
    await loadData(true)
    ElMessage.success('已请求刷新债券收益率')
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
    <PageHeader description="主要市场国债收益率曲线，支持按市场筛选">
      <template #actions>
        <el-button type="primary" :loading="refreshing" @click="handleRefresh">刷新数据</el-button>
      </template>
      <el-radio-group v-model="marketFilter" size="default">
        <el-radio-button v-for="m in BOND_MARKETS" :key="m.value" :value="m.value">
          {{ m.label }}
        </el-radio-button>
      </el-radio-group>
    </PageHeader>

    <PageSection title="收益率列表" description="点击行查看走势">
      <ProTable
        :columns="columns"
        :data="filteredList"
        stripe
        border
        highlight-current-row
        :row-class-name="rowClassName"
        empty-text="暂无债券收益率数据"
        @row-click="selectRow"
      >
        <template #market="{ value }">
          {{ BOND_MARKET_MAP[value] || value }}
        </template>
        <template #yield="{ value }">
          <span class="cell-num">{{ formatYield(value) }}</span>
        </template>
        <template #change="{ value }">
          <span v-if="value != null" class="cell-num" :class="pctClass(value)">
            {{ Number(value).toFixed(4) }}
          </span>
          <span v-else>-</span>
        </template>
        <template #change_pct="{ value }">
          <span v-if="value != null" class="cell-num" :class="pctClass(value)">
            {{ formatPct(value) }}
          </span>
          <span v-else>-</span>
        </template>
        <template #updated_at="{ value }">
          {{ value || '-' }}
        </template>
        <template #actions="{ row }">
          <el-button link type="primary" @click.stop="selectRow(row)">走势</el-button>
        </template>
      </ProTable>
    </PageSection>

    <SymbolChartPanel
      v-if="selected"
      chart-source="bond"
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
