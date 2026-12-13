<template>
	<view class="page">
		<view class="card">
			<view class="card-title">收货地址</view>
			<view v-for="item in addresses" :key="item.id" class="address" :class="{ active: item.id === addressId }" @click="addressId = item.id">
				<view class="address-main">
					<text class="receiver">{{ item.receiver }} {{ item.phone }}</text>
					<text class="address-text">{{ fullAddress(item) }}</text>
				</view>
				<text class="check">{{ item.id === addressId ? '✓' : '' }}</text>
			</view>
			<view v-if="!addresses.length" class="tip">
				<text>还没有收货地址</text>
				<button size="mini" class="btn-small" @click="goUser">去添加</button>
			</view>
		</view>

		<view class="card">
			<view class="card-title">商品清单</view>
			<view v-for="item in items" :key="item.id" class="row">
				<text class="row-name">{{ item.productName }}</text>
				<text class="row-qty">×{{ item.quantity }}</text>
				<text class="row-price">¥{{ formatYuan((item.price || 0) * item.quantity) }}</text>
			</view>
			<view class="row total">
				<text>应付金额</text>
				<text class="row-price">¥{{ formatYuan(totalAmount) }}</text>
			</view>
			<view class="tip-small">金额以服务端计算为准，提交后按服务端结果展示</view>
		</view>

		<view class="footer">
			<button class="submit" :loading="submitting" :disabled="!addressId" @click="submit">提交订单并支付</button>
		</view>
	</view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, post } from '@/utils/request'

const cartItemIds = ref([])
const addresses = ref([])
const addressId = ref(null)
const items = ref([])
const submitting = ref(false)

const totalAmount = computed(() => items.value.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0))

function formatYuan(value) {
	const amount = Number(value)
	return Number.isFinite(amount) ? amount.toFixed(2) : '0.00'
}

function fullAddress(item) {
	return [item.province, item.city, item.district, item.detail].filter(Boolean).join('')
}

async function loadAddresses() {
	const data = await get('/users/me/addresses', {}, { loading: false }).catch(() => [])
	addresses.value = Array.isArray(data) ? data : data.list || []
	if (addresses.value.length) addressId.value = addresses.value[0].id
}

async function loadItems() {
	const data = await get('/cart', {}, { loading: false }).catch(() => ({ list: [] }))
	items.value = (data.list || []).filter((item) => cartItemIds.value.includes(item.id))
}

async function submit() {
	if (submitting.value) return
	submitting.value = true
	try {
		const order = await post('/orders', {
			addressId: addressId.value,
			cartItemIds: cartItemIds.value,
			remark: ''
		})
		// 创建订单返回的是 { orderId, orderNo, payAmount }，不是完整订单对象
		const orderId = order.orderId || order.id
		if (!orderId) throw new Error('下单返回缺少订单号')
		await post(`/orders/${orderId}/pay`, {})
		uni.showToast({ title: '支付成功', icon: 'success' })
		setTimeout(() => {
			uni.switchTab({ url: '/pages/index/index' })
		}, 800)
	} catch (error) {
		// 库存不足等提示已统一处理
	} finally {
		submitting.value = false
	}
}

function goUser() {
	uni.switchTab({ url: '/pages/user/user' })
}

onLoad((options = {}) => {
	cartItemIds.value = String(options.cartItemIds || '')
		.split(',')
		.map(Number)
		.filter(Boolean)
	loadAddresses()
	loadItems()
})
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding: 24rpx 24rpx 180rpx;
	background: #f6f7f9;
}

.card {
	margin-bottom: 16rpx;
	padding: 24rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.card-title {
	margin-bottom: 16rpx;
	font-size: 28rpx;
	font-weight: 600;
	color: #1f2329;
}

.address {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16rpx;
	margin-bottom: 12rpx;
	border: 1rpx solid #e5e6eb;
	border-radius: 12rpx;
}

.address.active {
	border-color: #2e7d32;
	background: #f3faf3;
}

.receiver {
	font-size: 26rpx;
	color: #1f2329;
}

.address-text {
	display: block;
	margin-top: 6rpx;
	font-size: 22rpx;
	color: #8a8f99;
}

.check {
	font-size: 28rpx;
	color: #2e7d32;
}

.row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 12rpx 0;
	font-size: 26rpx;
	color: #4e5969;
}

.row-name {
	flex: 1;
}

.row-qty {
	width: 80rpx;
	text-align: center;
	color: #8a8f99;
}

.row-price {
	color: #e54d42;
}

.total {
	border-top: 1rpx solid #f0f1f3;
	margin-top: 8rpx;
	padding-top: 16rpx;
	font-weight: 600;
}

.tip-small {
	margin-top: 12rpx;
	font-size: 22rpx;
	color: #8a8f99;
}

.tip {
	padding: 24rpx 0;
	text-align: center;
	font-size: 24rpx;
	color: #8a8f99;
}

.btn-small {
	margin-top: 16rpx;
	color: #2e7d32;
	background: #e8f5e9;
}

.footer {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 16rpx 24rpx;
	background: #ffffff;
	box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.submit {
	height: 82rpx;
	line-height: 82rpx;
	font-size: 30rpx;
	color: #ffffff;
	background: #2e7d32;
	border-radius: 41rpx;
}
</style>