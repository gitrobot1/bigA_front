<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import ProDialog from '@/components/ProDialog/index.vue'
import PageHeader from '@/components/PageHeader.vue'
import PageSection from '@/components/PageSection.vue'
import SymbolChartPanel from '@/components/SymbolChartPanel.vue'
import FundEstimateDrawer from '@/components/FundEstimateDrawer.vue'
import {
  getWatchlistWithQuotes,
  addWatchlist,
  removeWatchlist,
  getWatchlistFundEstimates,
} from '@/api/watchlist'
import { getFundEstimateToday, searchSymbols } from '@/api/market'
import { ASSET_TYPES, ASSET_TYPE_MAP } from '@/constants/enums'
import { formatPct, formatPrice, pctClass } from '@/utils/format'
import { getApiErrorMessage } from '@/utils/apiError'
import {
  FUND_SEARCH_FIRST_HINT,
  isFundSearchCold,
  markFundSearchWarmed,
} from '@/utils/fundSearchWarmup'

const loading = ref(false)
const selected = ref(null)
const watchlist = ref([])
const dialogVisible = ref(false)
const submitting = ref(false)
const searchLoading = ref(false)
const searchOptions = ref([])
const searchHint = ref('')

const estimateLoading = ref(false)
const estimates = ref([])
const topN = ref(20)
const detailVisible = ref(false)
const currentEstimate = ref(null)

const form = ref({
  symbol: '',
  asset_type: 'stock',
  name: '',
  note: '',
})

const formFields = [
  {
    name: '资产类型',
    prop: 'asset_type',
    type: 'select',
    options: ASSET_TYPES.map((t) => ({ label: t.label, value: t.value })),
  },
  { name: '标的代码', prop: 'symbol', placeholder: '如 600519' },
  { name: '显示名称', prop: 'name', placeholder: '可选' },
  { name: '备注', prop: 'note', type: 'textarea', placeholder: '可选' },
]

const formRules = {
  asset_type: [{ required: true, message: '请选择资产类型', trigger: 'change' }],
  symbol: [{ required: true, message: '请输入标的代码', trigger: 'blur' }],
}

const fundItems = computed(() => watchlist.value.filter((w) => w.asset_type === 'fund'))

const tableData = computed(() =>
  watchlist.value.map((item) => ({
    ...item,
    price: item.quote?.price,
    change_pct: item.quote?.change_pct,
    updated_at: item.quote?.updated_at,
  })),
)

const columns = [
  { name: '代码', prop: 'symbol' },
  { name: '名称', prop: 'name' },
  { name: '类型', prop: 'asset_type' },
  { name: '最新价', prop: 'price', align: 'right' },
  { name: '涨跌幅', prop: 'change_pct', align: 'right' },
  { name: '备注', prop: 'note' },
  { name: '操作', prop: 'actions' },
]

const estimateColumns = [
  { name: '代码', prop: 'symbol' },
  { name: '名称', prop: 'name' },
  { name: '预估涨跌', prop: 'estimated_change_pct', align: 'right' },
  { name: '实际涨跌', prop: 'actual_change_pct', align: 'right' },
  { name: '偏差', prop: 'estimate_vs_actual_pct', align: 'right' },
  { name: '覆盖仓位%', prop: 'covered_weight_pct', align: 'right' },
  { name: '报告期', prop: 'report_period' },
  { name: '操作', prop: 'estimate_actions' },
]

async function loadWatchlist() {
  loading.value = true
  try {
    watchlist.value = (await getWatchlistWithQuotes()) || []
  } finally {
    loading.value = false
  }
}

async function loadFundEstimates() {
  if (!fundItems.value.length) {
    ElMessage.warning('请先在自选中添加 ETF/基金（资产类型选「ETF 基金」）')
    return
  }
  estimateLoading.value = true
  try {
    estimates.value = await getWatchlistFundEstimates({ top_n: topN.value })
    if (!estimates.value?.length) {
      ElMessage.info('未返回预估数据，请确认自选中有基金且数据源可用')
    }
  } catch (e) {
    estimates.value = []
    ElMessage.error(getApiErrorMessage(e))
  } finally {
    estimateLoading.value = false
  }
}

async function openEstimateDetail(row) {
  estimateLoading.value = true
  try {
    currentEstimate.value = await getFundEstimateToday(row.symbol, { top_n: topN.value })
    detailVisible.value = true
  } catch (e) {
    currentEstimate.value = { symbol: row.symbol, name: row.name, error: getApiErrorMessage(e) }
    detailVisible.value = true
  } finally {
    estimateLoading.value = false
  }
}

function showEstimateFromList(row) {
  currentEstimate.value = row
  detailVisible.value = true
}

function openAdd() {
  form.value = { symbol: '', asset_type: 'stock', name: '', note: '' }
  searchOptions.value = []
  searchHint.value = ''
  dialogVisible.value = true
}

watch(
  () => form.value.asset_type,
  (type) => {
    form.value.symbol = ''
    searchOptions.value = []
    searchHint.value =
      type === 'fund' && isFundSearchCold() ? FUND_SEARCH_FIRST_HINT : ''
  },
)

async function remoteSearch(query) {
  if (!query?.trim()) {
    searchOptions.value = []
    return
  }
  const isFund = form.value.asset_type === 'fund'
  if (isFund && isFundSearchCold()) {
    searchHint.value = FUND_SEARCH_FIRST_HINT
  }

  searchLoading.value = true
  try {
    const res = await searchSymbols({
      q: query.trim(),
      asset_type: form.value.asset_type,
      limit: 20,
    })
    searchOptions.value = res || []
    if (isFund) {
      markFundSearchWarmed()
      searchHint.value = ''
    }
  } catch (e) {
    searchOptions.value = []
    ElMessage.error(getApiErrorMessage(e))
  } finally {
    searchLoading.value = false
  }
}

function pickSearch(row) {
  form.value.symbol = row.symbol
  form.value.name = row.name
  form.value.asset_type = row.asset_type
}

async function onSubmit(data) {
  submitting.value = true
  try {
    await addWatchlist({
      symbol: String(data.symbol).trim(),
      asset_type: data.asset_type,
      name: data.name?.trim() || undefined,
      note: data.note?.trim() || undefined,
    })
    dialogVisible.value = false
    ElMessage.success('已加入自选')
    await loadWatchlist()
    if (data.asset_type === 'fund') {
      ElMessage.info('已添加基金，可点击下方「计算基金预估」查看今日预估涨跌')
    }
  } finally {
    submitting.value = false
  }
}

async function onRemove(row) {
  await removeWatchlist(row.id)
  ElMessage.success('已删除')
  if (selected.value?.symbol === row.symbol && selected.value?.asset_type === row.asset_type) {
    selected.value = null
  }
  estimates.value = estimates.value.filter((e) => e.symbol !== row.symbol)
  await loadWatchlist()
}

function selectSymbol(row) {
  selected.value = {
    symbol: row.symbol,
    asset_type: row.asset_type,
    name: row.name || row.quote?.name || row.symbol,
  }
}

function rowClassName({ row }) {
  if (
    selected.value &&
    selected.value.symbol === row.symbol &&
    selected.value.asset_type === row.asset_type
  ) {
    return 'row-selected'
  }
  return ''
}

onMounted(loadWatchlist)
</script>

<template>
  <div v-loading="loading || estimateLoading" class="page">
    <PageHeader description="自选标的由后台定时拉取行情；基金可基于披露重仓估算今日涨跌">
      <template #actions>
        <el-button type="primary" @click="openAdd">添加自选</el-button>
      </template>
    </PageHeader>

    <PageSection title="我的自选" description="点击行查看走势">
      <ProTable
        :columns="columns"
        :data="tableData"
        stripe
        border
        highlight-current-row
        :row-class-name="rowClassName"
        empty-text="暂无自选，请添加；点击行查看走势"
        @row-click="selectSymbol"
      >
        <template #asset_type="{ value }">
          {{ ASSET_TYPE_MAP[value] || value }}
        </template>
        <template #name="{ row }">
          {{ row.name || '-' }}
        </template>
        <template #price="{ row, value }">
          <span v-if="row.quote_missing" class="quote-tag">无缓存</span>
          <el-tag v-else-if="row.quote_stale" type="warning" size="small" class="quote-tag">
            可能过期
          </el-tag>
          <span class="cell-num">{{ value != null ? formatPrice(value) : '-' }}</span>
        </template>
        <template #change_pct="{ value }">
          <span v-if="value != null" class="cell-num" :class="pctClass(value)">
            {{ formatPct(value) }}
          </span>
          <span v-else>-</span>
        </template>
        <template #note="{ value }">
          {{ value || '-' }}
        </template>
        <template #actions="{ row }">
          <el-button
            v-if="row.asset_type === 'fund'"
            link
            type="warning"
            @click.stop="openEstimateDetail(row)"
          >
            预估
          </el-button>
          <el-button link type="primary" @click.stop="selectSymbol(row)">走势</el-button>
          <el-button link type="danger" @click.stop="onRemove(row)">删除</el-button>
        </template>
      </ProTable>
    </PageSection>

    <PageSection
      title="基金今日预估涨跌"
      description="基于最近一期披露股票重仓与当日 A 股涨跌幅加权估算；场内 ETF 有缓存时可对比实际涨跌"
    >
      <template #header-extra>
        <div class="estimate-actions">
          <span class="top-n-label">重仓股数量</span>
          <el-input-number v-model="topN" :min="5" :max="50" :step="5" size="small" />
          <el-button
            type="primary"
            :loading="estimateLoading"
            :disabled="!fundItems.length"
            @click="loadFundEstimates"
          >
            计算自选基金预估
          </el-button>
        </div>
      </template>

      <el-empty
        v-if="!estimates.length && !estimateLoading"
        :description="
          fundItems.length
            ? '点击「计算自选基金预估」拉取数据（可能需等待数十秒）'
            : '请先将 ETF/基金 加入自选'
        "
        :image-size="80"
      />

      <ProTable
        v-else
        :columns="estimateColumns"
        :data="estimates"
        stripe
        border
        empty-text="暂无预估结果"
      >
        <template #estimated_change_pct="{ row }">
          <span v-if="row.error" class="error-text">{{ row.error }}</span>
          <span
            v-else-if="row.estimated_change_pct != null"
            class="cell-num"
            :class="pctClass(row.estimated_change_pct)"
          >
            {{ formatPct(row.estimated_change_pct) }}
          </span>
          <span v-else>-</span>
        </template>
        <template #actual_change_pct="{ value }">
          <span v-if="value != null" class="cell-num" :class="pctClass(value)">
            {{ formatPct(value) }}
          </span>
          <span v-else>-</span>
        </template>
        <template #estimate_vs_actual_pct="{ value }">
          <span v-if="value != null" class="cell-num" :class="pctClass(value)">
            {{ formatPct(value) }}
          </span>
          <span v-else>-</span>
        </template>
        <template #covered_weight_pct="{ value }">
          <span class="cell-num">
            {{ value != null ? `${Number(value).toFixed(2)}%` : '-' }}
          </span>
        </template>
        <template #report_period="{ value }">
          {{ value || '-' }}
        </template>
        <template #estimate_actions="{ row }">
          <el-button link type="primary" :disabled="!!row.error" @click="showEstimateFromList(row)">
            明细
          </el-button>
        </template>
      </ProTable>
    </PageSection>

    <SymbolChartPanel
      v-if="selected"
      :symbol="selected.symbol"
      :asset-type="selected.asset_type"
      :name="selected.name"
      @close="selected = null"
    />

    <FundEstimateDrawer v-model:visible="detailVisible" :data="currentEstimate" />

    <ProDialog
      v-model="dialogVisible"
      v-model:form="form"
      title="添加自选"
      :fields="formFields"
      :rules="formRules"
      width="520px"
      @submit="onSubmit"
    >
      <template #symbol>
        <p v-if="searchHint" class="dialog-search-hint">{{ searchHint }}</p>
        <el-select
          v-model="form.symbol"
          filterable
          remote
          reserve-keyword
          :placeholder="
            form.asset_type === 'fund'
              ? '输入基金代码或名称'
              : '输入代码或名称搜索'
          "
          :remote-method="remoteSearch"
          :loading="searchLoading"
          :loading-text="searchHint || '搜索中…'"
          style="width: 100%"
          @change="(val) => {
            const hit = searchOptions.find((o) => o.symbol === val)
            if (hit) pickSearch(hit)
          }"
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

<style scoped>
.estimate-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.top-n-label {
  font-size: 0.85rem;
  color: var(--muted);
  white-space: nowrap;
}

.error-text {
  color: var(--muted);
  font-size: 0.8rem;
}

.quote-tag {
  margin-right: 6px;
  vertical-align: middle;
}

.dialog-search-hint {
  margin: 0 0 8px;
  font-size: 0.8rem;
  color: var(--muted);
  line-height: 1.4;
}

:deep(.el-table__row) {
  cursor: pointer;
}
</style>
