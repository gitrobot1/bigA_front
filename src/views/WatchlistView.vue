<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import ProTable from '@/components/ProTable/index.vue'
import ProDialog from '@/components/ProDialog/index.vue'
import { getWatchlist, addWatchlist, removeWatchlist } from '@/api/watchlist'
import { getQuotes, searchSymbols } from '@/api/market'
import { ASSET_TYPES, ASSET_TYPE_MAP } from '@/constants/enums'
import SymbolChartPanel from '@/components/SymbolChartPanel.vue'
import { formatPct, formatPrice, pctClass } from '@/utils/format'

const loading = ref(false)
const selected = ref(null)
const watchlist = ref([])
const quotesMap = ref({})
const dialogVisible = ref(false)
const submitting = ref(false)
const searchLoading = ref(false)
const searchOptions = ref([])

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

const tableData = computed(() =>
  watchlist.value.map((item) => {
    const key = `${item.asset_type}:${item.symbol}`
    const quote = quotesMap.value[key]
    return {
      ...item,
      price: quote?.price,
      change_pct: quote?.change_pct,
      updated_at: quote?.updated_at,
    }
  }),
)

const columns = [
  { name: '代码', prop: 'symbol' },
  { name: '名称', prop: 'name' },
  { name: '类型', prop: 'asset_type' },
  { name: '最新价', prop: 'price' },
  { name: '涨跌幅', prop: 'change_pct' },
  { name: '备注', prop: 'note' },
  { name: '操作', prop: 'actions' },
]

async function loadWatchlist() {
  loading.value = true
  try {
    const [list, quotes] = await Promise.all([getWatchlist(), getQuotes()])
    watchlist.value = list || []
    const map = {}
    for (const q of quotes || []) {
      map[`${q.asset_type}:${q.symbol}`] = q
    }
    quotesMap.value = map
  } finally {
    loading.value = false
  }
}

function openAdd() {
  form.value = { symbol: '', asset_type: 'stock', name: '', note: '' }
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
    const res = await searchSymbols({
      q: query.trim(),
      asset_type: form.value.asset_type,
      limit: 20,
    })
    searchOptions.value = res || []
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
  await loadWatchlist()
}

function selectSymbol(row) {
  selected.value = {
    symbol: row.symbol,
    asset_type: row.asset_type,
    name: row.name || quotesMap.value[`${row.asset_type}:${row.symbol}`]?.name || row.symbol,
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
  <div v-loading="loading" class="page">
    <div class="toolbar">
      <p class="hint">自选标的会被后台定时拉取行情（见轮询间隔配置）</p>
      <el-button type="primary" @click="openAdd">添加自选</el-button>
    </div>

    <el-card shadow="never">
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
        <template #price="{ value }">
          {{ value != null ? formatPrice(value) : '-' }}
        </template>
        <template #change_pct="{ value }">
          <span v-if="value != null" :class="pctClass(value)">{{ formatPct(value) }}</span>
          <span v-else>-</span>
        </template>
        <template #note="{ value }">
          {{ value || '-' }}
        </template>
        <template #actions="{ row }">
          <el-button link type="primary" @click.stop="selectSymbol(row)">走势</el-button>
          <el-button link type="danger" @click.stop="onRemove(row)">删除</el-button>
        </template>
      </ProTable>
    </el-card>

    <SymbolChartPanel
      v-if="selected"
      :symbol="selected.symbol"
      :asset-type="selected.asset_type"
      :name="selected.name"
      @close="selected = null"
    />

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
        <el-select
          v-model="form.symbol"
          filterable
          remote
          reserve-keyword
          placeholder="输入代码或名称搜索"
          :remote-method="remoteSearch"
          :loading="searchLoading"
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
.page {
  padding: 4px 0 24px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.hint {
  color: var(--muted);
  font-size: 0.875rem;
  margin: 0;
}

:deep(.row-selected) {
  background-color: #ecf5ff !important;
}

:deep(.el-table__row) {
  cursor: pointer;
}
</style>
