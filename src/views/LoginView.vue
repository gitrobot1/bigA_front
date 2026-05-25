<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login, register, getCurrentUser } from '@/api/user'
import { setAuth } from '@/utils/auth'
import {
  loadRememberLogin,
  saveRememberLogin,
  clearRememberLogin,
} from '@/utils/rememberLogin'

const router = useRouter()
const route = useRoute()
const mode = ref('login')
const loading = ref(false)
const formRef = ref(null)
const rememberAccount = ref(false)

const form = reactive({
  username: '',
  password: '',
  email: '',
  full_name: '',
})

const loginRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
}

const registerRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
}

onMounted(() => {
  const saved = loadRememberLogin()
  if (saved.remember) {
    rememberAccount.value = true
    form.username = saved.username
    form.password = saved.password
  }
})

async function handleLogin() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const username = form.username.trim()
    const tokenRes = await login(username, form.password)
    setAuth(tokenRes.access_token, { username })
    const user = await getCurrentUser()
    setAuth(tokenRes.access_token, user)

    if (rememberAccount.value) {
      saveRememberLogin(username, form.password)
    } else {
      clearRememberLogin()
    }

    ElMessage.success('登录成功')
    const redirect = route.query.redirect || '/market'
    router.push(String(redirect))
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await register({
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
      full_name: form.full_name.trim() || undefined,
    })
    ElMessage.success('注册成功，请登录')
    mode.value = 'login'
  } finally {
    loading.value = false
  }
}

function switchMode(next) {
  mode.value = next
  formRef.value?.clearValidate()
}
</script>

<template>
  <div class="login-page">
    <el-card class="login-card" shadow="always">
      <h1 class="login-title">BigA 行情分析</h1>
      <p class="login-subtitle">
        {{ mode === 'login' ? '登录后查看行情、自选与提醒' : '注册新账号' }}
      </p>

      <el-form
        ref="formRef"
        :model="form"
        :rules="mode === 'login' ? loginRules : registerRules"
        label-width="80px"
        @submit.prevent
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="登录用户名" clearable />
        </el-form-item>

        <el-form-item v-if="mode === 'register'" label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="user@example.com" clearable />
        </el-form-item>

        <el-form-item v-if="mode === 'register'" label="昵称" prop="full_name">
          <el-input v-model="form.full_name" placeholder="可选" clearable />
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            placeholder="至少 6 位"
            @keyup.enter="mode === 'login' ? handleLogin() : handleRegister()"
          />
        </el-form-item>

        <el-form-item v-if="mode === 'login'" class="remember-row">
          <el-checkbox v-model="rememberAccount">保存账号和密码</el-checkbox>
          <span class="remember-hint">仅保存在本浏览器，公共电脑请勿勾选</span>
        </el-form-item>

        <el-form-item>
          <el-button
            v-if="mode === 'login'"
            type="primary"
            :loading="loading"
            style="width: 100%"
            @click="handleLogin"
          >
            登录
          </el-button>
          <el-button
            v-else
            type="primary"
            :loading="loading"
            style="width: 100%"
            @click="handleRegister"
          >
            注册
          </el-button>
        </el-form-item>
      </el-form>

      <div class="login-switch">
        <template v-if="mode === 'login'">
          还没有账号？
          <el-button link type="primary" @click="switchMode('register')">立即注册</el-button>
        </template>
        <template v-else>
          已有账号？
          <el-button link type="primary" @click="switchMode('login')">去登录</el-button>
        </template>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(ellipse 80% 50% at 50% -20%, rgba(64, 158, 255, 0.08), transparent),
    var(--bg);
}

.login-card {
  width: 100%;
  max-width: 420px;
}

.login-title {
  font-size: 1.5rem;
  margin-bottom: 8px;
  color: var(--text);
}

.login-subtitle {
  color: var(--muted);
  font-size: 0.9rem;
  margin-bottom: 24px;
}

.remember-row :deep(.el-form-item__content) {
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.remember-hint {
  font-size: 0.75rem;
  color: var(--muted);
  line-height: 1.4;
}

.login-switch {
  text-align: center;
  color: var(--muted);
  font-size: 0.9rem;
}
</style>
