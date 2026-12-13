import { reactive, ref } from 'vue'

// 列表页公共逻辑：查询条件 → 分页 → 请求 → 列表/总数/loading，带竞态丢弃
export function useTable(fetcher, initialQuery = {}, initialSize = 10) {
  const snapshot = { ...initialQuery }
  const query = reactive({ ...initialQuery })
  const list = ref([])
  const total = ref(0)
  const loading = ref(false)
  const page = ref(1)
  const size = ref(initialSize)
  let seq = 0

  async function fetchData(resetPage = false) {
    if (resetPage) page.value = 1
    const current = ++seq
    loading.value = true
    try {
      const data = await fetcher({ ...query, page: page.value, size: size.value })
      if (current !== seq) return
      list.value = data.list || []
      total.value = data.total || 0
    } catch (error) {
      if (current === seq) {
        list.value = []
        total.value = 0
      }
    } finally {
      if (current === seq) loading.value = false
    }
  }

  function reset() {
    Object.assign(query, snapshot)
    fetchData(true)
  }

  function onPageChange(value) {
    page.value = value
    fetchData()
  }

  function onSizeChange(value) {
    size.value = value
    fetchData(true)
  }

  return { query, list, total, loading, page, size, fetchData, reset, onPageChange, onSizeChange }
}