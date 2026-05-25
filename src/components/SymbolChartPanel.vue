<script setup>
import { computed, ref, watch } from 'vue'
import ProChart from '@/components/ProChart/index.vue'
import { getChart } from '@/api/market'
import { getGlobalChart } from '@/api/global'
import { getBondChart } from '@/api/bond'
import { CHART_RANGES, ASSET_TYPE_MAP } from '@/constants/enums'
import { canRenderCandlestick, chartSeriesToOption } from '@/utils/chartSeries'
import { formatPct, pctClass } from '@/utils/format'
import { getApiErrorMessage } from '@/utils/apiError'

const props = defineProps({
  symbol: { type: String, required: true },
  /** market 需传 assetType；global | bond 忽略 */
  assetType: { type: String, default: 'stock' },
  name: { type: String, default: '' },
  /** market= A股图表 | global=全球股指 | bond=债券收益率 */
  chartSource: {
    type: String,
    default: 'market',
    validator: (v) => ['market', 'global', 'bond'].includes(v),
  },
})

const emit = defineEmits(['close'])

const chartRange = ref('today')
/** @type {import('vue').Ref<'line' | 'candlestick'>} */
const displayType = ref('line')
const loading = ref(false)
const seriesData = ref(null)
const loadError = ref('')

const showCandlestickOption = computed(() => canRenderCandlestick(seriesData.value))

const chartOption = computed(() =>
  chartSeriesToOption(seriesData.value, displayType.value),
)

/** 长周期默认显示尾部窗口，并开启底部滑块 */
const zoomConfig = computed(() => {
  const range = chartRange.value
  const isIntraday = range === 'today'
  const longRange = ['1y', '3y', '5y'].includes(range)
  return {
    start: isIntraday ? 0 : longRange ? 60 : 0,
    end: 100,
    minSpan: isIntraday ? 3 : 5,
    slider: !isIntraday,
    zoomOnMouseWheel: true,
    moveOnMouseMove: true,
  }
})

const latestPoint = computed(() => {
  const pts = seriesData.value?.points
  return pts?.length ? pts[pts.length - 1] : null
})

const titleText = computed(() => {
  const n = seriesData.value?.name || props.name || props.symbol
  return `${n}（${props.symbol}）`
})

async function loadChart() {
  if (!props.symbol) return
  loading.value = true
  loadError.value = ''
  try {
    if (props.chartSource === 'global') {
      seriesData.value = await getGlobalChart(props.symbol, chartRange.value)
    } else if (props.chartSource === 'bond') {
      seriesData.value = await getBondChart(props.symbol, chartRange.value)
    } else {
      seriesData.value = await getChart(props.assetType, props.symbol, chartRange.value)
    }
  } catch (e) {
    seriesData.value = null
    loadError.value = getApiErrorMessage(e, '加载图表失败')
  } finally {
    loading.value = false
  }
}

watch(chartRange, (range) => {
  if (range === 'today') displayType.value = 'line'
})

watch(showCandlestickOption, (ok) => {
  if (!ok) displayType.value = 'line'
})

watch(
  () => [props.symbol, props.assetType, props.chartSource, chartRange.value],
  () => loadChart(),
  { immediate: true },
)
</script>

<template>
  <el-card shadow="never" class="symbol-chart-panel">
    <div class="panel-header">
      <div class="title-wrap">
        <h3 class="panel-title">{{ titleText }}</h3>
        <el-tag size="small" type="info">{{ ASSET_TYPE_MAP[assetType] || assetType }}</el-tag>
        <span v-if="latestPoint?.change_pct != null" :class="pctClass(latestPoint.change_pct)" class="latest-pct">
          {{ formatPct(latestPoint.change_pct) }}
        </span>
      </div>
      <div class="panel-actions">
        <el-radio-group
          v-if="showCandlestickOption"
          v-model="displayType"
          size="small"
          class="display-type-group"
        >
          <el-radio-button value="line">折线图</el-radio-button>
          <el-radio-button value="candlestick">K 线图</el-radio-button>
        </el-radio-group>
        <el-radio-group v-model="chartRange" size="small" class="range-group">
          <el-radio-button v-for="r in CHART_RANGES" :key="r.value" :value="r.value">
            {{ r.label }}
          </el-radio-button>
        </el-radio-group>
        <el-button link type="primary" @click="emit('close')">关闭</el-button>
      </div>
    </div>

    <div v-loading="loading" class="chart-body">
      <ProChart
        v-if="seriesData?.points?.length"
        :option="chartOption"
        height="380px"
        zoomable
        :zoom-config="zoomConfig"
      />
      <p v-if="seriesData?.points?.length" class="zoom-hint">滚轮缩放 · 拖拽平移</p>
      <el-empty v-else-if="!loading" :description="loadError || '暂无图表数据'" />
    </div>
  </el-card>
</template>

<style scoped>
.symbol-chart-panel {
  margin-top: 16px;
}

.panel-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
}

.title-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.panel-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--text);
}

.latest-pct {
  font-size: 0.95rem;
  font-weight: 600;
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.display-type-group,
.range-group {
  flex-wrap: wrap;
}

.chart-body {
  min-height: 380px;
}

.zoom-hint {
  margin: 8px 0 0;
  text-align: center;
  font-size: 0.75rem;
  color: var(--muted);
}
</style>
