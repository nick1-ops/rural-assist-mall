<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2 class="page-title">分类查看</h2>
        <p class="page-tip">本期只读：后端未提供分类增删改接口，需要时先补 /api/admin/categories</p>
      </div>
      <el-button :loading="loading" @click="load">刷新</el-button>
    </div>

    <el-card shadow="never">
      <el-table v-loading="loading" :data="rows" border stripe row-key="id">
        <el-table-column label="分类名称" min-width="240">
          <template #default="{ row }">
            <span :style="{ paddingLeft: `${row.level * 20}px` }">
              <span v-if="row.level > 0" class="muted">└ </span>{{ row.name }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="id" label="ID" width="90" />
        <el-table-column prop="sort" label="排序" width="90" />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small" effect="plain">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { getCategories } from '@/api/categories'
import { flattenForTable } from '@/utils/category'

const loading = ref(false)
const rows = ref([])

async function load() {
  loading.value = true
  try {
    const tree = await getCategories()
    rows.value = flattenForTable(tree)
  } catch (error) {
    rows.value = []
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>