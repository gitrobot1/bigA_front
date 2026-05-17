/** 图表涨跌配色：涨红跌绿 */
export const CHART_UP_COLOR = '#f5222d'
export const CHART_DOWN_COLOR = '#52c41a'

export function chartBarColor(value) {
  return Number(value) >= 0 ? CHART_UP_COLOR : CHART_DOWN_COLOR
}
