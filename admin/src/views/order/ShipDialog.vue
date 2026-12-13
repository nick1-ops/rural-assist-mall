<template>
  <el-dialog
    :model-value="visible"
    title="订单发货"
    width="480px"
    :close-on-click-modal="false"
    @update:model-value="emit('update:visible', $event)"
    @closed="onClosed"
  >
    <el-descriptions :column="1" size="small" border class="order-brief">
      <el-descriptions-item label="订单号">{{ order?.order_no }}</el-descriptions-item>
      <el-descriptions-item label="收货人">{{ order?.receiver }}</el-descriptions-item>
      <el-descriptions-item label="应付金额">{{ formatYuan(order?.pay_amount ?? order?.total_amount) }}</el-descriptions-item>
    </el-descriptions>

    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <el-form-item label="物流公司" prop="companyCode">
        <el-select v-model="form.companyCode" placeholder="请选择" style="width: 100%" @change="onCompanyChange">
          <el-option v-for="item in companies" :key="item.code" :label="item.name" :value="item.code" />
        </el-select>
      </el-form-item>
      <el-form-item label="公司名称" prop="companyName">
        <el-input v-model="form.companyName" maxlength="100" placeholder="选择物流公司后自动填充，可修改" />
      </el-form-item>
      <el-form-item label="运单号" prop="trackingNo">
        <el-input v-model="form.trackingNo" maxlength="100" placeholder="请输入运单号" />
      </el-form-item>
    </el-form>

    <p class="cell-sub">运单号唯一，重复提交会被后端拦截并返回 4002。</p>

    <template #footer>
      <el-button @click="emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="onSubmit">确认发货</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { shipOrder } from '@/api/orders'
import { formatYuan } from '@/utils/format'

const props = defineProps({
  visible: { type: Boolean, default: false },
  order: { type: Object, default: null }
})

const emit = defineEmits(['update:visible', 'submitted'])

const companies = [
  { code: 'SF', name: '顺丰速运' },
  { code: 'ZTO', name: '中通快递' },
  { code: 'YTO', name: '圆通速递' },
  { code: 'JD', name: '京东物流' },
  { code: 'EMS', name: '中国邮政' },
  { code: 'OTHER', name: '其他' }
]

const formRef = ref(null)
const submitting = ref(false)
const form = reactive({ companyCode: '', companyName: '', trackingNo: '' })

const rules = {
  companyCode: [{ required: true, message: '请选择物流公司', trigger: 'change' }],
  companyName: [{ required: true, message: '请填写公司名称', trigger: 'blur' }],
  trackingNo: [
    { required: true, message: '请输入运单号', trigger: 'blur' },
    { min: 6, max: 100, message: '运单号长度 6—100 位', trigger: 'blur' }
  ]
}

function onCompanyChange(code) {
  const hit = companies.find((item) => item.code === code)
  form.companyName = hit ? hit.name : ''
}

watch(
  () => props.visible,
  (visible) => {
    if (!visible) return
    Object.assign(form, { companyCode: '', companyName: '', trackingNo: '' })
  }
)

async function onSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    await shipOrder(props.order.id, {
      companyCode: form.companyCode,
      companyName: form.companyName.trim(),
      trackingNo: form.trackingNo.trim()
    })
    emit('submitted')
  } catch (error) {
    // 错误已在拦截器提示（4002 表示状态不允许或单号重复）
    if (error.code === 4002) ElMessage.warning('当前订单不可发货：状态已变更或运单号重复')
  } finally {
    submitting.value = false
  }
}

function onClosed() {
  formRef.value?.resetFields()
}
</script>

<style scoped>
.order-brief {
  margin-bottom: var(--app-gap);
}
</style>