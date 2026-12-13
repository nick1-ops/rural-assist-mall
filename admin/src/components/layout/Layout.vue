<template>
  <el-container class="layout">
    <el-aside :width="collapse ? 'var(--app-sidebar-collapse-width)' : 'var(--app-sidebar-width)'" class="layout-aside">
      <Sidebar :collapse="collapse" />
    </el-aside>
    <el-container>
      <el-header class="layout-header">
        <Header :collapse="collapse" @toggle="toggle" />
      </el-header>
      <el-main class="layout-main">
        <router-view v-slot="{ Component }">
          <keep-alive :max="4">
            <component :is="Component" />
          </keep-alive>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, watch } from 'vue'
import Sidebar from './Sidebar.vue'
import Header from './Header.vue'

const COLLAPSE_KEY = 'admin-sidebar-collapse'
const collapse = ref(localStorage.getItem(COLLAPSE_KEY) === '1')

function toggle() {
  collapse.value = !collapse.value
}

watch(collapse, (value) => {
  localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0')
})
</script>

<style scoped>
.layout {
  height: 100vh;
}

.layout-aside {
  background: var(--app-sidebar-bg);
  transition: width 0.2s ease;
  overflow: hidden;
}

.layout-header {
  height: var(--app-header-height);
  padding: 0 var(--app-gap);
  background: var(--app-bg-card);
  border-bottom: 1px solid var(--app-border-color);
}

.layout-main {
  padding: 0;
  background: var(--app-bg-page);
  overflow-y: auto;
}
</style>