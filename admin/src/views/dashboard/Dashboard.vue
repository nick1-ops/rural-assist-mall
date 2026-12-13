<template>
  <div class="page">
    <div class="page-header">
      <h2 class="page-title">概览</h2>
      <span class="page-tip">数据由现有接口聚合，未单独提供统计接口</span>
    </div>

    <el-row :gutter="16">
      <el-col v-for="card in cards" :key="card.key" :xs="24" :sm="12" :md="6">
        <el-card shadow="never" class="stat-card">
          <div class="stat-label">{{ card.label }}</div>
          <div class="stat-value" :class="card.tone">{{ card.value }}</div>
          <div class="stat-foot">{{ card.foot }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="quick-card">
      <template #header>
        <div class="card-header">
          <span>常用操作</span>
          <span class="muted">按主流程走：先审核农户，再维护商品，最后处理发货</span>
        </div>
      </template>
      <div class="quick-actions">
        <el-button type="primary" @click="router.push('/product')">商品管理</el-button>
        <el-button @click="router.push('/order')">订单发货</el-button>
        <el-button @click="router.push('/supplier')">农户审核</el-button>
        <el-button @click="router.push('/category')">查看分类</el-button>
        <el-button text @click="load">刷新数据</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getAdminProducts } from '@/api/products'
import { getAdminOrders } from '@/api/orders'

const router = useRouter()
const stats = ref({ products: 0, pending: 0, toShip: 0, orders: 0 })

const cards = computed(() => [
  { key: 'products', label: '商品总数', value: stats.value.products, foot: '含待审核与已下架', tone: '' },
  { key: 'pending', label: '待审核商品', value: stats.value.pending, foot: '审核通过后才会上架', tone: 'is-warning' },
  { key: 'toShip', label: '待发货订单', value: stats.value.toShip, foot: '已付款，等待填写物流', tone: 'is-primary' },
  { key: 'orders', label: '订单总数', value: stats.value.orders, foot: '全部状态合计', tone: '' }
])

async function load() {
  // 四个计数用同一组接口的 total 字段，避免为概览单独造接口
  const [products, pending, toShip, orders] = await Promise.all([
    getAdminProducts({ page: 1, size: 1 }).catch(() => ({ total: 0 })),
    getAdminProducts({ page: 1, size: 1, auditStatus: 0 }).catch(() => ({ total: 0 })),
    getAdminOrders({ page: 1, size: 1, status: 1 }).catch(() => ({ total: 0 })),
    getAdminOrders({ page: 1, size: 1 }).catch(() => ({ total: 0 }))
  ])
  stats.value = {
    products: products.total,
    pending: pending.total,
    toShip: toShip.total,
    orders: orders.total
  }
}

onMounted(load)
</script>

<style scoped>
.stat-card {
  margin-bottom: var(--app-gap);
}

.stat-label {
  color: var(--app-text-secondary);
  font-size: 13px;
}

.stat-value {
  margin: var(--app-gap-sm) 0 4px;
  font-size: 30px;
  font-weight: 600;
  color: var(--app-text-primary);
}

.stat-value.is-warning {
  color: var(--app-color-warning);
}

.stat-value.is-primary {
  color: var(--app-color-primary);
}

.stat-foot {
  color: var(--app-text-secondary);
  font-size: 12px;
}

.quick-card {
  margin-top: var(--app-gap-sm);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-gap-md);
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--app-gap-md);
}
</style>