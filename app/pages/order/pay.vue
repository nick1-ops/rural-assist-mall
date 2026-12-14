<template>
	<view class="page">
		<view class="card">
			<text class="label">{{ paid ? '支付成功' : '待支付金额' }}</text>
			<text class="amount">¥{{ formatYuan(amount) }}</text>
			<text class="order-no">订单号 {{ orderNo || '—' }}</text>
		</view>

		<view class="card" v-if="!paid">
			<view class="card-title">支付方式</view>
			<view class="pay-type active">
				<text>模拟支付（课程演示，不产生真实扣款）</text>
				<text class="check">✓</text>
			</view>
			<text class="tip-small">订单已生成，状态为待付款。退出本页不影响订单，可在“我的订单 → 待付款”里继续支付或取消。</text>
		</view>

		<view class="card" v-else>
			<view class="row"><text>支付流水号</text><text>{{ payNo || '—' }}</text></view>
			<view class="row"><text>支付时间</text><text>{{ paidAt || '—' }}</text></view>
		</view>

		<view class="footer">
			<template v-if="!paid">
				<text class="btn btn-plain" @click="goOrders">稍后支付</text>
				<text class="btn btn-primary" @click="pay">{{ paying ? '支付中…' : '确认支付' }}</text>
			</template>
			<template v-else>
				<text class="btn btn-plain" @click="goHome">回首页</text>
				<text class="btn btn-primary" @click="goOrders">查看订单</text>
			</template>
		</view>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, post } from '@/utils/request'

const orderId = ref(null)
const amount = ref(0)
const orderNo = ref('')
const paid = ref(false)
const paying = ref(false)
const payNo = ref('')
const paidAt = ref('')

function formatYuan(value) {
	const n = Number(value)
	return Number.isFinite(n) ? n.toFixed(2) : '0.00'
}

async function load() {
	if (!orderId.value) return
	try {
		const order = await get(`/orders/${orderId.value}`, {}, { loading: false })
		amount.value = order.pay_amount
		orderNo.value = order.order_no
		paid.value = Number(order.status) !== 0
	} catch (error) {
		uni.showToast({ title: '订单不存在或无权查看', icon: 'none' })
	}
}

async function pay() {
	if (paying.value) return
	paying.value = true
	try {
		const result = await post(`/orders/${orderId.value}/pay`, {})
		payNo.value = result?.payNo || ''
		paidAt.value = result?.paidAt || ''
		paid.value = true
		uni.showToast({ title: '支付成功', icon: 'success' })
	} catch (error) {
		// 重复支付等提示已由 request 统一处理
	} finally {
		paying.value = false
	}
}

function goOrders() {
	uni.redirectTo({ url: '/pages/order/list' })
}

function goHome() {
	uni.switchTab({ url: '/pages/index/index' })
}

onLoad((options = {}) => {
	orderId.value = options.id || null
	amount.value = Number(options.amount || 0)
	load()
})
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding: 24rpx 24rpx 180rpx;
	background: #f5f7fa;
}

.card {
	margin-bottom: 16rpx;
	padding: 32rpx 24rpx;
	text-align: center;
	background: #ffffff;
	border-radius: 16rpx;
}

.label {
	font-size: 26rpx;
	color: #86909c;
}

.amount {
	display: block;
	margin: 16rpx 0;
	font-size: 64rpx;
	font-weight: 700;
	color: #1f2329;
}

.order-no {
	font-size: 22rpx;
	color: #86909c;
}

.card-title {
	margin-bottom: 16rpx;
	text-align: left;
	font-size: 28rpx;
	font-weight: 600;
	color: #1f2329;
}

.pay-type {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx;
	font-size: 26rpx;
	color: #1f2329;
	background: #f7f8fa;
	border-radius: 12rpx;
	border: 1rpx solid #e5e6eb;
}

.pay-type.active {
	border-color: #2f8f4e;
	background: #f3faf3;
}

.check {
	color: #2f8f4e;
}

.tip-small {
	display: block;
	margin-top: 16rpx;
	font-size: 22rpx;
	line-height: 1.6;
	color: #86909c;
	text-align: left;
}

.row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 12rpx 0;
	font-size: 24rpx;
	color: #4e5969;
}

.footer {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	display: flex;
	gap: 16rpx;
	padding: 16rpx 24rpx;
	background: #ffffff;
	box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.btn {
	flex: 1;
	height: 82rpx;
	line-height: 82rpx;
	text-align: center;
	font-size: 28rpx;
	border-radius: 41rpx;
}

.btn-plain {
	color: #4e5969;
	background: #f2f3f5;
}

.btn-primary {
	color: #ffffff;
	background: #2f8f4e;
}
</style>