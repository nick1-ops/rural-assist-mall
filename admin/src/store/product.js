import { defineStore } from 'pinia'

// 商品列表的筛选条件：跨页面保留，方便从编辑页返回后接着看
export const useProductStore = defineStore('productQuery', {
  state: () => ({
    query: {
      keyword: '',
      categoryId: '',
      status: '',
      auditStatus: ''
    },
    page: 1,
    size: 10
  }),
  actions: {
    resetQuery() {
      this.query = { keyword: '', categoryId: '', status: '', auditStatus: '' }
      this.page = 1
    }
  },
  persist: {
    key: 'admin-product-query'
  }
})