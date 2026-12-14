<template>
	<view class="page">
		<view class="intro">
			<text class="intro-title">农户工作台</text>
			<text class="intro-text">这里只显示包含你本人商品的订单，发货后买家可在“我的订单”看到物流信息。</text>
		</view>

		<view class="tabs">
			<text
				v-for="tab in tabs"
				:key="tab.value"
				class="tab"
				:class="{ active: String(status) === String(tab.value) }"
				@click="switchTab(tab.value)"
			>{{ tab.label }}</text>
		</view>

		<view v-if="denied" class="tip">{{ denied }}</view>

		<view v-for="item in list" :key="item.id" class="order">
			<view class="order-head">
				<text class="order-no">{{ item.order_no }}</text>
				<text class="order-status" :class="'status-' + item.status">{{ statusText(item.status) }}</text>
			</view>
			<view class="order-body">
				<text class="order-amount">¥{{ formatYuan(item.pay_amount) }}</text>
				<text class="order-time">{{ formatTime(item.create_time) }}</text>
			</view>
			<view class="order-foot">
				<text class="order-hint">收货人 {{ item.receiver }}</text>
				<text v-if="item.status === 1" class="btn btn-primary" @click="openShip(item)">发货</text>
				<text v-else class="btn btn-plain">已处理</text>
			</view>
		</view>

		<view v-if="!denied && loading" class="tip">加载中…</view>
		<view v-else-if="!denied && !list.length" class="tip">当前没有这类订单</view>

		<view v-if="shipVisible" class="mask" @click="closeShip">
			<view class="sheet" @click.stop>
				<text class="sheet-title">给订单 {{ shipOrder.order_no }} 发货</text>
				<picker mode="selector" :range="companyNames" :value="companyIndex" @change="onCompanyChange">
					<view class="field">
						<text class="field-label">物流公司</text>
						<text class="field-value">{{ companyNames[companyIndex] || '请选择' }}</text>
					</view>
				</picker>
				<input v-model="trackingNo" class="input" placeholder="请输入运单号" maxlength="100" />
				<view class="sheet-actions">
					<text class="btn btn-plain" @click="closeShip">取消</text>
					<text class="btn btn-primary" @click="submitShip">{{ submitting ? '提交中…' : '确认发货' }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app'
import { get, post } from '@/utils/request'

const tabs = [
	{ label: '待发货', value: 1 },
	{ label: '已发货', value: 2 },
	{ label: '已完成', value: 3 },
	{ label: '全部', value: '' }
]

// 与管理端发货弹窗保持同一套编码，避免两边物流记录不一致
const companies = [
	{ code: 'SF', name: '顺丰速运' },
	{ code: 'ZTO', name: '中通快递' },
	{ code: 'YTO', name: '圆通速递' },
	{ code: 'JD', name: '京东物流' },
	{ code: 'EMS', name: '中国邮政' },
	{ code: 'OTHER', name: '其他' }
]
const companyNames = companies.map((item) => item.name)

const status = ref(1)
const list = ref([])
const loading = ref(false)
const denied = ref('')
const shipVisible = ref(false)
const shipOrder = ref({})
const companyIndex = ref(0)
const trackingNo = ref('')
const submitting = ref(false)

function formatYuan(value) {
	const amount = Number(value)
	return Number.isFinite(amount) ? amount.toFixed(2) : '0.00'
}

function formatTime(value) {
	return value ? String(value).slice(0, 16) : ''
}

function statusText(value) {
	return { 0: '待付款', 1: '待发货', 2: '已发货', 3: '已完成', 4: '已取消' }[Number(value)] || '未知'
}

async function load() {
	loading.value = true
	denied.value = ''
	try {
		const params = { page: 1, size: 50 }
		if (status.value !== '') params.status = status.value
		const data = await get('/supplier/orders', params, { loading: false })
		list.value = data.list || []
	} catch (error) {
		list.value = []
		// 1005：账号名下没有可履约的农户主体，用文案说清楚而不是弹一个“无权限”
		if (Number(error.code) === 1005) denied.value = error.message || '当前账号还没有农户资质'
	} finally {
		loading.value = false
	}
}

function switchTab(value) {
	if (String(status.value) === String(value)) return
	status.value = value
	load()
}

function openShip(item) {
	shipOrder.value = item
	companyIndex.value = 0
	trackingNo.value = ''
	shipVisible.value = true
}

function closeShip() {
	shipVisible.value = false
}

function onCompanyChange(event) {
	companyIndex.value = Number(event.detail.value)
}

async function submitShip() {
	const tracking = trackingNo.value.trim()
	if (!tracking) {
		uni.showToast({ title: '请填写运单号', icon: 'none' })
		return
	}
	const company = companies[companyIndex.value]
	submitting.value = true
	try {
		await post(`/supplier/orders/${shipOrder.value.id}/ship`, {
			companyCode: company.code,
			companyName: company.name,
			trackingNo: tracking
		})
		shipVisible.value = false
		uni.showToast({ title: '发货成功', icon: 'success' })
		await load()
	} catch (error) {
		// 提示已统一处理（订单状态变化、混单等会在 message 里说明）
	} finally {
		submitting.value = false
	}
}

onLoad(() => load())

onPullDownRefresh(async () => {
	await load()
	uni.stopPullDownRefresh()
})
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding-bottom: 24rpx;
	background: #f5f7fa;
}

.intro {
	padding: 24rpx;
	background: #ffffff;
}

.intro-title {
	font-size: 30rpx;
	font-weight: 600;
	color: #1f2329;
}

.intro-text {
	display: block;
	margin-top: 8rpx;
	font-size: 23rpx;
	line-height: 36rpx;
	color: #86909c;
}

.tabs {
	display: flex;
	gap: 16rpx;
	padding: 16rpx 24rpx;
	background: #ffffff;
	border-top: 1rpx solid #f0f1f3;
}

.tab {
	padding: 8rpx 20rpx;
	font-size: 26rpx;
	color: #4e5969;
	border-radius: 24rpx;
}

.tab.active {
	color: #ffffff;
	background: #2f8f4e;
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
	color: #86909c;
}

.order-status {
	font-size: 24rpx;
	color: #2f8f4e;
}

.status-0 {
	color: #e6a23c;
}

.status-4 {
	color: #86909c;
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
	color: #86909c;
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
	color: #86909c;
}

.btn {
	padding: 10rpx 28rpx;
	font-size: 24rpx;
	border-radius: 28rpx;
}

.btn-plain {
	color: #4e5969;
	background: #f2f3f5;
}

.btn-primary {
	color: #ffffff;
	background: #2f8f4e;
}

.tip {
	padding: 40rpx 24rpx;
	text-align: center;
	font-size: 24rpx;
	color: #86909c;
}

.mask {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	display: flex;
	align-items: flex-end;
	background: rgba(0, 0, 0, 0.45);
}

.sheet {
	width: 100%;
	padding: 32rpx 24rpx 48rpx;
	background: #ffffff;
	border-radius: 24rpx 24rpx 0 0;
}

.sheet-title {
	display: block;
	margin-bottom: 24rpx;
	font-size: 30rpx;
	font-weight: 600;
	color: #1f2329;
}

.field {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 84rpx;
	padding: 0 20rpx;
	margin-bottom: 16rpx;
	font-size: 26rpx;
	background: #f7f8fa;
	border-radius: 12rpx;
}

.field-label {
	color: #4e5969;
}

.field-value {
	color: #1f2329;
}

.input {
	height: 84rpx;
	padding: 0 20rpx;
	margin-bottom: 24rpx;
	font-size: 26rpx;
	background: #f7f8fa;
	border-radius: 12rpx;
}

.sheet-actions {
	display: flex;
	justify-content: flex-end;
	gap: 20rpx;
}
</style>