import { createRouter, createWebHistory } from 'vue-router'
import { getToken, getUser } from '@/utils/auth'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/Login.vue'),
    meta: { title: '登录', public: true }
  },
  {
    path: '/',
    component: () => import('@/components/layout/Layout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/dashboard/Dashboard.vue'),
        meta: { title: '概览', icon: 'DataLine' }
      },
      {
        path: 'product',
        name: 'product',
        component: () => import('@/views/product/ProductList.vue'),
        meta: { title: '商品管理', icon: 'Goods' }
      },
      {
        path: 'order',
        name: 'order',
        component: () => import('@/views/order/OrderList.vue'),
        meta: { title: '订单管理', icon: 'Tickets' }
      },
      {
        path: 'supplier',
        name: 'supplier',
        component: () => import('@/views/supplier/SupplierList.vue'),
        meta: { title: '农户审核', icon: 'User' }
      },
      {
        path: 'category',
        name: 'category',
        component: () => import('@/views/category/CategoryList.vue'),
        meta: { title: '分类查看', icon: 'Menu' }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard'
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

// 路由守卫只是体验层：真正的权限边界在后端 401/403
router.beforeEach((to) => {
  const token = getToken()
  if (to.meta.public) {
    return token && to.path === '/login' ? '/dashboard' : true
  }
  if (!token) return { path: '/login', query: { redirect: to.fullPath } }
  const user = getUser()
  if (user && user.role !== 'ADMIN') return '/login'
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · 助农商城管理端` : '助农商城管理端'
})

export default router