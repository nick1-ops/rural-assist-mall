<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h2 class="page-title">农户审核</h2>
        <p class="page-tip">审核通过后农户的商品才可上架；驳回需填写审核意见</p>
      </div>
    </div>

    <el-card shadow="never">
      <el-tabs v-model="statusTab" @tab-change="onTabChange">
        <el-tab-pane label="待审核" name="0" />
        <el-tab-pane label="已通过" name="1" />
        <el-tab-pane label="已驳回" name="2" />
        <el-tab-pane label="全部" name="" />
      </el-tabs>

      <div class="filter-bar">
        <el-input
          v-model="query.keyword"
          placeholder="农户名称 / 联系人关键词"
          clearable
          style="width: 240px"
          @keyup.enter="fetchData(true)"
        />
        <el-button type="primary" :loading="loading" @click="fetchData(true)">查询</el-button>
        <el-button @click="onReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="list" border stripe row-key="id">
        <el-table-column prop="name" label="农户 / 合作社" min-width="180" />
        <el-table-column prop="contact_name" label="联系人" width="110" />
        <el-table-column label="联系电话" width="140">
          <template #default="{ row }">{{ row.contact_phone }}</template>
        </el-table-column>
        <el-table-column label="所在地区" min-width="180">
          <template #default="{ row }">
            {{ [row.province, row.city, row.district].filter(Boolean).join(' ') }}
          </template>
        </el-table-column>
        <el-table-column label="审核状态" width="110">
          <template #default="{ row }">
            <el-tag :type="auditTagType(row.status)" size="small">{{ auditText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="审核意见" min-width="160">
          <template #default="{ row }">
            <span :class="{ muted: !row.audit_remark }">{{ row.audit_remark || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openAudit(row)">审核</el-button>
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

    <el-dialog
      v-model="auditVisible"
      title="审核农户资质"
      width="460px"
      :close-on-click-modal="false"
    >
      <p class="audit-target">农户：{{ current?.name }}（{{ current?.contact_name }}）</p>
      <el-form ref="auditFormRef" :model="auditForm" :rules="auditRules" label-width="80px">
        <el-form-item label="审核结果" prop="status">
          <el-radio-group v-model="auditForm.status">
            <el-radio :value="1">通过</el-radio>
            <el-radio :value="2">驳回</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="审核意见" prop="remark">
          <el-input
            v-model="auditForm.remark"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            placeholder="驳回时必填，说明需要补充的材料"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditVisible = false">取消</el-button>
        <el-button type="primary" :loading="auditing" @click="submitAudit">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { auditSupplier, getSuppliers } from '@/api/suppliers'
import { useTable } from '@/composables/useTable'
import { auditTagType, auditText } from '@/utils/format'

const statusTab = ref('0')
const auditVisible = ref(false)
const auditing = ref(false)
const current = ref(null)
const auditFormRef = ref(null)
const auditForm = reactive({ status: 1, remark: '' })

const { query, list, total, loading, page, size, fetchData, reset, onPageChange, onSizeChange } = useTable(
  getSuppliers,
  { keyword: '', status: '0' },
  10
)

// 驳回必须写意见，通过可不写
const auditRules = computed(() => ({
  status: [{ required: true, message: '请选择审核结果', trigger: 'change' }],
  remark:
    auditForm.status === 2
      ? [{ required: true, message: '驳回时请填写审核意见', trigger: 'blur' }]
      : []
}))

function onTabChange(name) {
  query.status = name
  fetchData(true)
}

function onReset() {
  statusTab.value = '0'
  query.status = '0'
  reset()
}

function openAudit(row) {
  current.value = { ...row }
  auditForm.status = 1
  auditForm.remark = ''
  auditVisible.value = true
}

async function submitAudit() {
  const valid = await auditFormRef.value.validate().catch(() => false)
  if (!valid) return
  auditing.value = true
  try {
    await auditSupplier(current.value.id, { status: auditForm.status, remark: auditForm.remark.trim() || null })
    ElMessage.success(auditForm.status === 1 ? '已通过' : '已驳回')
    auditVisible.value = false
    fetchData()
  } catch (error) {
    // 拦截器已提示
  } finally {
    auditing.value = false
  }
}

onMounted(() => fetchData())
</script>

<style scoped>
.audit-target {
  margin: 0 0 var(--app-gap-md);
  color: var(--app-text-regular);
}
</style>