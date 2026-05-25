<script setup>
import ProTable from '@/components/ProTable/index.vue'
import { formatPct, formatPrice, pctClass } from '@/utils/format'

defineProps({
  visible: { type: Boolean, default: false },
  data: { type: Object, default: null },
})

const emit = defineEmits(['update:visible'])

const contributionColumns = [
  { name: '股票', prop: 'stock_name' },
  { name: '代码', prop: 'stock_code' },
  { name: '仓位%', prop: 'weight_pct' },
  { name: '涨跌%', prop: 'change_pct' },
  { name: '贡献%', prop: 'contribution_pct' },
]

function close() {
  emit('update:visible', false)
}
</script>

<template>
  <el-dialog
    :model-value="visible"
    :title="data ? `${data.name}（${data.symbol}）预估详情` : '基金预估详情'"
    width="640px"
    align-center
    destroy-on-close
    class="fund-estimate-dialog"
    @update:model-value="(v) => !v && close()"
  >
    <template v-if="data">
      <el-alert
        v-if="data.error"
        type="warning"
        :closable="false"
        show-icon
        :title="data.error"
        class="block-alert"
      />

      <el-descriptions v-else :column="2" border size="small" class="summary">
        <el-descriptions-item label="预估涨跌">
          <span :class="pctClass(data.estimated_change_pct)">
            {{ data.estimated_change_pct != null ? formatPct(data.estimated_change_pct) : '-' }}
          </span>
        </el-descriptions-item>
        <el-descriptions-item label="实际涨跌">
          <span
            v-if="data.actual_change_pct != null"
            :class="pctClass(data.actual_change_pct)"
          >
            {{ formatPct(data.actual_change_pct) }}
          </span>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="预估偏差">
          <span
            v-if="data.estimate_vs_actual_pct != null"
            :class="pctClass(data.estimate_vs_actual_pct)"
          >
            {{ formatPct(data.estimate_vs_actual_pct) }}
          </span>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="覆盖仓位">
          {{ data.covered_weight_pct != null ? `${data.covered_weight_pct}%` : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="报告期" :span="2">
          {{ data.report_period || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="计算时间" :span="2">
          {{ data.computed_at || '-' }}
        </el-descriptions-item>
      </el-descriptions>

      <p class="disclaimer">{{ data.disclaimer }}</p>

      <template v-if="data.missing_stocks?.length">
        <p class="sub-title">未取到行情的重仓股</p>
        <p class="missing">{{ data.missing_stocks.join('、') }}</p>
      </template>

      <p v-if="data.contributions?.length" class="sub-title">重仓贡献明细</p>
      <ProTable
        v-if="data.contributions?.length"
        :columns="contributionColumns"
        :data="data.contributions"
        stripe
        border
        size="small"
      >
        <template #weight_pct="{ value }">
          {{ value != null ? Number(value).toFixed(2) : '-' }}
        </template>
        <template #change_pct="{ value }">
          <span v-if="value != null" :class="pctClass(value)">{{ formatPct(value) }}</span>
          <span v-else>-</span>
        </template>
        <template #contribution_pct="{ value }">
          <span v-if="value != null" :class="pctClass(value)">{{ formatPct(value) }}</span>
          <span v-else>-</span>
        </template>
        <template #stock_name="{ row }">
          {{ row.stock_name }}
          <span v-if="row.price != null" class="muted"> · {{ formatPrice(row.price) }}</span>
        </template>
      </ProTable>
    </template>
  </el-dialog>
</template>

<style scoped>
.block-alert {
  margin-bottom: 16px;
}

.summary {
  margin-bottom: 12px;
}

.disclaimer {
  font-size: 0.8rem;
  color: var(--muted);
  line-height: 1.5;
  margin: 12px 0;
}

.sub-title {
  font-size: 0.9rem;
  font-weight: 600;
  margin: 16px 0 8px;
  color: var(--text);
}

.missing {
  font-size: 0.85rem;
  color: var(--muted);
  margin: 0 0 12px;
}

.muted {
  color: var(--muted);
  font-size: 0.8rem;
}
</style>

<style>
.fund-estimate-dialog .el-dialog__body {
  max-height: min(70vh, 640px);
  overflow-y: auto;
}
</style>
