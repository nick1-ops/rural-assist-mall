import request from '@/utils/request'

// 首页轮播：本期只读，管理端不做增删改
export const getBanners = () => request.get('/banners')