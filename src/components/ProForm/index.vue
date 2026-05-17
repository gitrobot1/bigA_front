<script setup>
import { ref } from 'vue'

/**
 * @typedef {Object} ProFormField
 * @property {string} name - 表单项标签
 * @property {string} prop - 绑定字段名
 * @property {'input' | 'textarea' | 'password' | 'number' | 'select' | 'radio' | 'checkbox' | 'switch' | 'date' | 'datetime' | string} [type]
 * @property {Array<{ label: string, value: string | number | boolean }>} [options] - select / radio / checkbox 选项，label 展示，value 选中值
 * @property {string} [placeholder]
 * @property {boolean} [disabled]
 * @property {boolean} [clearable]
 */

defineOptions({
  name: 'ProForm',
  inheritAttrs: false,
})

const props = defineProps({
  /** @type {import('vue').PropType<ProFormField[]>} */
  fields: {
    type: Array,
    required: true,
  },
  /** Element Plus 表单校验规则 */
  rules: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['submit'])

const model = defineModel({
  type: Object,
  default: () => ({}),
})

/** @type {import('vue').Ref<import('element-plus').FormInstance | null>} */
const formRef = ref(null)

/** @returns {Promise<boolean>} */
async function validate() {
  if (!formRef.value) return true
  try {
    await formRef.value.validate()
    return true
  } catch {
    return false
  }
}

function resetFields() {
  formRef.value?.resetFields()
}

function clearValidate() {
  formRef.value?.clearValidate()
}

/** 校验通过后触发 submit 事件并返回表单数据 */
async function submit() {
  const valid = await validate()
  if (!valid) return false
  emit('submit', { ...model.value })
  return { ...model.value }
}

defineExpose({
  validate,
  resetFields,
  clearValidate,
  submit,
  formRef,
})

/**
 * @param {ProFormField} field
 * @returns {Array<{ label: string, value: string | number | boolean }>}
 */
function getOptions(field) {
  return Array.isArray(field.options) ? field.options : []
}

/**
 * @param {ProFormField} field
 */
function fieldType(field) {
  return field.type || 'input'
}
</script>

<template>
  <el-form ref="formRef" :model="model" :rules="props.rules" v-bind="$attrs">
    <el-form-item
      v-for="field in fields"
      :key="field.prop"
      :label="field.name"
      :prop="field.prop"
    >
      <slot :name="field.prop" :field="field" :model="model">
        <!-- 单行输入 -->
        <el-input
          v-if="fieldType(field) === 'input'"
          v-model="model[field.prop]"
          :placeholder="field.placeholder"
          :disabled="field.disabled"
          :clearable="field.clearable ?? true"
        />

        <!-- 多行文本 -->
        <el-input
          v-else-if="fieldType(field) === 'textarea'"
          v-model="model[field.prop]"
          type="textarea"
          :placeholder="field.placeholder"
          :disabled="field.disabled"
          :clearable="field.clearable ?? true"
        />

        <!-- 密码 -->
        <el-input
          v-else-if="fieldType(field) === 'password'"
          v-model="model[field.prop]"
          type="password"
          show-password
          :placeholder="field.placeholder"
          :disabled="field.disabled"
          :clearable="field.clearable ?? true"
        />

        <!-- 数字 -->
        <el-input-number
          v-else-if="fieldType(field) === 'number'"
          v-model="model[field.prop]"
          :disabled="field.disabled"
          controls-position="right"
          class="pro-form-number"
        />

        <!-- 下拉选择 -->
        <el-select
          v-else-if="fieldType(field) === 'select'"
          v-model="model[field.prop]"
          :placeholder="field.placeholder ?? '请选择'"
          :disabled="field.disabled"
          :clearable="field.clearable ?? true"
          class="pro-form-select"
        >
          <el-option
            v-for="opt in getOptions(field)"
            :key="String(opt.value)"
            :label="opt.label"
            :value="opt.value"
          />
        </el-select>

        <!-- 单选 -->
        <el-radio-group
          v-else-if="fieldType(field) === 'radio'"
          v-model="model[field.prop]"
          :disabled="field.disabled"
        >
          <el-radio
            v-for="opt in getOptions(field)"
            :key="String(opt.value)"
            :value="opt.value"
          >
            {{ opt.label }}
          </el-radio>
        </el-radio-group>

        <!-- 多选 -->
        <el-checkbox-group
          v-else-if="fieldType(field) === 'checkbox'"
          v-model="model[field.prop]"
          :disabled="field.disabled"
        >
          <el-checkbox
            v-for="opt in getOptions(field)"
            :key="String(opt.value)"
            :value="opt.value"
          >
            {{ opt.label }}
          </el-checkbox>
        </el-checkbox-group>

        <!-- 开关 -->
        <el-switch
          v-else-if="fieldType(field) === 'switch'"
          v-model="model[field.prop]"
          :disabled="field.disabled"
        />

        <!-- 日期 -->
        <el-date-picker
          v-else-if="fieldType(field) === 'date'"
          v-model="model[field.prop]"
          type="date"
          value-format="YYYY-MM-DD"
          :placeholder="field.placeholder ?? '请选择日期'"
          :disabled="field.disabled"
          :clearable="field.clearable ?? true"
        />

        <!-- 日期时间 -->
        <el-date-picker
          v-else-if="fieldType(field) === 'datetime'"
          v-model="model[field.prop]"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          :placeholder="field.placeholder ?? '请选择日期时间'"
          :disabled="field.disabled"
          :clearable="field.clearable ?? true"
        />

        <!-- 未识别 type 时回退为 input -->
        <el-input
          v-else
          v-model="model[field.prop]"
          :placeholder="field.placeholder"
          :disabled="field.disabled"
          :clearable="field.clearable ?? true"
        />
      </slot>
    </el-form-item>
  </el-form>
</template>

<style scoped>
.pro-form-select {
  width: 100%;
}

.pro-form-number {
  width: 100%;
}
</style>
