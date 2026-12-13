// 纯函数：可单测，不依赖 Vue 运行时
export function formatYuan(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '¥0.00'
  return `¥${amount.toFixed(2)}`
}

// 后端存的是本地时间字符串（2026-12-14 04:18:15），直接截到分钟展示
export function formatDateTime(value) {
  if (!value) return '-'
  return String(value).slice(0, 16)
}

export function statusText(status) {
  const map = {
    0: '待付款',
    1: '已付款',
    2: '已发货',
    3: '已完成',
    4: '已取消',
    5: '预留'
  }
  return map[Number(status)] || '未知'
}

export function statusTagType(status) {
  const map = {
    0: 'warning',
    1: 'primary',
    2: 'success',
    3: 'info',
    4: 'danger',
    5: 'info'
  }
  return map[Number(status)] || 'info'
}

export function auditText(auditStatus) {
  const map = { 0: '待审核', 1: '审核通过', 2: '审核驳回' }
  return map[Number(auditStatus)] || '未知'
}

export function auditTagType(auditStatus) {
  const map = { 0: 'warning', 1: 'success', 2: 'danger' }
  return map[Number(auditStatus)] || 'info'
}

// 后端返回的图片可能是 /uploads/xxx.png 相对路径，也可能是外链
export function resolveImage(url) {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  return url.startsWith('/') ? url : `/${url}`
}