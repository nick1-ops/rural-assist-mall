// 分类树拍平：下拉选项需要「父 / 子」这样的层级文案
export function flattenCategories(tree = [], level = 0, prefix = '') {
  const options = []
  for (const node of tree) {
    const label = prefix ? `${prefix} / ${node.name}` : node.name
    options.push({ value: node.id, label, level })
    if (node.children && node.children.length) {
      options.push(...flattenCategories(node.children, level + 1, label))
    }
  }
  return options
}

export function categoryName(options, id) {
  const hit = options.find((item) => item.value === Number(id))
  return hit ? hit.label.split(' / ').pop() : '-'
}

// 分类页要按层级缩进展示，拍平后带上 level 即可
export function flattenForTable(tree = [], level = 0) {
  const rows = []
  for (const node of tree) {
    rows.push({ ...node, level, children: undefined })
    if (node.children && node.children.length) {
      rows.push(...flattenForTable(node.children, level + 1))
    }
  }
  return rows
}