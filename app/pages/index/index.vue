<template>
	<view class="page">
		<view class="search-bar">
			<input
				class="search-input"
				v-model="keyword"
				placeholder="搜一搜大米、土鸡蛋、时令水果"
				confirm-type="search"
				@confirm="goSearch"
			/>
			<text class="search-btn" @click="goSearch">搜索</text>
		</view>

		<swiper v-if="banners.length" class="banner" indicator-dots autoplay circular :interval="4000">
			<swiper-item v-for="item in banners" :key="item.id" @click="goBanner(item)">
				<image class="banner-img" :src="assetUrl(item.image)" mode="aspectFill" />
			</swiper-item>
		</swiper>

		<view class="card">
			<view class="card-title">
				<text>助农分类</text>
				<text class="card-more" @click="goCategory">全部</text>
			</view>
			<view class="grid">
				<view
					v-for="item in categories"
					:key="item.id"
					class="grid-item"
					@click="goList({ categoryId: item.id, title: item.name })"
				>
					<view class="grid-icon">{{ item.name.slice(0, 1) }}</view>
					<text class="grid-text">{{ item.name }}</text>
				</view>
			</view>
		</view>

		<view class="card">
			<view class="card-title">
				<text>助农推荐</text>
				<text class="card-more" @click="goList({})">查看更多</text>
			</view>
			<view class="goods-grid">
				<view v-for="item in products" :key="item.id" class="goods" @click="goDetail(item.id)">
					<image class="goods-img" :src="assetUrl(item.main_image)" mode="aspectFill" lazy-load />
					<view class="goods-body">
						<text class="goods-name">{{ item.name }}</text>
						<text class="goods-origin">{{ item.origin || '产地直发' }}</text>
						<view class="goods-foot">
							<text class="goods-price">¥{{ formatYuan(item.price) }}</text>
							<text class="goods-stock">库存 {{ item.stock }}</text>
						</view>
					</view>
				</view>
			</view>
			<view v-if="loading" class="empty">加载中…</view>
			<view v-else-if="noMore && products.length" class="empty">没有更多了</view>
			<view v-if="!loading && !products.length" class="empty">暂无商品，下拉刷新试试</view>
		</view>

		<view class="card">
			<view class="card-title">
				<text>乡村资讯</text>
				<text class="card-more muted">示意内容</text>
			</view>
			<view v-for="item in news" :key="item.title" class="news">
				<text class="news-title">{{ item.title }}</text>
				<text class="news-desc">{{ item.desc }}</text>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { get, assetUrl } from '@/utils/request'

const keyword = ref('')
const banners = ref([])
const categories = ref([])
const products = ref([])
const loading = ref(false)
const noMore = ref(false)
const page = ref(1)
const size = 6

// 资讯接口本期未实现（说明书表19 标注为否），这里用静态示意图，不伪造接口
const news = [
	{ title: '春耕备耕正当时', desc: '农技站提醒：气温回升后注意苗期病害，及时通风排湿。' },
	{ title: '合作社直供上线', desc: '本地 6 家合作社入驻平台，大米、鸡蛋、蜂蜜可产地直发。' }
]

function formatYuan(value) {
	const amount = Number(value)
	return Number.isFinite(amount) ? amount.toFixed(2) : '0.00'
}

async function loadBanners() {
	banners.value = (await get('/banners', {}, { loading: false }).catch(() => [])) || []
}

async function loadCategories() {
	const tree = (await get('/categories', {}, { loading: false }).catch(() => [])) || []
	categories.value = tree.slice(0, 8)
}

async function loadProducts(reset = false) {
	if (loading.value) return
	if (reset) {
		page.value = 1
		noMore.value = false
	}
	loading.value = true
	try {
		const data = await get('/products', { page: page.value, size }, { loading: false })
		const list = data.list || []
		products.value = reset ? list : products.value.concat(list)
		noMore.value = products.value.length >= (data.total || 0)
		if (list.length) page.value += 1
	} catch (error) {
		// 提示已由 request 统一处理
	} finally {
		loading.value = false
	}
}

function goSearch() {
	goList({ keyword: keyword.value.trim(), title: '搜索结果' })
}

function goList({ keyword = '', categoryId = '', title = '商品列表' }) {
	const query = [`title=${encodeURIComponent(title)}`]
	if (keyword) query.push(`keyword=${encodeURIComponent(keyword)}`)
	if (categoryId) query.push(`categoryId=${categoryId}`)
	uni.navigateTo({ url: `/pages/goods/list?${query.join('&')}` })
}

function goCategory() {
	uni.switchTab({ url: '/pages/category/category' })
}

function goDetail(id) {
	if (!id) return
	uni.navigateTo({ url: `/pages/goods/detail?id=${id}` })
}

// 后端轮播的 link 还是旧路径（/pages/product/detail），只取其中的 id，跳我们自己的详情页
function goBanner(item) {
	const matched = String(item.link || '').match(/[?&]id=(\d+)/)
	if (matched) goDetail(matched[1])
}

onLoad(() => {
	loadBanners()
	loadCategories()
	loadProducts(true)
})

onPullDownRefresh(async () => {
	await Promise.all([loadBanners(), loadCategories(), loadProducts(true)])
	uni.stopPullDownRefresh()
})

onReachBottom(() => {
	if (!noMore.value) loadProducts()
})
</script>

<style scoped>
.page {
	min-height: 100vh;
	padding-bottom: 24rpx;
	background: #f5f7fa;
}

.search-bar {
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 24rpx 24rpx 8rpx;
}

.search-input {
	flex: 1;
	height: 72rpx;
	padding: 0 24rpx;
	font-size: 28rpx;
	background: #ffffff;
	border-radius: 36rpx;
}

.search-btn {
	padding: 0 12rpx;
	font-size: 28rpx;
	color: #2f8f4e;
}

.banner {
	height: 300rpx;
	margin: 8rpx 24rpx 0;
	border-radius: 16rpx;
	overflow: hidden;
}

.banner-img {
	width: 100%;
	height: 300rpx;
}

.card {
	margin: 24rpx;
	padding: 24rpx;
	background: #ffffff;
	border-radius: 16rpx;
}

.card-title {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 20rpx;
	font-size: 30rpx;
	font-weight: 600;
	color: #1f2329;
}

.card-more {
	font-size: 24rpx;
	font-weight: 400;
	color: #2f8f4e;
}

.muted {
	color: #86909c;
}

.grid {
	display: flex;
	flex-wrap: wrap;
}

.grid-item {
	width: 25%;
	display: flex;
	flex-direction: column;
	align-items: center;
	margin-bottom: 16rpx;
}

.grid-icon {
	width: 88rpx;
	height: 88rpx;
	line-height: 88rpx;
	text-align: center;
	font-size: 32rpx;
	color: #2f8f4e;
	background: #e8f5e9;
	border-radius: 50%;
}

.grid-text {
	margin-top: 10rpx;
	font-size: 24rpx;
	color: #4e5969;
}

.goods-grid {
	display: flex;
	flex-wrap: wrap;
	gap: 20rpx;
}

.goods {
	width: calc(50% - 10rpx);
	overflow: hidden;
	background: #fafbfc;
	border-radius: 12rpx;
}

.goods-img {
	width: 100%;
	height: 320rpx;
}

.goods-body {
	padding: 16rpx;
}

.goods-name {
	font-size: 26rpx;
	color: #1f2329;
}

.goods-origin {
	display: block;
	margin-top: 6rpx;
	font-size: 22rpx;
	color: #86909c;
}

.goods-foot {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	margin-top: 10rpx;
}

.goods-price {
	font-size: 30rpx;
	font-weight: 600;
	color: #d64545;
}

.goods-stock {
	font-size: 22rpx;
	color: #86909c;
}

.news {
	padding: 16rpx 0;
	border-top: 1rpx solid #f0f1f3;
}

.news-title {
	font-size: 26rpx;
	color: #1f2329;
}

.news-desc {
	display: block;
	margin-top: 6rpx;
	font-size: 22rpx;
	color: #86909c;
}

.empty {
	padding: 32rpx 0;
	text-align: center;
	font-size: 24rpx;
	color: #86909c;
}
</style>