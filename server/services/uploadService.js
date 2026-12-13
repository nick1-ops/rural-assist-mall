'use strict'
// 图片上传业务层：校验图片类型并使用随机文件名保存，正式环境需接入受控对象存储
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { badRequest } = require('../utils/errors')

const IMAGE_TYPES = {
  '.jpg': { mime: 'image/jpeg', signature: (buffer) => buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff },
  '.png': { mime: 'image/png', signature: (buffer) => buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  '.webp': { mime: 'image/webp', signature: (buffer) => buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP' }
}

function storeImage(file) {
  const extension = path.extname(path.basename(file.filename || '')).toLowerCase()
  const type = IMAGE_TYPES[extension]
  if (!type || file.contentType !== type.mime || !type.signature(file.buffer)) {
    throw badRequest('仅支持有效的 JPG、PNG 或 WebP 图片')
  }
  const directory = path.join(__dirname, '..', 'public', 'uploads')
  fs.mkdirSync(directory, { recursive: true })
  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`
  fs.writeFileSync(path.join(directory, filename), file.buffer, { flag: 'wx' })
  return { url: `/uploads/${filename}` }
}

module.exports = { storeImage }