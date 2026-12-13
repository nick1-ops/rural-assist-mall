<template>
  <el-dialog
    :model-value="visible"
    :title="isEdit ? '编辑商品' : '新增商品'"
    width="720px"
    :close-on-click-modal="false"
    @update:model-value="emit('update:visible', $event)"
    @closed="onClosed"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="所属农户" prop="supplier_id">
            <el-select v-model="form.supplier_id" placeholder="请选择农户" style="width: 100%">
              <el-option v-for="item in suppliers" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="分类" prop="category_id">
            <el-select v-model="form.category_id" placeholder="请选择分类" filterable style="width: 100%">
              <el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="商品名称" prop="name">
        <el-input v-model="form.name" maxlength="150" show-word-limit placeholder="如：五常稻花香大米 5kg" />
      </el-form-item>

      <el-form-item label="副标题" prop="subtitle">
        <el-input v-model="form.subtitle" maxlength="255" placeholder="一句话卖点，可留空" />
      </el-form-item>

      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="价格" prop="price">
            <el-input-number v-model="form.price" :min="0.01" :precision="2" :step="1" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="库存" prop="stock">
            <el-input-number v-model="form.stock" :min="0" :precision="0" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="产地" prop="origin">
            <el-input v-model="form.origin" maxlength="255" placeholder="如：黑龙江五常" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="主图地址" prop="main_image">
        <div class="image-row">
          <el-input v-model="form.main_image" placeholder="可直接粘贴 URL，或用右侧上传" />
          <el-upload
            :show-file-list="false"
            :http-request="onUpload"
            accept="image/jpeg,image/png,image/webp"
          >
            <el-button :loading="uploading">上传</el-button>
          </el-upload>
          <el-image
            v-if="form.main_image"
            :src="resolveImage(form.main_image)"
            fit="cover"
            class="preview"
            :preview-src-list="[resolveImage(form.main_image)]"
            preview-teleported
          />
        </div>
        <div class="cell-sub">仅支持 JPG / PNG / WebP，单张不超过 2MB</div>
      </el-form-item>

      <el-form-item label="商品图集" prop="imagesText">
        <el-input
          v-model="form.imagesText"
          type="textarea"
          :rows="2"
          placeholder="每行一个图片地址，可留空"
        />
      </el-form-item>

      <el-form-item label="商品详情" prop="detail">
        <el-input v-model="form.detail" type="textarea" :rows="3" placeholder="规格、储存方式、发货说明等" />
      </el-form-item>

      <el-alert
        type="info"
        :closable="false"
        show-icon
        :title="isEdit
          ? '修改会保留当前审核状态；图集按新内容整体替换'
          : '新增商品默认待审核，审核通过并上架后才会出现在用户端'"
      />
    </el-form>

    <template #footer>
      <el-button @click="emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="onSubmit">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { createProduct, getAdminProduct, updateProduct } from '@/api/products'
import { uploadImage } from '@/api/upload'
import { resolveImage } from '@/utils/format'

const props = defineProps({
  visible: { type: Boolean, default: false },
  formData: { type: Object, default: null },
  categoryOptions: { type: Array, default: () => [] },
  suppliers: { type: Array, default: () => [] }
})

const emit = defineEmits(['update:visible', 'submit'])

const formRef = ref(null)
const submitting = ref(false)
const uploading = ref(false)
const isEdit = computed(() => Boolean(props.formData && props.formData.id))

const form = reactive({
  supplier_id: null,
  category_id: null,
  name: '',
  subtitle: '',
  price: 1,
  stock: 0,
  origin: '',
  main_image: '',
  imagesText: '',
  detail: '',
  audit_status: 0
})

const rules = {
  supplier_id: [{ required: true, message: '请选择所属农户', trigger: 'change' }],
  category_id: [{ required: true, message: '请选择分类', trigger: 'change' }],
  name: [
    { required: true, message: '请输入商品名称', trigger: 'blur' },
    { min: 2, max: 150, message: '名称长度 2—150 位', trigger: 'blur' }
  ],
  price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
  stock: [{ required: true, message: '请输入库存', trigger: 'blur' }]
}

// 编辑时深拷贝一份，取消不会把列表数据改脏
// 编辑还要回拉详情：列表接口不带图集，不回填就会在保存时把原有图集整体清空
let detailSeq = 0

watch(
  () => props.visible,
  async (visible) => {
    if (!visible) return
    const source = props.formData
    Object.assign(form, {
      supplier_id: source?.supplier_id ?? null,
      category_id: source?.category_id ?? null,
      name: source?.name || '',
      subtitle: source?.subtitle || '',
      price: source ? Number(source.price) : 1,
      stock: source ? Number(source.stock) : 0,
      origin: source?.origin || '',
      main_image: source?.main_image || '',
      imagesText: '',
      detail: source?.detail || '',
      audit_status: source?.audit_status ?? 0
    })
    if (!source?.id) return
    const seq = ++detailSeq
    try {
      const detail = await getAdminProduct(source.id)
      if (seq !== detailSeq) return
      form.imagesText = (detail?.images || [])
        .map((item) => (typeof item === 'string' ? item : item.image_url))
        .filter(Boolean)
        .join('\n')
    } catch (error) {
      // 详情拉取失败不阻塞编辑：提示已在拦截器统一处理
    }
  },
  { immediate: true }
)

async function onUpload(options) {
  uploading.value = true
  try {
    const data = await uploadImage(options.file)
    form.main_image = data.url
    ElMessage.success('上传成功')
  } catch (error) {
    // 错误提示已在 request 拦截器统一处理
  } finally {
    uploading.value = false
  }
}

function buildPayload() {
  const images = form.imagesText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const payload = {
    supplier_id: form.supplier_id,
    category_id: form.category_id,
    name: form.name.trim(),
    subtitle: form.subtitle.trim(),
    price: Number(form.price),
    stock: Number(form.stock),
    origin: form.origin.trim(),
    main_image: form.main_image.trim(),
    detail: form.detail.trim(),
    images
  }
  // 编辑必须回传原审核状态：后端把缺省的 audit_status 视为 0，会把已通过的商品打回待审
  if (isEdit.value) payload.audit_status = form.audit_status
  return payload
}

async function onSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    const payload = buildPayload()
    const result = isEdit.value ? await updateProduct(props.formData.id, payload) : await createProduct(payload)
    ElMessage.success(isEdit.value ? '保存成功' : '新增成功，待审核通过后上架')
    emit('submit', { ...result, isCreate: !isEdit.value })
    emit('update:visible', false)
  } catch (error) {
    // 统一提示已由拦截器完成
  } finally {
    submitting.value = false
  }
}

function onClosed() {
  formRef.value?.resetFields()
}
</script>

<style scoped>
.image-row {
  display: flex;
  gap: var(--app-gap-sm);
  align-items: center;
  width: 100%;
}

.preview {
  width: 44px;
  height: 44px;
  border-radius: 4px;
  border: 1px solid var(--app-border-color);
  flex: none;
}
</style>