<template>
	<view class="page">
		<view class="profile">
			<view class="avatar">{{ (user.nickname || '游').slice(0, 1) }}</view>
			<view class="profile-body">
				<text class="nickname">{{ user.nickname || '未登录' }}</text>
				<text class="phone" v-if="user.phone">{{ user.phone }}</text>
				<text class="phone" v-else>登录后可查看订单与地址</text>
			</view>
			<text v-if="!token" class="login-link" @click="goLogin">去登录</text>
		</view>

		<view class="card">
			<view class="card-title">
				<text>收货地址</text>
				<text class="card-more" @click="toggleAddressForm">{{ showAddressForm ? '收起' : '新增' }}</text>
			</view>

			<view v-for="item in addresses" :key="item.id" class="address">
				<view>
					<text class="receiver">{{ item.receiver }} {{ item.phone }}</text>
					<text class="address-text">{{ fullAddress(item) }}</text>
				</view>
				<text class="remove" @click="removeAddress(item)">删除</text>
			</view>
			<view v-if="!addresses.length && token" class="tip">还没有地址，点右上角新增</view>

			<view v-if="showAddressForm" class="form">
				<input v-model="form.receiver" class="input" placeholder="收货人" />
				<input v-model="form.phone" class="input" type="number" maxlength="11" placeholder="手机号" />
				<input v-model="form.province" class="input" placeholder="省（如 广东省）" />
				<input v-model="form.city" class="input" placeholder="市（如 中山市）" />
				<input v-model="form.district" class="input" placeholder="区县（如 石岐区）" />
				<input v-model="form.detail" class="input" placeholder="详细地址（门牌号）" />
				<button class="btn" :loading="saving" @click="saveAddress">保存地址</button>
			</view>
		</view>

		<view class="card">
			<view class="menu" @click="goOrders">
				<text>我的订单</text>
				<text class="menu-arrow">›</text>
			</view>
			<view class="menu" v-if="token" @click="goWorkbench">
				<text>农户工作台</text>
				<text class="menu-arrow">发货</text>
			</view>
			<view class="menu" @click="logout" v-if="token">
				<text>退出登录</text>
				<text class="menu-arrow">›</text>
			</view>
			<view class="menu" v-if="token">
				<text>当前角色</text>
				<text class="menu-arrow">{{ user.role === 'ADMIN' ? '管理员' : '普通用户' }}</text>
			</view>
		</view>

		<view class="foot">课程演示项目 · 数据仅用于教学</view>
	</view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get, post, del } from '@/utils/request'

const token = ref('')
const user = ref({})
const addresses = ref([])
const showAddressForm = ref(false)
const saving = ref(false)
const form = reactive({ receiver: '', phone: '', province: '', city: '', district: '', detail: '' })

function fullAddress(item) {
	return [item.province, item.city, item.district, item.detail].filter(Boolean).join('')
}

async function load() {
	token.value = uni.getStorageSync('token')
	user.value = uni.getStorageSync('userInfo') || {}
	if (!token.value) {
		addresses.value = []
		return
	}
	const data = await get('/users/me/addresses', {}, { loading: false }).catch(() => [])
	addresses.value = Array.isArray(data) ? data : data.list || []
}

function toggleAddressForm() {
	if (!token.value) {
		goLogin()
		return
	}
	showAddressForm.value = !showAddressForm.value
}

async function saveAddress() {
	if (!form.receiver.trim() || !/^1\d{10}$/.test(form.phone) || !form.detail.trim()) {
		uni.showToast({ title: '收货人、手机号、详细地址必填', icon: 'none' })
		return
	}
	saving.value = true
	try {
		await post('/users/me/addresses', { ...form })
		Object.assign(form, { receiver: '', phone: '', province: '', city: '', district: '', detail: '' })
		showAddressForm.value = false
		await load()
		uni.showToast({ title: '地址已保存', icon: 'success' })
	} catch (error) {
		// 提示已统一处理
	} finally {
		saving.value = false
	}
}

function removeAddress(item) {
	uni.showModal({
		title: '删除地址',
		content: '确定删除这条收货地址吗？',
		success: async (res) => {
			if (!res.confirm) return
			await del(`/users/me/addresses/${item.id}`)
			await load()
		}
	})
}

function goOrders() {
	if (!token.value) {
		goLogin()
		return
	}
	uni.navigateTo({ url: '/pages/order/list' })
}

function goWorkbench() {
	if (!token.value) {
		goLogin()
		return
	}
	uni.navigateTo({ url: '/pages/supplier/workbench' })
}

function goLogin() {
	uni.navigateTo({ url: '/pages/login/login' })
}

function logout() {
	uni.showModal({
		title: '退出登录',
		content: '确定退出当前账号吗？',
		success: (res) => {
			if (!res.confirm) return
			uni.removeStorageSync('token')
			uni.removeStorageSync('userInfo')
			load()
			uni.showToast({ title: '已退出', icon: 'success' })
		}
	})
}

onShow(load)
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding: 24rpx;
	background: #f6f7f9;
}

.profile {
	display: flex;
	align-items: center;
	gap: 20rpx;
	padding: 32rpx 24rpx;
	margin-bottom: 16rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.avatar {
	width: 104rpx;
	height: 104rpx;
	line-height: 104rpx;
	text-align: center;
	font-size: 36rpx;
	color: #ffffff;
	background: #2e7d32;
	border-radius: 50%;
}

.profile-body {
	flex: 1;
}

.nickname {
	font-size: 32rpx;
	font-weight: 600;
	color: #1f2329;
}

.phone {
	display: block;
	margin-top: 8rpx;
	font-size: 24rpx;
	color: #8a8f99;
}

.login-link {
	font-size: 26rpx;
	color: #2e7d32;
}

.card {
	margin-bottom: 16rpx;
	padding: 24rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.card-title {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 16rpx;
	font-size: 28rpx;
	font-weight: 600;
	color: #1f2329;
}

.card-more {
	font-size: 24rpx;
	font-weight: 400;
	color: #2e7d32;
}

.address {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 16rpx 0;
	border-bottom: 1rpx solid #f0f1f3;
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

.remove {
	font-size: 22rpx;
	color: #e54d42;
}

.form {
	margin-top: 16rpx;
}

.input {
	height: 76rpx;
	padding: 0 20rpx;
	margin-bottom: 12rpx;
	font-size: 26rpx;
	background: #f7f8fa;
	border-radius: 10rpx;
}

.btn {
	height: 76rpx;
	line-height: 76rpx;
	font-size: 28rpx;
	color: #ffffff;
	background: #2e7d32;
	border-radius: 38rpx;
}

.menu {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 24rpx 0;
	font-size: 28rpx;
	color: #1f2329;
	border-bottom: 1rpx solid #f0f1f3;
}

.menu:last-child {
	border-bottom: none;
}

.menu-arrow {
	font-size: 24rpx;
	color: #8a8f99;
}

.tip {
	padding: 16rpx 0;
	font-size: 24rpx;
	color: #8a8f99;
}

.foot {
	margin-top: 24rpx;
	text-align: center;
	font-size: 22rpx;
	color: #b0b4ba;
}
</style>