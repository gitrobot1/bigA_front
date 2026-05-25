<script setup>
import { computed } from 'vue'
import { formatPct, formatPrice, pctClass } from '@/utils/format'

const props = defineProps({
  name: { type: String, default: '' },
  symbol: { type: String, default: '' },
  price: { type: [Number, String], default: null },
  changePct: { type: [Number, String], default: null },
})

const trend = computed(() => {
  const n = Number(props.changePct)
  if (Number.isNaN(n) || n === 0) return 'flat'
  return n > 0 ? 'up' : 'down'
})

const cardClass = computed(() => ({
  'quote-card--up': trend.value === 'up',
  'quote-card--down': trend.value === 'down',
}))
</script>

<template>
  <el-card shadow="hover" class="quote-card" :class="cardClass">
    <p class="quote-card__name">{{ name }} · {{ symbol }}</p>
    <p class="quote-card__price cell-num" :class="pctClass(changePct)">
      {{ formatPrice(price) }}
    </p>
    <p class="quote-card__change cell-num" :class="pctClass(changePct)">
      {{ formatPct(changePct) }}
    </p>
  </el-card>
</template>
