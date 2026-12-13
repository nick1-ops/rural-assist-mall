<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2 class="page-title">商品管理</h2>
        <p class="page-tip">公开接口只返回上架且审核通过的商品，这里走管理端接口，能看到全部状态</p>
      </div>
      <el-button type="primary" @click="openCreate">新增商品</el-button>
    </div>

    <el-card shadow="never">
      <div class="filter-bar">
        <el-input
          v-model="query.keyword"
          placeholder="商品名称关键词"
          clearable
          style="width: 220px"
          @keyup.enter="fetchData(true)"
        />
        <el-select v-model="query.categoryId" placeholder="全部分类" clearable style="width: 200px">
          <el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-select v-model="query.status" placeholder="上下架状态" clearable style="width: 150px">
          <el-option label="已上架" :value="1" />
          <el-option label="已下架" :value="0" />
        </el-select>
        <el-select v-model="query.auditStatus" placeholder="审核状态" clearable style="width: 150px">
          <el-option label="待审核" :value="0" />
          <el-option label="审核通过" :value="1" />
          <el-option label="审核驳回" :value="2" />
        </el-select>
        <el-button type="primary" :loading="loading" @click="fetchData(true)">查询</el-button>
        <el-button @click="onReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe row-key="id">
        <el-table-column label="商品" min-width="240">
          <template #default="{ row }">
            <div class="product-cell">
              <el-image
                v-if="row.main_image"
                :src="resolveImage(row.main_image)"
                fit="cover"
                class="cell-thumb"
                :preview-src-list="[resolveImage(row.main_image)]"
                preview-teleported
              />
              <div v-else class="cell-thumb placeholder">无图</div>
              <div>
                <div>{{ row.name }}</div>
                <div class="cell-sub">{{ row.subtitle || '—' }}</div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="分类" width="120">
          <template #default="{ row }">{{ row.category_name || categoryName(categoryOptions, row.category_id) }}</template>
        </el-table-column>
        <el-table-column label="农户" width="140">
          <template #default="{ row }">{{ row.supplier_name || `#${row.supplier_id}` }}</template>
        </el-table-column>
        <el-table-column label="价格" width="110" align="right">
          <template #default="{ row }">{{ formatYuan(row.price) }}</template>
        </el-table-column>
        <el-table-column label="库存" width="90" align="right">
          <template #default="{ row }">
            <el-tag v-if="row.stock === 0" type="danger" size="small">缺货</el-tag>
            <span v-else>{{ row.stock }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="sales" label="销量" width="80" align="right" />
        <el-table-column label="审核" width="110">
          <template #default="{ row }">
            <el-tag :type="auditTagType(row.audit_status)" size="small">{{ auditText(row.audit_status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="上下架" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small" effect="plain">
              {{ row.status === 1 ? '已上架' : '已下架' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="row.audit_status !== 1" link type="success" @click="changeAudit(row, 1)">通过</el-button>
            <el-button v-if="row.audit_status !== 2" link type="danger" @click="changeAudit(row, 2)">驳回</el-button>
            <el-button link :type="row.status === 1 ? 'warning' : 'success'" @click="toggleStatus(row)">
              {{ row.status === 1 ? '下架' : '上架' }}
            </el-button>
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

    <ProductForm
      v-model:visible="formVisible"
      :form-data="editing"
      :category-options="categoryOptions"
      :suppliers="suppliers"
      @submit="onSubmit"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ProductForm from './ProductForm.vue'
import { getAdminProducts, updateProductStatus, auditProduct } from '@/api/products'
import { getCategories } from '@/api/categories'
import { getSuppliers } from '@/api/suppliers'
import { useTable } from '@/composables/useTable'
import { flattenCategories, categoryName } from '@/utils/category'
import { auditTagType, auditText, formatYuan, resolveImage } from '@/utils/format'
import { useProductStore } from '@/store/product'

const productStore = useProductStore()
const categoryOptions = ref([])
const suppliers = ref([])
const formVisible = ref(false)
const editing = ref(null)

const { query, list, total, loading, page, size, fetchData, reset, onPageChange, onSizeChange } = useTable(
  getAdminProducts,
  { ...productStore.query },
  10
)

async function loadMeta() {
  const [categories, supplierPage] = await Promise.all([
    getCategories().catch(() => []),
    getSuppliers({ page: 1, size: 50 }).catch(() => ({ list: [] }))
  ])
  categoryOptions.value = flattenCategories(categories)
  suppliers.value = supplierPage.list || []
}

function openCreate() {
  editing.value = null
  formVisible.value = true
}

function openEdit(row) {
  editing.value = { ...row }
  formVisible.value = true
}

async function onSubmit(payload) {
  formVisible.value = false
  await fetchData()
  ElMessage.success(payload?.isCreate ? '已创建，待审核通过后上架' : '已保存')
}

// 审核只改审核状态；通过后若仍为下架，提示管理员再上架
async function changeAudit(row, auditStatus) {
  const label = auditStatus === 1 ? '通过' : '驳回'
  await ElMessageBox.confirm(`确定${label}「${row.name}」的审核吗？`, '商品审核', { type: 'warning' })
  const result = await auditProduct(row.id, auditStatus)
  if (auditStatus === 1 && result?.status === 0) {
    ElMessage.success('审核已通过，商品仍是下架状态，点“上架”后才对用户可见')
  } else {
    ElMessage.success(`已${label}`)
  }
  fetchData()
}

async function toggleStatus(row) {
  const next = row.status === 1 ? 0 : 1
  const action = next === 1 ? '上架' : '下架'
  await ElMessageBox.confirm(`确定${action}「${row.name}」吗？`, '提示', { type: 'warning' })
  await updateProductStatus(row.id, next)
  ElMessage.success(`${action}成功`)
  fetchData()
}

function onReset() {
  reset()
  productStore.resetQuery()
}

onMounted(async () => {
  await loadMeta()
  await fetchData()
  // 条件变化时才写回 store，避免每次请求都触发持久化
  productStore.$patch({ query: { ...query }, page: page.value, size: size.value })
})
</script>

<style scoped>
.product-cell {
  display: flex;
  gap: var(--app-gap-md);
  align-items: center;
}

.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--app-text-secondary);
  font-size: 12px;
}
</style>