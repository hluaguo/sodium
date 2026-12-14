import { plotBars, plotSeries, seriesExtent } from "@/lib/sodium-plot-series"

const visits = [12, 27, null, 21, 32]
const previous = [15, 11, 23, 26, 24]
const domain = seriesExtent(visits, previous, [0])
export const columns = plotBars(visits, { domain, resolution: 128 })
export const current = plotSeries(visits, { domain })
export const comparison = plotSeries(previous, { domain })
export const hovered = current.point(current.indexAt(0.75))
