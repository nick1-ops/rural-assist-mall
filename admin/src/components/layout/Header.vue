<template>
  <div class="header">
    <div class="header-left">
      <el-button text :aria-label="collapse ? '展开侧边栏' : '收起侧边栏'" @click="emit('toggle')">
        <el-icon :size="18">
          <Expand v-if="collapse" />
          <Fold v-else />
        </el-icon>
      </el-button>
      <el-breadcrumb separator="/">
        <el-breadcrumb-item :to="{ path: '/dashboard' }">首页</el-breadcrumb-item>
        <el-breadcrumb-item v-for="item in crumbs" :key="item.path">{{ item.meta.title }}</el-breadcrumb-item>
      </el-breadcrumb>
    </div>
    <div class="header-right">
      <el-tag type="success" effect="plain" size="small">{{ userStore.isAdmin ? '管理员' : '访客' }}</el-tag>
      <el-dropdown @command="onCommand">
        <span class="user">
          <el-avatar :size="28" :src="userStore.user?.avatar || ''">{{ nicknameInitial }}</el-avatar>
          <span class="user-name">{{ userStore.nickname }}</span>
          <el-icon><ArrowDown /></el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">个人中心</el-dropdown-item>
            <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/store/user'

defineProps({
  collapse: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle'])
const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const crumbs = computed(() => route.matched.filter((item) => item.meta && item.meta.title))
const nicknameInitial = computed(() => (userStore.nickname || '管').slice(0, 1))

async function onCommand(command) {
  if (command === 'profile') {
    ElMessage.info('个人中心本期未实现，资料修改请走接口 /api/users/me')
    return
  }
  if (command === 'logout') {
    await ElMessageBox.confirm('确定退出登录吗？', '提示', { type: 'warning' })
    userStore.logout()
    router.replace('/login')
  }
}
</script>

<style scoped>
.header {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-left,
.header-right {
  display: flex;
  align-items: center;
  gap: var(--app-gap-md);
}

.user {
  display: flex;
  align-items: center;
  gap: var(--app-gap-sm);
  cursor: pointer;
  color: var(--app-text-regular);
}

.user-name {
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>