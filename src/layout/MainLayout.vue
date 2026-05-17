<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { clearAuth, getUser } from '@/utils/auth'
import { syncMarketStatusLog } from '@/services/logSync'

const route = useRoute()
const router = useRouter()
const user = computed(() => getUser())

const activeMenu = computed(() => route.path)

async function handleLogout() {
  await ElMessageBox.confirm('确定退出登录？', '提示', { type: 'warning' })
  clearAuth()
  router.push('/login')
}

onMounted(() => {
  syncMarketStatusLog().catch(() => {})
})
</script>

<template>
  <el-container class="main-layout">
    <el-aside width="220px" class="aside">
      <div class="brand-side">
        <span class="brand-mark">A</span>
        <span>BigA 行情</span>
      </div>
      <el-menu :default-active="activeMenu" router class="side-menu">
        <el-menu-item index="/market">
          <span>行情概览</span>
        </el-menu-item>
        <el-menu-item index="/global">
          <span>全球股指</span>
        </el-menu-item>
        <el-menu-item index="/bond">
          <span>债券收益率</span>
        </el-menu-item>
        <el-menu-item index="/watchlist">
          <span>自选管理</span>
        </el-menu-item>
        <el-menu-item index="/alerts">
          <span>涨跌提醒</span>
        </el-menu-item>
        <el-menu-item index="/monitor">
          <span>系统监控</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="topbar">
        <h2 class="page-title">{{ route.meta.title || 'BigA' }}</h2>
        <div class="topbar-right">
          <span class="user-name">{{ user?.full_name || user?.username }}</span>
          <el-button link type="primary" @click="handleLogout">退出</el-button>
        </div>
      </el-header>
      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.main-layout {
  min-height: 100vh;
  background: var(--bg);
}

.aside {
  background: var(--surface);
  border-right: 1px solid var(--border);
  box-shadow: var(--shadow);
}

.brand-side {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 16px;
  font-weight: 600;
  color: var(--text);
}

.brand-mark {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  font-weight: 700;
  background: linear-gradient(135deg, #409eff, #337ecc);
  border-radius: 8px;
  color: #fff;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  box-shadow: var(--shadow);
}

.page-title {
  font-size: 1.1rem;
  font-weight: 600;
  margin: 0;
  color: var(--text);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-name {
  color: var(--muted);
  font-size: 0.9rem;
}

.main-content {
  background: var(--bg);
  min-height: calc(100vh - 60px);
  padding: 20px;
}
</style>
