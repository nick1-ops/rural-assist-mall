import request from '@/utils/request'

// 登录：管理员与普通用户共用同一接口，前端再校验角色
export const login = (data) => request.post('/auth/login', data, { silent: true })

export const getProfile = () => request.get('/users/me')