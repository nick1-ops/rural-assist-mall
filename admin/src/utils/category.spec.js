import { describe, expect, it } from 'vitest'
import { categoryName, flattenCategories, flattenForTable } from './category'

const tree = [
  {
    id: 1,
    name: '新鲜蔬菜',
    children: [
      { id: 7, name: '叶菜', children: [] },
      { id: 8, name: '根茎', children: [] }
    ]
  },
  { id: 2, name: '粮油米面', children: [] }
]

describe('flattenCategories', () => {
  it('父分类在前，子分类紧跟其后并带层级文案', () => {
    const options = flattenCategories(tree)
    expect(options.map((item) => item.label)).toEqual(['新鲜蔬菜', '新鲜蔬菜 / 叶菜', '新鲜蔬菜 / 根茎', '粮油米面'])
    expect(options.map((item) => item.level)).toEqual([0, 1, 1, 0])
  })

  it('空树返回空数组，不抛错', () => {
    expect(flattenCategories()).toEqual([])
  })
})

describe('categoryName', () => {
  it('优先取最末级名称', () => {
    const options = flattenCategories(tree)
    expect(categoryName(options, 7)).toBe('叶菜')
    expect(categoryName(options, 1)).toBe('新鲜蔬菜')
  })

  it('数字字符串也能命中', () => {
    const options = flattenCategories(tree)
    expect(categoryName(options, '2')).toBe('粮油米面')
  })

  it('找不到时显示占位符', () => {
    expect(categoryName(flattenCategories(tree), 999)).toBe('-')
  })
})

describe('flattenForTable', () => {
  it('拍平后保留层级且不残留 children', () => {
    const rows = flattenForTable(tree)
    expect(rows).toHaveLength(4)
    expect(rows.map((row) => row.level)).toEqual([0, 1, 1, 0])
    expect(rows.every((row) => row.children === undefined)).toBe(true)
  })
})