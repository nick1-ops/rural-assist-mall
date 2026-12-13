<template>
	<view class="page">
		<view v-for="item in categories" :key="item.id" class="group">
			<view class="group-title">{{ item.name }}</view>
			<view class="chips">
				<text
					class="chip"
					v-for="child in item.children || []"
					:key="child.id"
					@click="goList(child)"
				>{{ child.name }}</text>
				<text v-if="!(item.children || []).length" class="chip" @click="goList(item)">全部{{ item.name }}</text>
			</view>
		</view>
		<view v-if="!categories.length" class="tip">分类加载中…</view>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get } from '@/utils/request'

const categories = ref([])

async function load() {
	try {
		categories.value = (await get('/categories', {}, { loading: false })) || []
	} catch (error) {
		// 提示已统一处理
	}
}

function goList(item) {
	uni.navigateTo({
		url: `/pages/goods/list?categoryId=${item.id}&title=${encodeURIComponent(item.name)}`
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

.group {
	margin-bottom: 24rpx;
	padding: 24rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.group-title {
	font-size: 30rpx;
	font-weight: 600;
	color: #1f2329;
	margin-bottom: 16rpx;
}

.chips {
	display: flex;
	flex-wrap: wrap;
	gap: 16rpx;
}

.chip {
	padding: 10rpx 24rpx;
	font-size: 24rpx;
	color: #2e7d32;
	background: #e8f5e9;
	border-radius: 26rpx;
}

.tip {
	padding: 80rpx 0;
	text-align: center;
	font-size: 24rpx;
	color: #8a8f99;
}
</style>