<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import PageHeader from '@/components/PageHeader.vue'
import PageSection from '@/components/PageSection.vue'
import SymbolChartPanel from '@/components/SymbolChartPanel.vue'
import FundEstimateDrawer from '@/components/FundEstimateDrawer.vue'
import { searchSymbols, getFundEstimateToday } from '@/api/market'
import { ASSET_TYPES, ASSET_TYPE_MAP } from '@/constants/enums'
import { getApiErrorMessage } from '@/utils/apiError'
import {
  FUND_SEARCH_FIRST_HINT,
  isFundSearchCold,
  markFundSearchWarmed,
} from '@/utils/fundSearchWarmup'

/** @type {import('vue').Ref<{ symbol: string, asset_type: string, name: string } | null>} */
const selected = ref(null)
const searchQuery = ref('')
/** 默认 ETF，搜索时带 asset_type=fund，避免先走 A 股数据源 */
const assetTypeFilter = ref('fund')
const searchLoading = ref(false)
const searchOptions = ref([])
const searchHint = ref('')

const estimateLoading = ref(false)
const detailVisible = ref(false)
const currentEstimate = ref(null)
const topN = ref(20)

const isFundSearch = computed(() => assetTypeFilter.value === 'fund')

const searchPlaceholder = computed(() => {
  if (assetTypeFilter.value === 'fund') return '输入基金代码或名称，如 159915、易方达'
  if (assetTypeFilter.value === 'stock') return '输入股票代码或名称，如 600519'
  if (assetTypeFilter.value === 'gold') return '输入黄金品种代码或名称'
  return '请先选择资产类型，或选 ETF 基金 后搜索'
})

function buildSearchParams(query) {
  const params = {
    q: query.trim(),
    limit: 20,
  }
  if (assetTypeFilter.value) {
    params.asset_type = assetTypeFilter.value
  }
  return params
}

async function remoteSearch(query) {
  if (!query?.trim()) {
    searchOptions.value = []
    searchHint.value = ''
    return
  }
  if (!assetTypeFilter.value) {
    searchHint.value = '请先选择资产类型；搜基金请选「ETF 基金」'
    searchOptions.value = []
    return
  }

  if (isFundSearch.value && isFundSearchCold()) {
    searchHint.value = FUND_SEARCH_FIRST_HINT
  } else if (isFundSearch.value) {
    searchHint.value = ''
  } else {
    searchHint.value = ''
  }

  searchLoading.value = true
  try {
    searchOptions.value = (await searchSymbols(buildSearchParams(query))) || []
    if (isFundSearch.value) {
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

function onAssetTypeChange() {
  searchOptions.value = []
  if (searchQuery.value?.trim()) {
    remoteSearch(searchQuery.value)
  }
}

function onSelectSymbol(symbol) {
  const hit = searchOptions.value.find((o) => o.symbol === symbol)
  if (!hit) return
  selected.value = {
    symbol: hit.symbol,
    asset_type: hit.asset_type,
    name: hit.name,
  }
  searchQuery.value = `${hit.name} (${hit.symbol})`
}

function clearSelection() {
  selected.value = null
  searchQuery.value = ''
  searchOptions.value = []
  searchHint.value = ''
}

async function openEstimate() {
  if (!selected.value || selected.value.asset_type !== 'fund') return
  estimateLoading.value = true
  try {
    currentEstimate.value = await getFundEstimateToday(selected.value.symbol, {
      top_n: topN.value,
    })
    detailVisible.value = true
  } catch (e) {
    currentEstimate.value = {
      symbol: selected.value.symbol,
      name: selected.value.name,
      error: getApiErrorMessage(e),
    }
    detailVisible.value = true
  } finally {
    estimateLoading.value = false
  }
}
</script>

<template>
  <div v-loading="estimateLoading" class="page explore-page">
    <PageHeader
      description="搜索 A 股、ETF 基金或黄金；走势图实时拉取。搜基金请先选「ETF 基金」，将只查基金名录、更快"
    />

    <PageSection title="搜索标的">
      <div class="search-bar">
        <el-select
          v-model="assetTypeFilter"
          placeholder="资产类型"
          class="type-select"
          @change="onAssetTypeChange"
        >
          <el-option
            v-for="t in ASSET_TYPES"
            :key="t.value"
            :label="t.label"
            :value="t.value"
          />
        </el-select>

        <el-select
          v-model="searchQuery"
          class="symbol-select"
          filterable
          remote
          reserve-keyword
          :placeholder="searchPlaceholder"
          :remote-method="remoteSearch"
          :loading="searchLoading"
          :loading-text="searchHint || '搜索中…'"
          @change="onSelectSymbol"
        >
          <el-option
            v-for="opt in searchOptions"
            :key="`${opt.asset_type}-${opt.symbol}`"
            :label="`${opt.name} (${opt.symbol})`"
            :value="opt.symbol"
          >
            <span>{{ opt.name }}</span>
            <span class="option-meta">
              {{ opt.symbol }} · {{ ASSET_TYPE_MAP[opt.asset_type] || opt.asset_type }}
            </span>
          </el-option>
        </el-select>

        <el-button v-if="selected" @click="clearSelection">清空</el-button>
      </div>

      <el-alert
        v-if="searchHint"
        :title="searchHint"
        type="info"
        :closable="false"
        show-icon
        class="search-alert"
      />

      <p v-if="selected" class="selected-hint">
        当前：
        <strong>{{ selected.name }}</strong>
        （{{ selected.symbol }}，{{ ASSET_TYPE_MAP[selected.asset_type] }}）
      </p>
    </PageSection>

    <div v-if="selected?.asset_type === 'fund'" class="fund-actions">
      <span class="top-n-label">重仓股数量</span>
      <el-input-number v-model="topN" :min="5" :max="50" :step="5" size="small" />
      <el-button type="warning" :loading="estimateLoading" @click="openEstimate">
        查看今日预估涨跌
      </el-button>
      <span class="fund-tip">基于披露重仓与当日 A 股涨跌估算，计算可能需数十秒</span>
    </div>

    <SymbolChartPanel
      v-if="selected"
      :symbol="selected.symbol"
      :asset-type="selected.asset_type"
      :name="selected.name"
      @close="clearSelection"
    />

    <PageSection v-else>
      <el-empty description="请选择资产类型并搜索，选中后即可查看走势图" :image-size="100" />
    </PageSection>

    <FundEstimateDrawer v-model:visible="detailVisible" :data="currentEstimate" />
  </div>
</template>

<style scoped>
.search-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.type-select {
  width: 140px;
  flex-shrink: 0;
}

.symbol-select {
  flex: 1;
  min-width: 240px;
  max-width: 520px;
}

.search-alert {
  margin-top: 12px;
}

.option-meta {
  float: right;
  color: var(--muted);
  font-size: 0.8rem;
}

.selected-hint {
  margin: 14px 0 0;
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.fund-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: var(--space-section);
  padding: 12px var(--space-md);
  background: var(--bg-subtle);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-light);
}

.top-n-label {
  font-size: 0.85rem;
  color: var(--muted);
}

.fund-tip {
  font-size: 0.8rem;
  color: var(--muted);
  flex: 1 1 100%;
}

@media (min-width: 640px) {
  .fund-tip {
    flex: 1 1 auto;
    margin-left: 8px;
  }
}
</style>
