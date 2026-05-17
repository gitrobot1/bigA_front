<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import ProChart from '@/components/ProChart/index.vue'
import ProTable from '@/components/ProTable/index.vue'
import SymbolChartPanel from '@/components/SymbolChartPanel.vue'
import { getIndices, getQuotes, refreshMarket } from '@/api/market'
import { ASSET_TYPE_MAP } from '@/constants/enums'
import { chartBarColor } from '@/constants/chartColors'
import { addSystemLog } from '@/utils/systemLog'
import { formatPct, formatPrice, pctClass } from '@/utils/format'

const loading = ref(false)
const refreshing = ref(false)
const indices = ref([])
const quotes = ref([])
const quoteFilter = ref('')
const selectedQuote = ref(null)

const filteredQuotes = computed(() => {
  if (!quoteFilter.value) return quotes.value
  return quotes.value.filter((q) => q.asset_type === quoteFilter.value)
})

const indexChartConfig = computed(() => ({
  title: '主要指数涨跌幅',
  type: 'bar',
  xAxis: indices.value.map((i) => i.name),
  series: [
    {
      name: '涨跌幅 %',
      data: indices.value.map((i) => i.change_pct),
      itemStyle: {
        color: (p) => chartBarColor(p.value),
      },
    },
  ],
}))

const quoteChartConfig = computed(() => {
  const list = filteredQuotes.value.slice(0, 12)
  return {
    title: '自选/缓存标的涨跌幅',
    type: 'bar',
    xAxis: list.map((q) => q.name || q.symbol),
    series: [
      {
        name: '涨跌幅 %',
        data: list.map((q) => q.change_pct),
        itemStyle: {
          color: (p) => chartBarColor(p.value),
        },
      },
    ],
  }
})

const quoteColumns = [
  { name: '代码', prop: 'symbol' },
  { name: '名称', prop: 'name' },
  { name: '类型', prop: 'asset_type' },
  { name: '最新价', prop: 'price' },
  { name: '涨跌幅', prop: 'change_pct' },
  { name: '更新时间', prop: 'updated_at' },
]

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleString('zh-CN')
  } catch {
    return iso
  }
}

async function loadData() {
  loading.value = true
  try {
    const [indicesRes, quotesRes] = await Promise.all([getIndices(), getQuotes()])
    indices.value = indicesRes || []
    quotes.value = quotesRes || []
  } finally {
    loading.value = false
  }
}

async function handleRefresh() {
  refreshing.value = true
  try {
    const res = await refreshMarket()
    const cache = res?.cache || {}
    if (cache.last_error) {
      addSystemLog({
        id: `refresh-error:${cache.last_refresh || cache.last_error}`,
        level: 'error',
        source: '手动刷新',
        message: cache.last_error,
        time: cache.last_refresh || undefined,
      })
    } else {
      addSystemLog({
        level: 'info',
        source: '手动刷新',
        message: res.message || '刷新完成',
        time: cache.last_refresh || undefined,
        detail: `缓存 ${cache.quote_count ?? 0} 条`,
      })
    }
    ElMessage.success(res.message || '刷新已触发')
    await loadData()
  } finally {
    refreshing.value = false
  }
}

function selectQuote(row) {
  if (!row?.symbol || !row?.asset_type) return
  selectedQuote.value = {
    symbol: row.symbol,
    asset_type: row.asset_type,
    name: row.name || row.symbol,
  }
}

function quoteRowClassName({ row }) {
  if (
    selectedQuote.value &&
    selectedQuote.value.symbol === row.symbol &&
    selectedQuote.value.asset_type === row.asset_type
  ) {
    return 'row-selected'
  }
  return ''
}

onMounted(loadData)
</script>

<template>
  <div v-loading="loading" class="page market-page">
    <div class="toolbar">
      <el-radio-group v-model="quoteFilter">
        <el-radio-button value="">全部</el-radio-button>
        <el-radio-button value="stock">A 股</el-radio-button>
        <el-radio-button value="fund">ETF</el-radio-button>
        <el-radio-button value="gold">黄金</el-radio-button>
      </el-radio-group>
      <el-button type="primary" :loading="refreshing" @click="handleRefresh">
        立即刷新行情
      </el-button>
    </div>

    <el-row :gutter="16" v-if="indices.length">
      <el-col :xs="24" :sm="12" :md="6" v-for="idx in indices" :key="idx.symbol">
        <el-card shadow="hover" class="index-card">
          <p class="index-name">{{ idx.name }} · {{ idx.symbol }}</p>
          <p class="index-price" :class="pctClass(idx.change_pct)">{{ formatPrice(idx.price) }}</p>
          <p class="index-change" :class="pctClass(idx.change_pct)">{{ formatPct(idx.change_pct) }}</p>
        </el-card>
      </el-col>
    </el-row>
    <el-empty v-else>
      <template #description>
        <p>接口已对接，但后端暂未返回指数缓存</p>
        <p class="empty-hint">
          指数在「立即刷新行情」时由后台从东方财富拉取；若仍为空，请查看
          <router-link to="/monitor">系统监控</router-link>
          或检查后端 AKShare 数据源是否可用
        </p>
      </template>
    </el-empty>

    <el-row :gutter="16" class="chart-row">
      <el-col :xs="24" :lg="12">
        <el-card shadow="never">
          <ProChart v-if="indices.length" :config="indexChartConfig" height="320px" />
          <el-empty v-else description="暂无指数图表数据" :image-size="80" />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="12">
        <el-card shadow="never">
          <ProChart v-if="filteredQuotes.length" :config="quoteChartConfig" height="320px" />
          <el-empty v-else description="暂无报价缓存，请添加自选后刷新" :image-size="80" />
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never">
      <h3 class="section-title">行情列表 · 点击行查看走势</h3>
      <ProTable
        :columns="quoteColumns"
        :data="filteredQuotes"
        stripe
        border
        highlight-current-row
        :row-class-name="quoteRowClassName"
        empty-text="暂无行情"
        @row-click="selectQuote"
      >
        <template #asset_type="{ value }">
          {{ ASSET_TYPE_MAP[value] || value }}
        </template>
        <template #price="{ value }">
          {{ formatPrice(value) }}
        </template>
        <template #change_pct="{ value }">
          <span :class="pctClass(value)">{{ formatPct(value) }}</span>
        </template>
        <template #updated_at="{ value }">
          {{ formatTime(value) }}
        </template>
      </ProTable>
    </el-card>

    <SymbolChartPanel
      v-if="selectedQuote"
      :symbol="selectedQuote.symbol"
      :asset-type="selectedQuote.asset_type"
      :name="selectedQuote.name"
      @close="selectedQuote = null"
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
  gap: 12px;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-title {
  font-size: 0.95rem;
  margin-bottom: 12px;
  color: var(--text-secondary);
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

.index-name {
  font-size: 0.85rem;
  color: var(--muted);
  margin-bottom: 6px;
}

.index-price {
  font-size: 1.4rem;
  font-weight: 600;
}

.index-change {
  font-size: 0.9rem;
  margin-top: 4px;
}

.chart-row {
  margin: 16px 0;
}

.empty-hint {
  margin-top: 8px;
  font-size: 0.85rem;
  color: var(--muted);
  line-height: 1.6;
}

.empty-hint a {
  color: var(--primary);
}

:deep(.row-selected) {
  background-color: #ecf5ff !important;
}

:deep(.el-table__row) {
  cursor: pointer;
}
</style>
