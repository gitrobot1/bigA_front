<script setup>
/**
 * @typedef {Object} ProTableColumn
 * @property {string} name - 列头展示名称
 * @property {string} prop - 行数据字段名
 * @property {'enum' | string} [type] - 列类型，enum 时使用 enum 映射
 * @property {Record<string | number, string>} [enum] - type 为 enum 时的值映射
 * @property {'left' | 'center' | 'right'} [align] - 列对齐
 */

defineOptions({
  name: 'ProTable',
  inheritAttrs: false,
})

const props = defineProps({
  /** @type {import('vue').PropType<ProTableColumn[]>} */
  columns: {
    type: Array,
    required: true,
  },
  data: {
    type: Array,
    default: () => [],
  },
})

/**
 * @param {unknown} value
 * @param {ProTableColumn} column
 */
function formatCell(value, column) {
  if (column.type === 'enum' && column.enum) {
    const map = column.enum
    if (value in map) return map[value]
    const key = String(value)
    if (key in map) return map[key]
    return value ?? ''
  }
  return value ?? ''
}
</script>

<template>
  <el-table :data="data" v-bind="$attrs">
    <el-table-column
      v-for="col in columns"
      :key="col.prop"
      :prop="col.prop"
      :label="col.name"
      :align="col.align || 'left'"
      :header-align="col.align || 'left'"
    >
      <template #default="{ row }">
        <slot :name="col.prop" :row="row" :value="row[col.prop]">
          {{ formatCell(row[col.prop], col) }}
        </slot>
      </template>
    </el-table-column>
  </el-table>
</template>
