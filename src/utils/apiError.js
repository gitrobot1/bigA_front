/** 网关/后端计算超时（如图表、搜索、基金预估） */
export const TIMEOUT_MESSAGE = '请求超时，请稍后重试'

export function isTimeoutError(error) {
  if (!error) return false
  const status = error.response?.status
  return status === 504 || error.code === 'ECONNABORTED'
}

/**
 * @param {import('axios').AxiosError} [error]
 * @param {string} [fallback]
 */
export function getApiErrorMessage(error, fallback = '请求失败，请稍后重试') {
  if (!error) return fallback
  if (isTimeoutError(error)) return TIMEOUT_MESSAGE

  const data = error.response?.data
  if (!data) return error.message || fallback
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.detail)) {
    return data.detail.map((d) => d.msg).join('；')
  }
  return data.error || data.message || fallback
}
