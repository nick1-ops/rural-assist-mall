'use strict'
// 启动入口：负责监听端口，捕获启动期异常
const app = require('./app')
const config = require('./config')

const server = app.listen(config.port, () => {
  console.log(`final-server 已启动: http://localhost:${config.port}`)
  console.log(`  环境: ${config.env}`)
  console.log(`  健康检查: GET /api/health`)
  console.log(`  登录: POST /api/auth/login`)
})

// 端口被占用等启动期错误，直接退出并给出可读提示
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`端口 ${config.port} 已被占用，请修改 .env 中的 PORT 或结束占用进程`)
    process.exit(1)
  }
  console.error('[server] 启动失败:', err)
  process.exit(1)
})

// 优雅退出，避免 nodemon / pm2 重启时端口未释放
function shutdown(signal) {
  console.log(`收到 ${signal}，正在关闭服务`)
  server.close(() => process.exit(0))
}
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))