import { defineStore } from 'pinia'
import { login as loginApi } from '@/api/auth'
import { clearAuth, getToken, getUser, setToken, setUser } from '@/utils/auth'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: getToken(),
    user: getUser()
  }),
  getters: {
    isAdmin: (state) => state.user?.role === 'ADMIN',
    nickname: (state) => state.user?.nickname || state.user?.username || '未登录'
  },
  actions: {
    async login(payload) {
      const data = await loginApi(payload)
      // 管理端只放管理员进来，普通用户登录成功也要拦住
      if (data.user.role !== 'ADMIN') {
        clearAuth()
        const error = new Error('该账号不是管理员，无法登录管理端')
        error.code = 1005
        throw error
      }
      this.token = data.token
      this.user = data.user
      setToken(data.token)
      setUser(data.user)
      return data
    },
    logout() {
      this.token = ''
      this.user = null
      clearAuth()
    }
  }
})