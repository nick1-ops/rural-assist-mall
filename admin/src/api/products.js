import request from '@/utils/request'

// 公开商品接口（只返回上架且审核通过的数据），移动端也用这一组
export const getProducts = (params) => request.get('/products', { params })
export const getProduct = (id) => request.get(`/products/${id}`)

// 管理端商品接口：能看到待审核与已下架商品
export const getAdminProducts = (params) => request.get('/admin/products', { params })
export const getAdminProduct = (id) => request.get(`/admin/products/${id}`)
export const createProduct = (data) => request.post('/admin/products', data)
export const updateProduct = (id, data) => request.put(`/admin/products/${id}`, data)
export const updateProductStatus = (id, status) => request.patch(`/admin/products/${id}/status`, { status })
// 审核与上下架分开：通过只改 audit_status，上架仍由 status 控制；入参名与农户审核一致，同为 status
export const auditProduct = (id, status) => request.patch(`/admin/products/${id}/audit`, { status })