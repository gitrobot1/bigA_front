/**
 * @typedef {Object} ScrollZoomOptions
 * @property {number | number[]} [xAxisIndex] 控制的 x 轴，默认 0
 * @property {number} [start] 初始窗口起点 0–100，默认 0
 * @property {number} [end] 初始窗口终点 0–100，默认 100
 * @property {number} [minSpan] 最小显示范围（百分比），默认 5
 * @property {boolean} [zoomOnMouseWheel] 滚轮缩放，默认 true
 * @property {boolean} [moveOnMouseMove] 按住拖动平移，默认 true
 * @property {boolean} [moveOnMouseWheel] 滚轮平移（与缩放互斥时常为 false），默认 false
 * @property {boolean} [slider] 是否显示底部滑动条，默认 false
 * @property {import('echarts').DataZoomComponentOption} [inside] 覆盖 inside 型 dataZoom 配置
 * @property {import('echarts').DataZoomComponentOption} [sliderOption] 覆盖 slider 型 dataZoom 配置
 */

/**
 * 为 ECharts option 注入鼠标滚轮缩放（dataZoom inside）
 * 饼图等无类目轴图表会自动跳过
 *
 * @param {import('echarts').EChartsOption} option
 * @param {ScrollZoomOptions} [zoomOptions]
 * @returns {import('echarts').EChartsOption}
 */
export function applyScrollZoom(option, zoomOptions = {}) {
  if (!option?.series?.length) return option || {}

  const isPie = option.series.some((s) => s.type === 'pie')
  if (isPie) return option

  const hasCategoryX =
    option.xAxis &&
    (Array.isArray(option.xAxis)
      ? option.xAxis.some((a) => !a.type || a.type === 'category')
      : !option.xAxis.type || option.xAxis.type === 'category')

  if (!hasCategoryX) return option

  const {
    xAxisIndex = 0,
    start = 0,
    end = 100,
    minSpan = 5,
    zoomOnMouseWheel = true,
    moveOnMouseMove = true,
    moveOnMouseWheel = false,
    slider = false,
    inside: insideOverride,
    sliderOption,
  } = zoomOptions

  /** @type {import('echarts').DataZoomComponentOption} */
  const inside = {
    type: 'inside',
    xAxisIndex,
    start,
    end,
    minSpan,
    zoomOnMouseWheel,
    moveOnMouseMove,
    moveOnMouseWheel,
    filterMode: 'filter',
    ...insideOverride,
  }

  /** @type {import('echarts').DataZoomComponentOption[]} */
  const dataZoom = [...(option.dataZoom || []), inside]

  if (slider) {
    dataZoom.push({
      type: 'slider',
      xAxisIndex,
      start,
      end,
      bottom: 4,
      height: 22,
      borderColor: '#e4e7ed',
      fillerColor: 'rgba(64, 158, 255, 0.15)',
      handleStyle: { color: '#409eff' },
      textStyle: { color: '#909399', fontSize: 11 },
      ...sliderOption,
    })
  }

  const next = { ...option, dataZoom }

  if (slider && next.grid) {
    const bottomSpace = '14%'
    if (Array.isArray(next.grid)) {
      next.grid = next.grid.map((g) => ({
        ...g,
        bottom: g.bottom ?? bottomSpace,
      }))
    } else {
      next.grid = { ...next.grid, bottom: next.grid.bottom ?? bottomSpace }
    }
  }

  return next
}
