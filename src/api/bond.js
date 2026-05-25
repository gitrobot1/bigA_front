import request from './request'

export function getBondCatalog() {
  return request.get('/v1/market/bond/catalog')
}

/** @param {{ refresh?: boolean }} [params] */
export function getBondYields(params) {
  return request.get('/v1/market/bond/yields', { params })
}

/** @param {string} symbol @param {string} [range] */
export function getBondChart(symbol, range = '1m') {
  return request.get(`/v1/market/bond/chart/${symbol}`, {
    params: { range },
    quietError: true,
  })
}
