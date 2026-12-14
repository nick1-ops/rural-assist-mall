<template>
	<view class="page">
		<view class="brand">
			<text class="brand-title">助农商城</text>
			<text class="brand-sub">产地直发 · 助农增收</text>
		</view>

		<view class="card">
			<view class="tabs">
				<text class="tab" :class="{ active: mode === 'login' }" @click="mode = 'login'">登录</text>
				<text class="tab" :class="{ active: mode === 'register' }" @click="mode = 'register'">注册</text>
			</view>

			<view class="field">
				<text class="label">用户名</text>
				<input v-model="form.username" class="input" placeholder="请输入用户名" />
			</view>
			<view class="field">
				<text class="label">密码</text>
				<input v-model="form.password" class="input" password placeholder="请输入密码" />
			</view>
			<template v-if="mode === 'register'">
				<view class="field">
					<text class="label">手机号</text>
					<input v-model="form.phone" class="input" type="number" maxlength="11" placeholder="11 位手机号，用于联系" />
				</view>
				<view class="field">
					<text class="label">昵称</text>
					<input v-model="form.nickname" class="input" placeholder="可留空，默认用用户名" />
				</view>
			</template>

			<button class="submit" :loading="submitting" @click="onSubmit">{{ mode === 'login' ? '登录' : '注册并登录' }}</button>
			<view class="hint">演示账号：farmer / 123456</view>
		</view>
	</view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { post } from '@/utils/request'

const mode = ref('login')
const submitting = ref(false)
const form = reactive({ username: '', password: '', phone: '', nickname: '' })

function saveAuth(data) {
	uni.setStorageSync('token', data.token)
	uni.setStorageSync('userInfo', data.user)
}

async function onSubmit() {
	if (submitting.value) return
	if (!form.username.trim() || !form.password) {
		uni.showToast({ title: '请填写用户名和密码', icon: 'none' })
		return
	}
	if (mode.value === 'register' && !/^1\d{10}$/.test(form.phone)) {
		uni.showToast({ title: '请填写 11 位手机号', icon: 'none' })
		return
	}
	submitting.value = true
	try {
		if (mode.value === 'register') {
			await post('/auth/register', {
				username: form.username.trim(),
				password: form.password,
				phone: form.phone,
				nickname: form.nickname.trim() || undefined
			}, { loading: true })
		}
		const data = await post('/auth/login', { username: form.username.trim(), password: form.password })
		saveAuth(data)
		uni.showToast({ title: mode.value === 'login' ? '登录成功' : '注册成功', icon: 'success' })
		setTimeout(() => {
			if (getCurrentPages().length > 1) {
				uni.navigateBack()
			} else {
				uni.switchTab({ url: '/pages/index/index' })
			}
		}, 600)
	} catch (error) {
		// 错误提示已由 request 统一处理
	} finally {
		submitting.value = false
	}
}
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding: 120rpx 40rpx;
	background: linear-gradient(180deg, #e8f5e9 0%, #f5f7fa 45%);
}

.brand {
	text-align: center;
	margin-bottom: 48rpx;
}

.brand-title {
	font-size: 44rpx;
	font-weight: 700;
	color: #2f8f4e;
}

.brand-sub {
	display: block;
	margin-top: 12rpx;
	font-size: 24rpx;
	color: #6b7280;
}

.card {
	padding: 32rpx;
	background: #ffffff;
	border-radius: 20rpx;
}

.tabs {
	display: flex;
	gap: 40rpx;
	margin-bottom: 24rpx;
}

.tab {
	font-size: 30rpx;
	color: #86909c;
}

.tab.active {
	font-weight: 600;
	color: #2f8f4e;
}

.field {
	display: flex;
	align-items: center;
	padding: 20rpx 0;
	border-bottom: 1rpx solid #f0f1f3;
}

.label {
	width: 130rpx;
	font-size: 26rpx;
	color: #4e5969;
}

.input {
	flex: 1;
	font-size: 28rpx;
}

.submit {
	margin-top: 40rpx;
	height: 84rpx;
	line-height: 84rpx;
	font-size: 30rpx;
	color: #ffffff;
	background: #2f8f4e;
	border-radius: 42rpx;
}

.hint {
	margin-top: 20rpx;
	text-align: center;
	font-size: 22rpx;
	color: #86909c;
}
</style>