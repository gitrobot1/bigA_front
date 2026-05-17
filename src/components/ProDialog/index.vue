<script setup>
import { ref } from 'vue'
import ProForm from '../ProForm/index.vue'

defineOptions({
  name: 'ProDialog',
  inheritAttrs: false,
})

const props = defineProps({
  title: {
    type: String,
    default: '',
  },
  /** 传入 fields 时自动渲染 ProForm */
  fields: {
    type: Array,
    default: () => [],
  },
  /** 表单校验规则，传给内部 ProForm */
  rules: {
    type: Object,
    default: () => ({}),
  },
  submitText: {
    type: String,
    default: '确定',
  },
  cancelText: {
    type: String,
    default: '取消',
  },
  /** 关闭弹窗时是否重置表单 */
  resetOnClose: {
    type: Boolean,
    default: true,
  },
  /** 传给 ProForm 的属性，如 label-width */
  formProps: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['submit', 'cancel', 'closed'])

const visible = defineModel({
  type: Boolean,
  default: false,
})

const formModel = defineModel('form', {
  type: Object,
  default: () => ({}),
})

/** @type {import('vue').Ref<InstanceType<typeof ProForm> | null>} */
const formRef = ref(null)
const submitting = ref(false)

const hasForm = () => props.fields.length > 0

async function handleSubmit() {
  if (hasForm()) {
    submitting.value = true
    try {
      const result = await formRef.value?.submit()
      if (!result) return
      emit('submit', result)
    } finally {
      submitting.value = false
    }
    return
  }

  emit('submit')
}

function handleCancel() {
  visible.value = false
  emit('cancel')
}

function handleClosed() {
  if (props.resetOnClose && hasForm()) {
    formRef.value?.resetFields()
  }
  emit('closed')
}

defineExpose({
  validate: () => formRef.value?.validate(),
  resetFields: () => formRef.value?.resetFields(),
  submit: handleSubmit,
})
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="title"
    v-bind="$attrs"
    @closed="handleClosed"
  >
    <ProForm
      v-if="hasForm()"
      ref="formRef"
      v-model="formModel"
      :fields="fields"
      :rules="rules"
      v-bind="formProps"
    >
      <template
        v-for="field in fields"
        :key="field.prop"
        #[field.prop]="slotData"
      >
        <slot :name="field.prop" v-bind="slotData" />
      </template>
    </ProForm>

    <slot v-else />

    <template #footer>
      <slot name="footer" :submit="handleSubmit" :cancel="handleCancel">
        <el-button @click="handleCancel">{{ cancelText }}</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          {{ submitText }}
        </el-button>
      </slot>
    </template>
  </el-dialog>
</template>
