import { describe, expect, it, vi } from 'vitest'
import { useTable } from './useTable'

// 分页契约：请求带 page/size，响应在 data 里给 { list, total }
function makeFetcher(rows = []) {
  return vi.fn(async ({ page, size }) => ({
    list: rows.slice((page - 1) * size, page * size),
    total: rows.length,
    page,
    size
  }))
}

const rows = Array.from({ length: 25 }, (_, index) => ({ id: index + 1 }))

describe('useTable', () => {
  it('首次请求带 page=1 与 size=10，total 取响应总数字段', async () => {
    const fetcher = makeFetcher(rows)
    const table = useTable(fetcher)
    await table.fetchData()
    expect(fetcher).toHaveBeenCalledWith({ page: 1, size: 10 })
    expect(table.list.value).toHaveLength(10)
    expect(table.total.value).toBe(25)
    expect(table.loading.value).toBe(false)
  })

  it('翻页只取当前页数据，不会在本地 slice 全量', async () => {
    const fetcher = makeFetcher(rows)
    const table = useTable(fetcher)
    await table.fetchData()
    await table.onPageChange(3)
    expect(fetcher).toHaveBeenLastCalledWith({ page: 3, size: 10 })
    expect(table.list.value.map((item) => item.id)).toEqual([21, 22, 23, 24, 25])
    expect(table.total.value).toBe(25)
  })

  it('改页大小回到第 1 页并带上新 size', async () => {
    const fetcher = makeFetcher(rows)
    const table = useTable(fetcher)
    await table.onPageChange(2)
    await table.onSizeChange(20)
    expect(table.page.value).toBe(1)
    expect(fetcher).toHaveBeenLastCalledWith({ page: 1, size: 20 })
    expect(table.list.value).toHaveLength(20)
  })

  it('重置会恢复初始查询条件', async () => {
    const fetcher = makeFetcher(rows)
    const table = useTable(fetcher, { keyword: '', status: '' })
    table.query.keyword = '大米'
    await table.fetchData()
    table.reset()
    expect(table.query.keyword).toBe('')
  })

  it('竞态：先发的请求晚回来会被丢弃，列表以最后一次为准', async () => {
    let resolveFirst
    const fetcher = vi
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve }))
      .mockImplementationOnce(async () => ({ list: [{ id: 2 }], total: 1 }))
    const table = useTable(fetcher)
    const first = table.fetchData()
    await table.fetchData()
    resolveFirst({ list: [{ id: 1 }], total: 1 })
    await first
    expect(table.list.value).toEqual([{ id: 2 }])
  })

  it('请求失败时清空列表并结束 loading，不抛到页面', async () => {
    const fetcher = vi.fn(async () => {
      throw new Error('boom')
    })
    const table = useTable(fetcher)
    await expect(table.fetchData()).resolves.toBeUndefined()
    expect(table.list.value).toEqual([])
    expect(table.loading.value).toBe(false)
  })
})