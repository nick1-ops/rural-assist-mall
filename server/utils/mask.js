'use strict'
// 敏感字段脱敏：对空值、非字符串、长度异常都做兜底，避免接口因脏数据 500

function maskPhone(phone) {
  if (phone === null || phone === undefined) return ''
  const text = String(phone).trim()
  if (!text) return ''
  if (text.length < 7) return '*'.repeat(text.length)
  return `${text.slice(0, 3)}****${text.slice(-4)}`
}

function maskName(name) {
  if (name === null || name === undefined) return ''
  const text = String(name).trim()
  if (!text) return ''
  if (text.length === 1) return text
  if (text.length === 2) return `${text[0]}*`
  return `${text[0]}${'*'.repeat(text.length - 2)}${text.slice(-1)}`
}

function maskIdCard(id) {
  if (id === null || id === undefined) return ''
  const text = String(id).trim()
  if (!text) return ''
  if (text.length < 10) return '*'.repeat(text.length)
  return `${text.slice(0, 6)}${'*'.repeat(text.length - 10)}${text.slice(-4)}`
}

// 地址只保留到区县，门牌号打码
function maskAddress(address) {
  if (address === null || address === undefined) return ''
  const text = String(address).trim()
  if (!text) return ''
  if (text.length <= 8) return `${text.slice(0, 2)}****`
  return `${text.slice(0, 8)}${'*'.repeat(Math.min(text.length - 8, 6))}`
}

module.exports = { maskPhone, maskName, maskIdCard, maskAddress }