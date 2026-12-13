import request from '@/utils/request'

// 上传：后端只接受单文件、字段名 file、2MB 以内
export const uploadImage = (file) => {
  const form = new FormData()
  form.append('file', file)
  return request.post('/upload', form, { timeout: 30000 })
}