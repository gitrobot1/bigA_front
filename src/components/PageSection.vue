<script setup>
defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  shadow: { type: String, default: 'never' },
})
</script>

<template>
  <el-card class="page-section" :shadow="shadow">
    <template v-if="title || $slots['header-extra']" #header>
      <div class="page-section__header">
        <div>
          <h3 v-if="title" class="page-section__title">{{ title }}</h3>
          <p v-if="description" class="page-section__desc">{{ description }}</p>
        </div>
        <div v-if="$slots['header-extra']" class="page-section__header-extra">
          <slot name="header-extra" />
        </div>
      </div>
    </template>
    <slot />
  </el-card>
</template>

<style scoped>
.page-section {
  margin-bottom: var(--space-section);
}

.page-section__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
}

.page-section__title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.page-section__desc {
  margin: 4px 0 0;
  font-size: 0.8rem;
  color: var(--muted);
  line-height: 1.4;
}

.page-section__header-extra {
  flex-shrink: 0;
}
</style>
