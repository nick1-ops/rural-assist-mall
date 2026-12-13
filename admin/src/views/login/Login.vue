<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-brand">
        <span class="login-logo">助</span>
        <div>
          <h1 class="login-title">助农商城 · 管理端</h1>
          <p class="login-sub">乡村振兴助农商城后台，仅管理员可登录</p>
        </div>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent="onSubmit">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" autocomplete="username" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            show-password
            autocomplete="current-password"
            @keyup.enter="onSubmit"
          />
        </el-form-item>
        <el-button type="primary" class="login-submit" :loading="loading" @click="onSubmit">登 录</el-button>
      </el-form>

      <p class="login-tip">课程演示账号：admin / 123456</p>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const formRef = ref(null)
const loading = ref(false)
const form = reactive({ username: '', password: '' })
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' }
  ]
}

async function onSubmit() {
  if (loading.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await userStore.login({ username: form.username.trim(), password: form.password })
    ElMessage.success('登录成功')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
    router.replace(redirect)
  } catch (error) {
    ElMessage.error(error.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e8f3ec 0%, #f5f7fa 60%);
}

.login-card {
  width: 400px;
  padding: 32px;
  background: var(--app-bg-card);
  border-radius: 10px;
  box-shadow: 0 12px 32px rgba(31, 45, 36, 0.12);
}

.login-brand {
  display: flex;
  gap: var(--app-gap-md);
  align-items: center;
  margin-bottom: 24px;
}

.login-logo {
  width: 44px;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--app-radius);
  background: var(--app-color-primary);
  color: #fff;
  font-size: 20px;
  font-weight: 700;
}

.login-title {
  margin: 0;
  font-size: 20px;
}

.login-sub {
  margin: 4px 0 0;
  color: var(--app-text-secondary);
  font-size: 13px;
}

.login-submit {
  width: 100%;
  margin-top: var(--app-gap-sm);
}

.login-tip {
  margin: var(--app-gap) 0 0;
  text-align: center;
  color: var(--app-text-secondary);
  font-size: 12px;
}
</style>