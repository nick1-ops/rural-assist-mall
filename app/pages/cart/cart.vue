<template>
	<view class="page">
		<view v-if="!token" class="tip">
			<text>登录后可以查看购物车</text>
			<button class="btn-small" size="mini" @click="goLogin">去登录</button>
		</view>

		<template v-else>
			<view v-for="item in list" :key="item.id" class="item" :class="{ invalid: item.invalid }">
				<view class="check" @click="toggleSelected(item)">
					<text class="check-box" :class="{ checked: item.selected === 1 }">{{ item.selected === 1 ? '✓' : '' }}</text>
				</view>
				<image class="item-img" :src="assetUrl(item.mainImage)" mode="aspectFill" />
				<view class="item-body">
					<text class="item-name">{{ item.productName || '商品已下架' }}</text>
					<text class="item-tag" v-if="item.invalid">失效商品，不参与结算</text>
					<view class="item-foot">
						<text class="item-price">¥{{ formatYuan(item.price) }}</text>
						<view class="stepper" v-if="!item.invalid">
							<text class="step" @click="changeQuantity(item, -1)">−</text>
							<text class="qty">{{ item.quantity }}</text>
							<text class="step" @click="changeQuantity(item, 1)">＋</text>
						</view>
					</view>
				</view>
				<text class="remove" @click="remove(item)">删除</text>
			</view>

			<view v-if="!list.length" class="tip">购物车还是空的，去首页逛逛</view>

			<view class="settle" v-if="list.length">
				<view class="settle-info">
					<text class="settle-label">已选 {{ selectedCount }} 件</text>
					<text class="settle-amount">合计 ¥{{ formatYuan(totalAmount) }}</text>
				</view>
				<button class="settle-btn" :disabled="!selectedCount" @click="goConfirm">去结算</button>
			</view>
		</template>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get, del, patchCompat, assetUrl } from '@/utils/request'

const list = ref([])
const totalAmount = ref(0)
const selectedCount = ref(0)
const token = ref('')

function formatYuan(value) {
	const amount = Number(value)
	return Number.isFinite(amount) ? amount.toFixed(2) : '0.00'
}

async function load() {
	token.value = uni.getStorageSync('token')
	if (!token.value) return
	try {
		const data = await get('/cart', {}, { loading: false })
		list.value = data.list || []
		totalAmount.value = data.totalAmount || 0
		selectedCount.value = data.selectedCount || 0
	} catch (error) {
		// 提示已统一处理
	}
}

async function toggleSelected(item) {
	if (item.invalid) return
	await patchCompat(`/cart/items/${item.id}`, { selected: item.selected === 1 ? 0 : 1 })
	await load()
}

async function changeQuantity(item, delta) {
	const next = item.quantity + delta
	if (next < 1) {
		uni.showToast({ title: '数量不能再少了', icon: 'none' })
		return
	}
	await patchCompat(`/cart/items/${item.id}`, { quantity: next })
	await load()
}

function remove(item) {
	uni.showModal({
		title: '删除确认',
		content: `确定从购物车删除「${item.productName || '该商品'}」吗？`,
		success: async (res) => {
			if (!res.confirm) return
			await del(`/cart/items/${item.id}`)
			await load()
		}
	})
}

function goConfirm() {
	const ids = list.value.filter((item) => item.selected === 1 && !item.invalid).map((item) => item.id)
	if (!ids.length) {
		uni.showToast({ title: '请先勾选商品', icon: 'none' })
		return
	}
	uni.navigateTo({ url: `/pages/order/confirm?cartItemIds=${ids.join(',')}` })
}

function goLogin() {
	uni.navigateTo({ url: '/pages/login/login' })
}

onShow(load)
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding: 24rpx 24rpx 160rpx;
	background: #f5f7fa;
}

.item {
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 20rpx;
	margin-bottom: 16rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.item.invalid {
	opacity: 0.6;
}

.check {
	padding: 8rpx;
}

.check-box {
	display: inline-block;
	width: 36rpx;
	height: 36rpx;
	line-height: 36rpx;
	text-align: center;
	font-size: 22rpx;
	color: #ffffff;
	border: 1rpx solid #c9cdd4;
	border-radius: 50%;
}

.check-box.checked {
	background: #2f8f4e;
	border-color: #2f8f4e;
}

.item-img {
	width: 140rpx;
	height: 140rpx;
	border-radius: 12rpx;
	background: #f2f3f5;
}

.item-body {
	flex: 1;
}

.item-name {
	font-size: 26rpx;
	color: #1f2329;
}

.item-tag {
	display: block;
	margin-top: 6rpx;
	font-size: 20rpx;
	color: #d64545;
}

.item-foot {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-top: 12rpx;
}

.item-price {
	font-size: 28rpx;
	font-weight: 600;
	color: #d64545;
}

.stepper {
	display: flex;
	align-items: center;
	border: 1rpx solid #e5e6eb;
	border-radius: 8rpx;
}

.step {
	width: 48rpx;
	text-align: center;
	font-size: 28rpx;
	color: #4e5969;
}

.qty {
	min-width: 56rpx;
	text-align: center;
	font-size: 26rpx;
}

.remove {
	font-size: 22rpx;
	color: #86909c;
}

.settle {
	position: fixed;
	left: 0;
	right: 0;
	/* tab 页有原生 tabBar，固定栏必须抬到 tabBar 之上，否则会被盖住 */
	bottom: var(--window-bottom, 0);
	z-index: 9;
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16rpx 24rpx;
	background: #ffffff;
	box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.settle-label {
	font-size: 24rpx;
	color: #4e5969;
}

.settle-amount {
	margin-left: 16rpx;
	font-size: 30rpx;
	font-weight: 600;
	color: #d64545;
}

.settle-btn {
	margin: 0;
	padding: 0 48rpx;
	height: 76rpx;
	line-height: 76rpx;
	font-size: 28rpx;
	color: #ffffff;
	background: #2f8f4e;
	border-radius: 38rpx;
}

.tip {
	padding: 120rpx 0;
	text-align: center;
	font-size: 26rpx;
	color: #86909c;
}

.btn-small {
	margin-top: 24rpx;
	color: #2f8f4e;
	background: #e8f5e9;
}
</style>