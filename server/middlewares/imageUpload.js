'use strict'
// 图片上传请求解析：仅缓冲限制大小的 multipart 数据，不保存用户原始文件名
const { ApiError } = require('../utils/errors')

const MAX_FILE_SIZE = 2 * 1024 * 1024
const MAX_BODY_SIZE = MAX_FILE_SIZE + 64 * 1024

function parsePart(part) {
  let content = part
  if (content.subarray(0, 2).toString() === '\r\n') content = content.subarray(2)
  if (content.subarray(-2).toString() === '\r\n') content = content.subarray(0, -2)
  const separator = content.indexOf(Buffer.from('\r\n\r\n'))
  if (separator < 0) return null
  const headers = content.subarray(0, separator).toString('latin1')
  const disposition = headers.match(/content-disposition:\s*form-data;[^\r\n]*/i)?.[0] || ''
  const fieldName = disposition.match(/(?:^|;)\s*name="([^"]*)"/i)?.[1]
  const filename = disposition.match(/(?:^|;)\s*filename="([^"]*)"/i)?.[1]
  if (fieldName !== 'file' || filename === undefined) return null
  const contentType = headers.match(/content-type:\s*([^\r\n]+)/i)?.[1]?.trim().toLowerCase() || ''
  return { filename, contentType, buffer: content.subarray(separator + 4) }
}

function extractFile(body, boundary) {
  const delimiter = Buffer.from(`--${boundary}`)
  let cursor = body.indexOf(delimiter)
  let file = null
  while (cursor >= 0) {
    const start = cursor + delimiter.length
    if (body.subarray(start, start + 2).toString() === '--') break
    const next = body.indexOf(delimiter, start)
    if (next < 0) break
    const part = parsePart(body.subarray(start, next))
    if (part) {
      if (file) throw new ApiError(400, '只允许上传一个图片文件')
      file = part
    }
    cursor = next
  }
  if (!file) throw new ApiError(400, '请使用 file 字段上传图片')
  if (file.buffer.length > MAX_FILE_SIZE) throw new ApiError(400, '图片不能超过 2MB')
  return file
}

function parseImageUpload(req, res, next) {
  const contentType = req.headers['content-type'] || ''
  const boundary = contentType.match(/multipart\/form-data\s*;\s*boundary=(?:"([^"]+)"|([^;\s]+))/i)
  if (!boundary) return next(new ApiError(400, '请求必须为 multipart/form-data'))
  const boundaryValue = boundary[1] || boundary[2]
  const contentLength = Number(req.headers['content-length'] || 0)
  if (contentLength > MAX_BODY_SIZE) {
    req.resume()
    return next(new ApiError(400, '上传请求超出大小限制'))
  }

  const chunks = []
  let received = 0
  let oversized = false
  req.on('data', (chunk) => {
    received += chunk.length
    if (received > MAX_BODY_SIZE) oversized = true
    else chunks.push(chunk)
  })
  req.on('end', () => {
    if (oversized) return next(new ApiError(400, '上传请求超出大小限制'))
    try {
      req.uploadFile = extractFile(Buffer.concat(chunks), boundaryValue)
      return next()
    } catch (error) {
      return next(error)
    }
  })
  req.on('error', () => next(new ApiError(400, '上传数据读取失败')))
}

module.exports = { parseImageUpload, MAX_FILE_SIZE }