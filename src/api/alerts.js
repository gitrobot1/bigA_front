import request from './request'

/** @param {{ active_only?: boolean }} [params] */
export function getAlerts(params) {
  return request.get('/v1/alerts', { params })
}

/** @param {{ symbol: string, asset_type: string, condition_type: string, threshold: number, name?: string }} data */
export function createAlert(data) {
  return request.post('/v1/alerts', data)
}

export function deleteAlert(alertId) {
  return request.delete(`/v1/alerts/${alertId}`)
}

/** @param {{ limit?: number }} [params] */
export function getAlertEvents(params) {
  return request.get('/v1/alerts/events', { params })
}
