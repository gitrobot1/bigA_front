import request from './request'

export function getMarketStatus() {
  return request.get('/v1/market/status')
}

/** 个人看板摘要：指数 + 缓存/刷新状态（推荐替代 indices + status） */
export function getMarketSummary() {
  return request.get('/v1/market/summary')
}

export function getIndices() {
  return request.get('/v1/market/indices')
}

/** @param {{ asset_type?: string, symbol?: string }} [params] */
export function getQuotes(params) {
  return request.get('/v1/market/quotes', { params })
}

export function getQuote(assetType, symbol) {
  return request.get(`/v1/market/quotes/${assetType}/${symbol}`)
}

/** @param {{ q: string, asset_type?: string, limit?: number }} params */
export function searchSymbols(params) {
  return request.get('/v1/market/search', { params, quietError: true })
}

export function refreshMarket() {
  return request.post('/v1/market/refresh')
}

/**
 * 图表走势
 * @param {string} assetType stock | fund | gold
 * @param {string} symbol
 * @param {'today' | '1m' | '2m' | '3m' | '1y' | '3y' | '5y'} [range]
 */
export function getChart(assetType, symbol, range = 'today') {
  return request.get(`/v1/market/chart/${assetType}/${symbol}`, {
    params: { range },
    quietError: true,
  })
}

/** @param {string} symbol 基金代码 @param {{ top_n?: number }} [params] */
export function getFundEstimateToday(symbol, params) {
  return request.get(`/v1/market/fund/${symbol}/estimate-today`, {
    params,
    quietError: true,
  })
}
