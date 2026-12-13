import { describe, expect, it } from 'vitest'
import { auditTagType, auditText, formatDateTime, formatYuan, resolveImage, statusTagType, statusText } from './format'

describe('formatYuan', () => {
  it('数字按两位小数展示', () => {
    expect(formatYuan(59.9)).toBe('¥59.90')
    expect(formatYuan(0)).toBe('¥0.00')
  })

  it('字符串金额也能格式化（后端 DECIMAL 经 JSON 可能变字符串）', () => {
    expect(formatYuan('119.8')).toBe('¥119.80')
  })

  it('非法值兜底为 ¥0.00，不抛错', () => {
    expect(formatYuan(undefined)).toBe('¥0.00')
    expect(formatYuan('abc')).toBe('¥0.00')
    expect(formatYuan(null)).toBe('¥0.00')
  })
})

describe('formatDateTime', () => {
  it('截到分钟', () => {
    expect(formatDateTime('2026-12-14 04:18:15')).toBe('2026-12-14 04:18')
  })

  it('空值显示占位符', () => {
    expect(formatDateTime('')).toBe('-')
    expect(formatDateTime(undefined)).toBe('-')
  })
})

describe('订单状态映射', () => {
  it('六个状态都有中文文案', () => {
    expect([0, 1, 2, 3, 4, 5].map(statusText)).toEqual(['待付款', '已付款', '已发货', '已完成', '已取消', '预留'])
  })

  it('未知状态不返回 undefined', () => {
    expect(statusText(99)).toBe('未知')
    expect(statusTagType(99)).toBe('info')
  })
})

describe('商品审核状态映射', () => {
  it('0 待审 / 1 通过 / 2 驳回', () => {
    expect([0, 1, 2].map(auditText)).toEqual(['待审核', '审核通过', '审核驳回'])
    expect(auditTagType(2)).toBe('danger')
  })
})

describe('resolveImage', () => {
  it('外链原样返回', () => {
    expect(resolveImage('https://picsum.photos/seed/rice/600/600')).toBe('https://picsum.photos/seed/rice/600/600')
  })

  it('相对路径补前导斜杠，交给 Vite 代理转发到后端', () => {
    expect(resolveImage('/uploads/a.png')).toBe('/uploads/a.png')
    expect(resolveImage('uploads/a.png')).toBe('/uploads/a.png')
  })

  it('空值返回空串，模板里走占位图', () => {
    expect(resolveImage('')).toBe('')
  })
})