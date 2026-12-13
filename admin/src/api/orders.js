import request from '@/utils/request'

// 管理端订单：列表支持 status 与 keyword，发货走子资源 POST /admin/orders/:id/ship
export const getAdminOrders = (params) => request.get('/admin/orders', { params })
export const shipOrder = (id, data) => request.post(`/admin/orders/${id}/ship`, data)