<template>
	<view class="page" v-if="order.id">
		<view class="card status-card">
			<text class="status-title">{{ statusText(order.status) }}</text>
			<text class="status-desc">{{ statusDesc(order.status) }}</text>
		</view>

		<view class="card">
			<view class="card-title">收货信息</view>
			<view class="addr">
				<text class="addr-line">{{ snapshot.receiver }} {{ snapshot.phone }}</text>
				<text class="addr-line">{{ fullAddress }}</text>
			</view>
		</view>

		<view class="card">
			<view class="card-title">商品清单</view>
			<view v-for="item in order.items || []" :key="item.id" class="goods">
				<image class="goods-img" :src="assetUrl(item.product_image)" mode="aspectFill" />
				<view class="goods-body">
					<text class="goods-name">{{ item.product_name }}</text>
					<text class="goods-price">¥{{ formatYuan(item.unit_price) }} × {{ item.quantity }}</text>
				</view>
				<text class="goods-total">¥{{ formatYuan(item.total_amount) }}</text>
			</view>
			<view class="row"><text>商品金额</text><text>¥{{ formatYuan(order.total_amount) }}</text></view>
			<view class="row"><text>运费</text><text>¥{{ formatYuan(order.freight) }}</text></view>
			<view class="row strong"><text>实付金额</text><text class="amount">¥{{ formatYuan(order.pay_amount) }}</text></view>
		</view>

		<view class="card">
			<view class="card-title">订单信息</view>
			<view class="row"><text>订单号</text><text class="copy" @click="copy(order.order_no)">{{ order.order_no }}</text></view>
			<view class="row"><text>下单时间</text><text>{{ order.create_time }}</text></view>
			<view class="row" v-if="order.pay_time"><text>支付时间</text><text>{{ order.pay_time }}</text></view>
			<view class="row" v-if="order.ship_time"><text>发货时间</text><text>{{ order.ship_time }}</text></view>
			<view class="row" v-if="order.receive_time"><text>收货时间</text><text>{{ order.receive_time }}</text></view>
			<view class="row" v-if="order.remark"><text>备注</text><text>{{ order.remark }}</text></view>
		</view>

		<view class="card" v-if="order.shipment">
			<view class="card-title">物流信息</view>
			<view class="row"><text>物流公司</text><text>{{ order.shipment.company_name || '—' }}</text></view>
			<view class="row"><text>运单号</text><text class="copy" @click="copy(order.shipment.tracking_no)">{{ order.shipment.tracking_no || '—' }}</text></view>
			<view class="row"><text>物流状态</text><text>{{ Number(order.shipment.status) === 2 ? '已签收' : '运输中' }}</text></view>
		</view>

		<view class="footer" v-if="order.status === 0 || order.status === 2">
			<text v-if="order.status === 0" class="btn btn-plain" @click="cancel">取消订单</text>
			<text v-if="order.status === 0" class="btn btn-primary" @click="pay">去支付</text>
			<text v-if="order.status === 2" class="btn btn-primary" @click="receive">确认收货</text>
		</view>
	</view>
	<view v-else class="tip">加载中…</view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, post, assetUrl } from '@/utils/request'

const order = ref({})
const orderId = ref(null)

const snapshot = computed(() => order.value.address_snapshot || {})
const fullAddress = computed(() =>
	[snapshot.value.province, snapshot.value.city, snapshot.value.district, snapshot.value.detail].filter(Boolean).join('')
)

function formatYuan(value) {
	const amount = Number(value)
	return Number.isFinite(amount) ? amount.toFixed(2) : '0.00'
}

function statusText(value) {
	return { 0: '待付款', 1: '待发货', 2: '已发货', 3: '已完成', 4: '已取消', 5: '预留' }[Number(value)] || '未知状态'
}

function statusDesc(value) {
	return {
		0: '请尽快完成支付，超时可取消订单',
		1: '商家正在备货，发货后可查看物流',
		2: '商品已发出，收到后请确认收货',
		3: '订单已完成，感谢支持农户',
		4: '订单已取消，库存已回补'
	}[Number(value)] || ''
}

async function load() {
	if (!orderId.value) return
	try {
		order.value = await get(`/orders/${orderId.value}`, {}, { loading: false })
	} catch (error) {
		uni.showToast({ title: '订单不存在或无权查看', icon: 'none' })
	}
}

function copy(text) {
	if (!text) return
	uni.setClipboardData({ data: String(text) })
}

async function pay() {
	try {
		await post(`/orders/${orderId.value}/pay`, {})
		uni.showToast({ title: '支付成功', icon: 'success' })
		await load()
	} catch (error) {
		// 提示已统一处理
	}
}

function cancel() {
	uni.showModal({
		title: '取消订单',
		content: '取消后库存会回补，确定取消吗？',
		success: async (res) => {
			if (!res.confirm) return
			await post(`/orders/${orderId.value}/cancel`, {})
			uni.showToast({ title: '订单已取消', icon: 'none' })
			await load()
		}
	})
}

function receive() {
	uni.showModal({
		title: '确认收货',
		content: '确认已收到商品吗？',
		success: async (res) => {
			if (!res.confirm) return
			await post(`/orders/${orderId.value}/receive`, {})
			uni.showToast({ title: '已确认收货', icon: 'success' })
			await load()
		}
	})
}

onLoad((options = {}) => {
	orderId.value = options.id || null
	if (!orderId.value) {
		uni.showToast({ title: '缺少订单参数', icon: 'none' })
		return
	}
	load()
})
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding: 16rpx 24rpx 160rpx;
	background: #f6f7f9;
}

.card {
	margin-bottom: 16rpx;
	padding: 24rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.status-card {
	background: #2e7d32;
}

.status-title {
	font-size: 36rpx;
	font-weight: 600;
	color: #ffffff;
}

.status-desc {
	display: block;
	margin-top: 8rpx;
	font-size: 24rpx;
	color: rgba(255, 255, 255, 0.85);
}

.card-title {
	margin-bottom: 16rpx;
	font-size: 28rpx;
	font-weight: 600;
	color: #1f2329;
}

.addr-line {
	display: block;
	font-size: 26rpx;
	color: #4e5969;
	line-height: 1.6;
}

.goods {
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 16rpx 0;
	border-bottom: 1rpx solid #f0f1f3;
}

.goods-img {
	width: 120rpx;
	height: 120rpx;
	border-radius: 10rpx;
	background: #f2f3f5;
}

.goods-body {
	flex: 1;
}

.goods-name {
	font-size: 26rpx;
	color: #1f2329;
}

.goods-price {
	display: block;
	margin-top: 8rpx;
	font-size: 22rpx;
	color: #8a8f99;
}

.goods-total {
	font-size: 26rpx;
	color: #e54d42;
}

.row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 10rpx 0;
	font-size: 24rpx;
	color: #4e5969;
}

.row.strong {
	padding-top: 16rpx;
	border-top: 1rpx solid #f0f1f3;
	margin-top: 8rpx;
	font-weight: 600;
}

.amount {
	font-size: 30rpx;
	color: #e54d42;
}

.copy {
	color: #2e7d32;
}

.footer {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	display: flex;
	justify-content: flex-end;
	gap: 16rpx;
	padding: 16rpx 24rpx;
	background: #ffffff;
	box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.btn {
	padding: 14rpx 40rpx;
	font-size: 26rpx;
	border-radius: 34rpx;
}

.btn-plain {
	color: #4e5969;
	background: #f2f3f5;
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
}
</style>