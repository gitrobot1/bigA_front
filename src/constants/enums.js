export const ASSET_TYPES = [
  { label: 'A 股', value: 'stock' },
  { label: 'ETF 基金', value: 'fund' },
  { label: '黄金', value: 'gold' },
]

export const ASSET_TYPE_MAP = Object.fromEntries(
  ASSET_TYPES.map((o) => [o.value, o.label]),
)

/** 图表时间范围（与 Swagger ChartRange 一致） */
export const CHART_RANGE_GROUPS = [
  {
    label: '分时',
    options: [{ label: '今日分时', value: 'today' }],
  },
  {
    label: '日线',
    options: [
      { label: '近 1 个月', value: '1m' },
      { label: '近 2 个月', value: '2m' },
      { label: '近 3 个月', value: '3m' },
      { label: '近 1 年', value: '1y' },
      { label: '近 3 年', value: '3y' },
      { label: '近 5 年', value: '5y' },
    ],
  },
]

export const CHART_RANGES = CHART_RANGE_GROUPS.flatMap((g) => g.options)

export const CHART_RANGE_MAP = Object.fromEntries(
  CHART_RANGES.map((o) => [o.value, o.label]),
)

export const ALERT_CONDITIONS = [
  { label: '价格 ≥ 阈值', value: 'price_above' },
  { label: '价格 ≤ 阈值', value: 'price_below' },
  { label: '涨跌幅 ≥ 阈值(%)', value: 'change_pct_above' },
  { label: '涨跌幅 ≤ 阈值(%)', value: 'change_pct_below' },
]

export const ALERT_CONDITION_MAP = Object.fromEntries(
  ALERT_CONDITIONS.map((o) => [o.value, o.label]),
)

export const GLOBAL_REGIONS = [
  { label: '全部', value: '' },
  { label: '美洲', value: 'us' },
  { label: '欧洲', value: 'europe' },
  { label: '亚太', value: 'asia' },
]

export const GLOBAL_REGION_MAP = {
  us: '美洲',
  europe: '欧洲',
  asia: '亚太',
}

export const BOND_MARKETS = [
  { label: '全部', value: '' },
  { label: '中国', value: 'cn' },
  { label: '美国', value: 'us' },
]

export const BOND_MARKET_MAP = {
  cn: '中国',
  us: '美国',
}
