'use strict'
// 异步控制器包装：避免每个 controller 都写 try/catch，异常统一交给 errorHandler
module.exports = function asyncWrap(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}