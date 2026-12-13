<template>
	<view class="page" v-if="goods.id">
		<swiper class="gallery" indicator-dots circular>
			<swiper-item v-for="(url, index) in gallery" :key="index">
				<image class="gallery-img" :src="assetUrl(url)" mode="aspectFill" />
			</swiper-item>
		</swiper>

		<view class="card">
			<view class="price-row">
				<text class="price">¥{{ formatYuan(goods.price) }}</text>
				<text class="sales">已售 {{ goods.sales || 0 }}</text>
			</view>
			<text class="name">{{ goods.name }}</text>
			<text class="subtitle">{{ goods.subtitle || '' }}</text>
			<view class="meta">
				<text class="meta-item">产地：{{ goods.origin || '产地直发' }}</text>
				<text class="meta-item">库存：{{ goods.stock }}</text>
			</view>
		</view>

		<view class="card" v-if="goods.supplier_name">
			<view class="card-title">供货农户</view>
			<view class="supplier-row">
				<text class="supplier-name">{{ goods.supplier_name }}</text>
				<text class="supplier-tag" :class="{ lv1: goods.supplier_status === 1, lv2: goods.supplier_status === 2 }">{{ supplierStatusText }}</text>
			</view>
			<text class="supplier-tip">商品由平台审核通过的农户直供，品质与售后由供货农户负责</text>
		</view>

		<view class="card">
			<view class="card-title">商品详情</view>
			<text class="detail">{{ goods.detail || '暂无详情' }}</text>
			<view class="ai-note">本页配图由 AI 生成或来自演示素材，仅用于课程展示</view>
		</view>

		<view class="action-bar">
			<view class="action-icon" @click="goCart">
				<text class="icon-text">购物车</text>
			</view>
			<button class="btn btn-plain" :disabled="goods.stock === 0" @click="addToCart(false)">加入购物车</button>
			<button class="btn btn-primary" :disabled="goods.stock === 0" @click="addToCart(true)">立即购买</button>
		</view>
	</view>
	<view v-else class="tip">
		<text>{{ errorMsg || '加载中…' }}</text>
		<button v-if="errorMsg" class="tip-btn" @click="reload">重新加载</button>
	</view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, post, patchCompat, assetUrl } from '@/utils/request'

const goods = ref({})
const errorMsg = ref('')
const quantity = 1
let currentId = ''

const gallery = computed(() => {
	const urls = [goods.value.main_image, ...(goods.value.images || []).map((item) => item.image_url)]
	return urls.filter(Boolean)
})

function formatYuan(value) {
	const amount = Number(value)
	return Number.isFinite(amount) ? amount.toFixed(2) : '0.00'
}

// 农户资质状态：0 待审 / 1 通过 / 2 驳回；缺失时提示信息待补充
const supplierStatusText = computed(() => {
	const map = { 0: '资质审核中', 1: '资质已认证', 2: '资质未通过' }
	return map[goods.value.supplier_status] || '资质信息待补充'
})

function ensureLogin() {
	const token = uni.getStorageSync('token')
	if (token) return true
	uni.navigateTo({ url: '/pages/login/login' })
	return false
}

async function load(id) {
	errorMsg.value = ''
	try {
		goods.value = await get(`/products/${id}`, {}, { loading: false })
	} catch (error) {
		// 404 是后端明确返回的“商品不存在”（下架/待审商品被过滤也走这条）；
		// 连不上后端、超时属于另一类，不能混成一句话
		goods.value = {}
		const code = error && error.code
		errorMsg.value = code === 404 || code === 2001 ? '商品不存在或已下架' : '加载失败，请确认后端已启动后重试'
	}
}

function reload() {
	if (currentId) load(currentId)
}

async function addToCart(buyNow) {
	if (!ensureLogin()) return
	if (!goods.value.id) {
		uni.showToast({ title: '商品还没加载完，请稍后再试', icon: 'none' })
		return
	}
	try {
		// 后端购物车接口的字段是驼峰 productId，不是 product_id
		const item = await post('/cart/items', { productId: goods.value.id, quantity })
		if (!buyNow) {
			uni.showToast({ title: '已加入购物车', icon: 'success' })
			return
		}
		// 立即购买：把这一项勾上，直接进确认订单，不经过购物车列表
		const cartItemId = item?.id || (await findCartItemId())
		if (!cartItemId) {
			uni.switchTab({ url: '/pages/cart/cart' })
			return
		}
		await patchCompat(`/cart/items/${cartItemId}`, { selected: 1 })
		uni.navigateTo({ url: `/pages/order/confirm?cartItemIds=${cartItemId}` })
	} catch (error) {
		// 库存不足等提示已统一处理
	}
}

async function findCartItemId() {
	const data = await get('/cart', {}, { loading: false }).catch(() => ({ list: [] }))
	const hit = (data.list || []).find((row) => row.product_id === goods.value.id)
	return hit ? hit.id : null
}

function goCart() {
	uni.switchTab({ url: '/pages/cart/cart' })
}

onLoad((options = {}) => {
	if (!options.id) {
		errorMsg.value = '缺少商品参数'
		return
	}
	currentId = options.id
	load(options.id)
})
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding-bottom: 140rpx;
	background: #f6f7f9;
}

.gallery {
	height: 640rpx;
	background: #ffffff;
}

.gallery-img {
	width: 100%;
	height: 640rpx;
}

.card {
	margin: 16rpx 24rpx;
	padding: 24rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.price-row {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
}

.price {
	font-size: 44rpx;
	font-weight: 600;
	color: #e54d42;
}

.sales {
	font-size: 22rpx;
	color: #8a8f99;
}

.name {
	display: block;
	margin-top: 12rpx;
	font-size: 32rpx;
	font-weight: 600;
	color: #1f2329;
}

.subtitle {
	display: block;
	margin-top: 8rpx;
	font-size: 24rpx;
	color: #8a8f99;
}

.meta {
	display: flex;
	gap: 24rpx;
	margin-top: 16rpx;
	font-size: 24rpx;
	color: #4e5969;
}

.card-title {
	font-size: 28rpx;
	font-weight: 600;
	color: #1f2329;
	margin-bottom: 12rpx;
}

.supplier-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16rpx;
}

.supplier-name {
	font-size: 28rpx;
	font-weight: 600;
	color: #1f2329;
}

.supplier-tag {
	padding: 4rpx 16rpx;
	border-radius: 999rpx;
	font-size: 22rpx;
	background: #f2f3f5;
	color: #8a8f99;
}

.supplier-tag.lv1 {
	background: #e8f6ec;
	color: #1f8b4c;
}

.supplier-tag.lv2 {
	background: #fdeceb;
	color: #d93026;
}

.supplier-tip {
	display: block;
	margin-top: 12rpx;
	font-size: 22rpx;
	color: #8a8f99;
}

.detail {
	font-size: 26rpx;
	line-height: 1.7;
	color: #4e5969;
}

.ai-note {
	margin-top: 20rpx;
	padding-top: 16rpx;
	font-size: 22rpx;
	color: #8a8f99;
	border-top: 1rpx solid #f0f1f3;
}

.action-bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 16rpx 24rpx;
	background: #ffffff;
	box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.action-icon {
	width: 96rpx;
	text-align: center;
	font-size: 22rpx;
	color: #4e5969;
}

.btn {
	flex: 1;
	height: 76rpx;
	line-height: 76rpx;
	margin: 0;
	font-size: 28rpx;
	border-radius: 38rpx;
}

.btn-plain {
	color: #2e7d32;
	background: #e8f5e9;
}

.btn-primary {
	color: #ffffff;
	background: #2e7d32;
}

.tip {
	padding: 120rpx 0;
	text-align: center;
	font-size: 24rpx;
	color: #8a8f99;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 24rpx;
}

.tip-btn {
	margin-top: 8rpx;
	font-size: 26rpx;
	color: #2f7d32;
	background: #ffffff;
	border: 1rpx solid #2f7d32;
	border-radius: 999rpx;
	padding: 0 40rpx;
	line-height: 2.4;
}
</style>