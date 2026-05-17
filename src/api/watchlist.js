import request from './request'

export function getWatchlist() {
  return request.get('/v1/watchlist')
}

/** @param {{ symbol: string, asset_type: string, name?: string, note?: string }} data */
export function addWatchlist(data) {
  return request.post('/v1/watchlist', data)
}

export function removeWatchlist(itemId) {
  return request.delete(`/v1/watchlist/${itemId}`)
}
