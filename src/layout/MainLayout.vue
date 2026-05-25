<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import {
  TrendCharts,
  Search,
  Compass,
  Coin,
  Star,
  Bell,
  Monitor,
} from '@element-plus/icons-vue'
import { clearAuth, getUser } from '@/utils/auth'
import { syncMarketStatusLog } from '@/services/logSync'
import { useMarketStatus, teardownMarketStatusPoll } from '@/composables/useMarketStatus'

const route = useRoute()
const router = useRouter()
const user = computed(() => getUser())

const activeMenu = computed(() => route.path)

const {
  lastRefreshText,
  statusLevel,
  statusLabel,
  quoteCount,
  lastError,
  fetchMarketStatus,
} = useMarketStatus({ poll: true })

const statusClass = computed(() => ({
  'market-status--ok': statusLevel.value === 'ok',
  'market-status--error': statusLevel.value === 'error',
  'market-status--running': statusLevel.value === 'running',
}))

const menuItems = [
  { index: '/market', label: '行情概览', icon: TrendCharts },
  { index: '/explore', label: '标的查询', icon: Search },
  { index: '/global', label: '全球股指', icon: Compass },
  { index: '/bond', label: '债券收益率', icon: Coin },
  { index: '/watchlist', label: '自选管理', icon: Star },
  { index: '/alerts', label: '涨跌提醒', icon: Bell },
  { index: '/monitor', label: '系统监控', icon: Monitor },
]

async function handleLogout() {
  await ElMessageBox.confirm('确定退出登录？', '提示', { type: 'warning' })
  clearAuth()
  router.push('/login')
}

onMounted(async () => {
  try {
    await syncMarketStatusLog()
    await fetchMarketStatus()
  } catch {
    /* 后端未启动时忽略 */
  }
})

onUnmounted(() => {
  teardownMarketStatusPoll()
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
        <el-menu-item v-for="item in menuItems" :key="item.index" :index="item.index">
          <el-icon class="menu-icon">
            <component :is="item.icon" />
          </el-icon>
          <span>{{ item.label }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="topbar">
        <div
          class="market-status"
          :class="statusClass"
          :title="lastError || statusLabel"
        >
          <span class="market-status__dot" />
          <div class="market-status__text">
            <div>{{ statusLabel }}</div>
            <div class="market-status__meta">
              上次刷新 {{ lastRefreshText }} · 缓存 {{ quoteCount }} 条
            </div>
          </div>
        </div>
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
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-radius: var(--radius-sm);
  color: #fff;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  box-shadow: var(--shadow);
  height: 60px;
  padding: 0 var(--space-page);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.user-name {
  color: var(--muted);
  font-size: 0.9rem;
}

.main-content {
  background: var(--bg);
  min-height: calc(100vh - 60px);
  padding: var(--space-page);
}
</style>
