import request from '@/utils/request'

// 分类树：后端一次返回启用分类，前端拍平后给下拉用
export const getCategories = () => request.get('/categories')