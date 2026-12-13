<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2 class="page-title">订单管理</h2>
        <p class="page-tip">默认停在待发货，便于集中处理；发货后订单进入已发货状态，由用户确认收货</p>
      </div>
    </div>

    <el-card shadow="never">
      <el-tabs v-model="statusTab" @tab-change="onTabChange">
        <el-tab-pane label="待发货" name="1" />
        <el-tab-pane label="待付款" name="0" />
        <el-tab-pane label="已发货" name="2" />
        <el-tab-pane label="已完成" name="3" />
        <el-tab-pane label="已取消" name="4" />
        <el-tab-pane label="全部" name="" />
      </el-tabs>

      <div class="filter-bar">
        <el-input
          v-model="query.keyword"
          placeholder="订单号 / 收货人关键词"
          clearable
          style="width: 260px"
          @keyup.enter="fetchData(true)"
        />
        <el-button type="primary" :loading="loading" @click="fetchData(true)">查询</el-button>
        <el-button @click="onReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe row-key="id">
        <el-table-column prop="order_no" label="订单号" min-width="200" />
        <el-table-column prop="receiver" label="收货人" width="120" />
        <el-table-column label="应付金额" width="120" align="right">
          <template #default="{ row }">{{ formatYuan(row.pay_amount ?? row.total_amount) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="下单时间" width="170">
          <template #default="{ row }">{{ formatDateTime(row.create_time) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 1" link type="primary" @click="openShip(row)">发货</el-button>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-bar">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next"
          :total="total"
          :current-page="page"
          :page-size="size"
          :page-sizes="[10, 20, 50]"
          @current-change="onPageChange"
          @size-change="onSizeChange"
        />
      </div>
    </el-card>

    <ShipDialog
      v-model:visible="shipVisible"
      :order="shipping"
      @submitted="onShipped"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import ShipDialog from './ShipDialog.vue'
import { getAdminOrders } from '@/api/orders'
import { useTable } from '@/composables/useTable'
import { formatDateTime, formatYuan, statusTagType, statusText } from '@/utils/format'

const statusTab = ref('1')
const shipVisible = ref(false)
const shipping = ref(null)

const { query, list, total, loading, page, size, fetchData, reset, onPageChange, onSizeChange } = useTable(
  getAdminOrders,
  { keyword: '', status: '1' },
  10
)

function onTabChange(name) {
  query.status = name
  fetchData(true)
}

function onReset() {
  statusTab.value = '1'
  query.status = '1'
  reset()
}

function openShip(row) {
  shipping.value = { ...row }
  shipVisible.value = true
}

function onShipped() {
  shipVisible.value = false
  ElMessage.success('发货成功')
  fetchData()
}

onMounted(() => fetchData())
</script>