<template>
  <div class="sidebar">
    <div class="brand">
      <span class="brand-logo">助</span>
      <span v-show="!collapse" class="brand-text">助农商城</span>
    </div>
    <el-menu
      :default-active="route.path"
      :collapse="collapse"
      :collapse-transition="false"
      background-color="transparent"
      text-color="var(--app-sidebar-text)"
      active-text-color="#ffffff"
      router
    >
      <el-menu-item v-for="item in menus" :key="item.path" :index="item.path">
        <el-icon><component :is="item.icon" /></el-icon>
        <template #title>{{ item.title }}</template>
      </el-menu-item>
    </el-menu>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

defineProps({
  collapse: {
    type: Boolean,
    default: false
  }
})

const route = useRoute()
const router = useRouter()

// 菜单直接由路由表推导，新增页面只改 router/index.js 一处
const menus = computed(() => {
  const layout = router.options.routes.find((item) => item.path === '/')
  return (layout?.children || []).map((child) => ({
    path: `/${child.path}`,
    title: child.meta.title,
    icon: child.meta.icon || 'Menu'
  }))
})
</script>

<style scoped>
.sidebar {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.brand {
  height: var(--app-header-height);
  display: flex;
  align-items: center;
  gap: var(--app-gap-sm);
  padding: 0 18px;
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.brand-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--app-radius);
  background: var(--app-color-primary);
  font-weight: 600;
}

.brand-text {
  font-size: 16px;
  font-weight: 600;
  white-space: nowrap;
}

:deep(.el-menu) {
  border-right: none;
  flex: 1;
}

:deep(.el-menu-item.is-active) {
  background: var(--app-color-primary);
  border-radius: var(--app-radius);
  margin: 4px 8px;
}

:deep(.el-menu-item) {
  margin: 4px 8px;
  border-radius: var(--app-radius);
}

:deep(.el-menu--collapse .el-menu-item) {
  margin: 4px;
}
</style>