import { CHART_RANGE_MAP } from '@/constants/enums'
import { CHART_DOWN_COLOR, CHART_UP_COLOR } from '@/constants/chartColors'

/**
 * 是否具备 K 线 OHLC 数据
 * @param {Object} data
 */
export function canRenderCandlestick(data) {
  if (!data?.points?.length || data.range === 'today') return false
  return data.points.some((p) => p.open != null && p.high != null && p.low != null)
}

/**
 * @param {Object} data
 * @param {'line' | 'candlestick'} [displayType]
 * @returns {import('echarts').EChartsOption}
 */
export function chartSeriesToOption(data, displayType = 'line') {
  const points = data?.points || []
  if (!points.length) return {}

  const isIntraday = data.range === 'today'
  const useCandlestick =
    displayType === 'candlestick' && !isIntraday && canRenderCandlestick(data)

  const xData = points.map((p) => {
    if (isIntraday && p.time?.length >= 16) return p.time.slice(11, 16)
    if (!isIntraday && p.time?.length >= 10) return p.time.slice(5, 10)
    return p.time
  })

  const isYield = data.unit === 'percent' || data.asset_type === 'bond_yield'
  const valueLabel = isYield ? '收益率' : '价格'
  const values = points.map((p) => p.price)
  const first = values[0]
  const last = values[values.length - 1]
  const lineColor = last >= first ? CHART_UP_COLOR : CHART_DOWN_COLOR
  const rangeLabel = CHART_RANGE_MAP[data.range] || data.range

  const subtext = [data.trading_day && `交易日 ${data.trading_day}`, data.note]
    .filter(Boolean)
    .join(' · ')

  /** @type {import('echarts').EChartsOption} */
  const option = {
    textStyle: { color: '#606266' },
    title: {
      text: `${data.name || data.symbol}（${rangeLabel}）`,
      subtext,
      left: 'center',
      textStyle: { color: '#303133', fontSize: 15 },
      subtextStyle: { color: '#909399', fontSize: 12 },
    },
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '10%', top: 72, containLabel: true },
    xAxis: {
      type: 'category',
      data: xData,
      boundaryGap: useCandlestick,
      axisLabel: {
        color: '#909399',
        interval: isIntraday ? 'auto' : points.length > 80 ? Math.floor(points.length / 12) : 'auto',
        rotate: !isIntraday && points.length > 40 ? 45 : 0,
      },
      axisLine: { lineStyle: { color: '#e4e7ed' } },
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLabel: { color: '#909399' },
      splitLine: { lineStyle: { color: '#ebeef5' } },
    },
    series: [],
  }

  if (useCandlestick) {
    option.series = [
      {
        name: 'K线',
        type: 'candlestick',
        data: points.map((p) => [p.open, p.close, p.low, p.high]),
        itemStyle: {
          color: CHART_UP_COLOR,
          color0: CHART_DOWN_COLOR,
          borderColor: CHART_UP_COLOR,
          borderColor0: CHART_DOWN_COLOR,
        },
      },
    ]
    option.tooltip.formatter = (params) => {
      const idx = params[0]?.dataIndex ?? 0
      const pt = points[idx]
      if (!pt) return ''
      return [
        pt.time,
        `开 ${pt.open} 收 ${pt.close}`,
        `高 ${pt.high} 低 ${pt.low}`,
        pt.change_pct != null ? `涨跌幅 ${pt.change_pct}%` : '',
      ]
        .filter(Boolean)
        .join('<br/>')
    }
    return option
  }

  option.series = [
    {
      name: valueLabel,
      type: 'line',
      data: values,
      smooth: !isIntraday,
      showSymbol: points.length <= 30,
      symbolSize: 4,
      lineStyle: { color: lineColor, width: 2 },
      itemStyle: { color: lineColor },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: `${lineColor}40` },
            { offset: 1, color: `${lineColor}08` },
          ],
        },
      },
    },
  ]
  option.tooltip.formatter = (params) => {
    const idx = params[0]?.dataIndex ?? 0
    const pt = points[idx]
    if (!pt) return ''
    const lines = [`${pt.time}`, `${valueLabel}：${pt.price}${isYield ? '%' : ''}`]
    if (pt.change_pct != null) lines.push(`涨跌幅：${pt.change_pct}%`)
    if (pt.volume != null) lines.push(`成交量：${pt.volume}`)
    return lines.join('<br/>')
  }

  return option
}
