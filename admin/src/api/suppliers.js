import request from '@/utils/request'

// 农户入驻申请与审核
export const getSuppliers = (params) => request.get('/admin/suppliers', { params })
export const auditSupplier = (id, data) => request.patch(`/admin/suppliers/${id}/audit`, data)