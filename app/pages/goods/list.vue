<template>
	<view class="page">
		<view class="search-bar">
			<input v-model="keyword" class="search-input" placeholder="输入关键词搜索" confirm-type="search" @confirm="onSearch" />
			<text class="search-btn" @click="onSearch">搜索</text>
		</view>

		<view class="goods-list">
			<view v-for="item in list" :key="item.id" class="goods" @click="goDetail(item.id)">
				<image class="goods-img" :src="assetUrl(item.main_image)" mode="aspectFill" lazy-load />
				<view class="goods-body">
					<text class="goods-name">{{ item.name }}</text>
					<text class="goods-sub">{{ item.subtitle || item.origin || '产地直发' }}</text>
					<view class="goods-foot">
						<text class="goods-price">¥{{ formatYuan(item.price) }}</text>
						<text class="goods-sales">已售 {{ item.sales || 0 }}</text>
					</view>
					<view class="goods-tags">
						<text v-if="item.stock === 0" class="tag tag-danger">缺货</text>
						<text v-else class="tag">库存 {{ item.stock }}</text>
						<text v-if="item.origin" class="tag">{{ item.origin }}</text>
					</view>
				</view>
			</view>
		</view>

		<view v-if="loading" class="tip">加载中…</view>
		<view v-else-if="noMore && list.length" class="tip">没有更多了</view>
		<view v-if="!loading && !list.length" class="tip">没有找到商品，换个关键词试试</view>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { get, assetUrl } from '@/utils/request'

const keyword = ref('')
const categoryId = ref('')
const list = ref([])
const page = ref(1)
const size = 10
const loading = ref(false)
const noMore = ref(false)

function formatYuan(value) {
	const amount = Number(value)
	return Number.isFinite(amount) ? amount.toFixed(2) : '0.00'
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
		if (keyword.value) params.keyword = keyword.value
		if (categoryId.value) params.categoryId = categoryId.value
		const data = await get('/products', params, { loading: false })
		const rows = data.list || []
		list.value = reset ? rows : list.value.concat(rows)
		noMore.value = list.value.length >= (data.total || 0)
		if (rows.length) page.value += 1
	} catch (error) {
		// 提示已统一处理
	} finally {
		loading.value = false
	}
}

function onSearch() {
	load(true)
}

function goDetail(id) {
	uni.navigateTo({ url: `/pages/goods/detail?id=${id}` })
}

onLoad((options = {}) => {
	keyword.value = decodeURIComponent(options.keyword || '')
	categoryId.value = options.categoryId || ''
	const title = decodeURIComponent(options.title || '')
	if (title) uni.setNavigationBarTitle({ title })
	load(true)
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

.search-bar {
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 24rpx;
	background: #ffffff;
}

.search-input {
	flex: 1;
	height: 68rpx;
	padding: 0 24rpx;
	font-size: 28rpx;
	background: #f2f3f5;
	border-radius: 34rpx;
}

.search-btn {
	font-size: 28rpx;
	color: #2e7d32;
}

.goods-list {
	padding: 16rpx 24rpx;
}

.goods {
	display: flex;
	gap: 20rpx;
	padding: 20rpx;
	margin-bottom: 16rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.goods-img {
	width: 200rpx;
	height: 200rpx;
	border-radius: 12rpx;
	background: #f2f3f5;
}

.goods-body {
	flex: 1;
	display: flex;
	flex-direction: column;
}

.goods-name {
	font-size: 28rpx;
	color: #1f2329;
}

.goods-sub {
	margin-top: 8rpx;
	font-size: 22rpx;
	color: #8a8f99;
}

.goods-foot {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	margin-top: auto;
}

.goods-price {
	font-size: 32rpx;
	font-weight: 600;
	color: #e54d42;
}

.goods-sales {
	font-size: 22rpx;
	color: #8a8f99;
}

.goods-tags {
	display: flex;
	gap: 10rpx;
	margin-top: 10rpx;
}

.tag {
	padding: 2rpx 12rpx;
	font-size: 20rpx;
	color: #4e5969;
	background: #f2f3f5;
	border-radius: 20rpx;
}

.tag-danger {
	color: #ffffff;
	background: #e54d42;
}

.tip {
	padding: 32rpx 0;
	text-align: center;
	font-size: 24rpx;
	color: #8a8f99;
}
</style>