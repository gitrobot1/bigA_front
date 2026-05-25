<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const props = defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
})

const route = useRoute()
const displayTitle = computed(() => props.title || route.meta.title || 'BigA')
</script>

<template>
  <header class="page-header">
    <div class="page-header__row">
      <div class="page-header__main">
        <h2 class="page-header__title">{{ displayTitle }}</h2>
        <p v-if="description" class="page-header__desc">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="page-header__actions">
        <slot name="actions" />
      </div>
    </div>
    <div v-if="$slots.default" class="page-header__extra">
      <slot />
    </div>
  </header>
</template>

<style scoped>
.page-header {
  margin-bottom: var(--space-section);
}

.page-header__row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
}

.page-header__title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text);
  line-height: 1.3;
}

.page-header__desc {
  margin: 6px 0 0;
  font-size: 0.875rem;
  color: var(--muted);
  line-height: 1.5;
  max-width: 52rem;
}

.page-header__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm);
  flex-shrink: 0;
}

.page-header__extra {
  margin-top: var(--space-md);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-sm);
}
</style>
