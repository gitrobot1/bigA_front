/** 本会话内是否已完成过基金名录首次加载（服务冷启动后第一次搜索较慢） */
const SESSION_KEY = 'biga_fund_search_warmed'

export function isFundSearchCold() {
  return !sessionStorage.getItem(SESSION_KEY)
}

export function markFundSearchWarmed() {
  sessionStorage.setItem(SESSION_KEY, '1')
}

export const FUND_SEARCH_FIRST_HINT =
  '首次加载基金名录，可能需要几秒；服务刚启动时更久，之后会很快'
