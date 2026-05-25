import request from './request'

export function getWatchlist() {
  return request.get('/v1/watchlist')
}

/** 自选列表 + 缓存行情（推荐替代 watchlist + quotes 拼装） */
export function getWatchlistWithQuotes() {
  return request.get('/v1/watchlist/with-quotes')
}

/** @param {{ symbol: string, asset_type: string, name?: string, note?: string }} data */
export function addWatchlist(data) {
  return request.post('/v1/watchlist', data)
}

export function removeWatchlist(itemId) {
  return request.delete(`/v1/watchlist/${itemId}`)
}

/** @param {{ top_n?: number }} [params] 每只基金纳入计算的重仓股数量上限，默认 20 */
export function getWatchlistFundEstimates(params) {
  return request.get('/v1/watchlist/fund-estimates', { params, quietError: true })
}
