import request from './request'

export function getGlobalCatalog() {
  return request.get('/v1/market/global/catalog')
}

/** @param {{ refresh?: boolean, region?: 'us' | 'europe' | 'asia' }} [params] */
export function getGlobalIndices(params) {
  return request.get('/v1/market/global/indices', { params })
}

/** @param {string} symbol @param {string} [range] */
export function getGlobalChart(symbol, range = '1m') {
  return request.get(`/v1/market/global/chart/${symbol}`, {
    params: { range },
    quietError: true,
  })
}
