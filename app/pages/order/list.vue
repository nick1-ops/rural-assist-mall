<template>
	<view class="page">
		<scroll-view class="tabs" scroll-x>
			<text
				v-for="tab in tabs"
				:key="tab.value"
				class="tab"
				:class="{ active: String(status) === String(tab.value) }"
				@click="switchTab(tab.value)"
			>{{ tab.label }}</text>
		</scroll-view>

		<view v-for="item in list" :key="item.id" class="order" @click="goDetail(item.id)">
			<view class="order-head">
				<text class="order-no">{{ item.order_no }}</text>
				<text class="order-status" :class="'status-' + item.status">{{ statusText(item.status) }}</text>
			</view>
			<view class="order-body">
				<text class="order-amount">¥{{ formatYuan(item.pay_amount) }}</text>
				<text class="order-time">{{ formatTime(item.create_time) }}</text>
			</view>
			<view class="order-foot">
				<text class="order-hint">{{ hintText(item.status) }}</text>
				<view class="actions" @click.stop>
					<text v-if="item.status === 0" class="btn btn-plain" @click.stop="cancel(item)">取消订单</text>
					<text v-if="item.status === 0" class="btn btn-primary" @click.stop="pay(item)">去支付</text>
					<text v-if="item.status === 2" class="btn btn-primary" @click.stop="receive(item)">确认收货</text>
					<text class="btn btn-link" @click.stop="goDetail(item.id)">查看详情</text>
				</view>
			</view>
		</view>

		<view v-if="loading" class="tip">加载中…</view>
		<view v-else-if="!list.length" class="tip">还没有这类订单</view>
		<view v-else-if="noMore" class="tip">没有更多了</view>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onShow, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { get, post } from '@/utils/request'

const tabs = [
	{ label: '全部', value: '' },
	{ label: '待付款', value: 0 },
	{ label: '待发货', value: 1 },
	{ label: '已发货', value: 2 },
	{ label: '已完成', value: 3 },
	{ label: '已取消', value: 4 }
]

const status = ref('')
const list = ref([])
const page = ref(1)
const size = 10
const loading = ref(false)
const noMore = ref(false)
const loaded = ref(false)

function formatYuan(value) {
	const amount = Number(value)
	return Number.isFinite(amount) ? amount.toFixed(2) : '0.00'
}

function formatTime(value) {
	return value ? String(value).slice(0, 16) : ''
}

function statusText(value) {
	return { 0: '待付款', 1: '待发货', 2: '已发货', 3: '已完成', 4: '已取消', 5: '预留' }[Number(value)] || '未知'
}

function hintText(value) {
	return {
		0: '下单后未支付，可取消',
		1: '已支付，等待商家发货',
		2: '已发货，收到货后确认',
		3: '订单已完成',
		4: '订单已取消'
	}[Number(value)] || ''
}

async function load(reset = false) {
	if (loading.value) return
	if (reset) {
		page.value = 1
		noMore.value = false
	}
	loading.value = true
	try {
		const params = { page: page.value, size }
		if (status.value !== '') params.status = status.value
		const data = await get('/orders', params, { loading: false })
		const rows = data.list || []
		list.value = reset ? rows : list.value.concat(rows)
		noMore.value = list.value.length >= (data.total || 0)
		if (rows.length) page.value += 1
	} catch (error) {
		// 提示已统一处理
	} finally {
		loading.value = false
		loaded.value = true
	}
}

function switchTab(value) {
	if (String(status.value) === String(value)) return
	status.value = value
	load(true)
}

function goDetail(id) {
	uni.navigateTo({ url: `/pages/order/detail?id=${id}` })
}

async function pay(item) {
	try {
		await post(`/orders/${item.id}/pay`, {})
		uni.showToast({ title: '支付成功', icon: 'success' })
		load(true)
	} catch (error) {
		// 重复支付等提示已统一处理
	}
}

function cancel(item) {
	uni.showModal({
		title: '取消订单',
		content: '取消后库存会回补，确定取消吗？',
		success: async (res) => {
			if (!res.confirm) return
			await post(`/orders/${item.id}/cancel`, {})
			uni.showToast({ title: '订单已取消', icon: 'none' })
			load(true)
		}
	})
}

function receive(item) {
	uni.showModal({
		title: '确认收货',
		content: '确认已收到商品吗？',
		success: async (res) => {
			if (!res.confirm) return
			await post(`/orders/${item.id}/receive`, {})
			uni.showToast({ title: '已确认收货', icon: 'success' })
			load(true)
		}
	})
}

onLoad((options = {}) => {
	if (options.status !== undefined && options.status !== '') status.value = Number(options.status)
	load(true)
})

onShow(() => {
	if (loaded.value) load(true)
})

onPullDownRefresh(async () => {
	await load(true)
	uni.stopPullDownRefresh()
})

onReachBottom(() => {
	if (!noMore.value) load()
})
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding-bottom: 24rpx;
	background: #f6f7f9;
}

.tabs {
	white-space: nowrap;
	background: #ffffff;
	padding: 16rpx 8rpx;
}

.tab {
	display: inline-block;
	padding: 10rpx 24rpx;
	font-size: 26rpx;
	color: #4e5969;
}

.tab.active {
	color: #2e7d32;
	font-weight: 600;
}

.order {
	margin: 16rpx 24rpx;
	padding: 20rpx 24rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.order-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.order-no {
	font-size: 24rpx;
	color: #8a8f99;
}

.order-status {
	font-size: 24rpx;
	color: #2e7d32;
}

.status-0 {
	color: #e6a23c;
}

.status-4 {
	color: #8a8f99;
}

.order-body {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	margin: 16rpx 0;
}

.order-amount {
	font-size: 34rpx;
	font-weight: 600;
	color: #1f2329;
}

.order-time {
	font-size: 22rpx;
	color: #8a8f99;
}

.order-foot {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding-top: 16rpx;
	border-top: 1rpx solid #f0f1f3;
}

.order-hint {
	flex: 1;
	font-size: 22rpx;
	color: #8a8f99;
}

.actions {
	display: flex;
	gap: 16rpx;
}

.btn {
	padding: 8rpx 24rpx;
	font-size: 24rpx;
	border-radius: 28rpx;
}

.btn-plain {
	color: #4e5969;
	background: #f2f3f5;
}

.btn-primary {
	color: #ffffff;
	background: #2e7d32;
}

.btn-link {
	color: #2e7d32;
	background: #e8f5e9;
}

.tip {
	padding: 40rpx 0;
	text-align: center;
	font-size: 24rpx;
	color: #8a8f99;
}
</style>