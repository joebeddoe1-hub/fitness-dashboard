// A minimal line chart: just a <polyline> with its points computed by
// hand. No charting library — for one line with no axes or tooltips,
// the library would be more code to load than this function is to read.
export function Sparkline({ points, width = 300, height = 60 }) {
  if (points.length < 2) {
    return <div className="tiny">Not enough data yet for a chart.</div>
  }

  const weights = points.map((p) => p.weight)
  const min = Math.min(...weights)
  const max = Math.max(...weights)
  const range = max - min || 1 // avoid divide-by-zero when weight hasn't moved at all

  // Map each point to an (x, y) pixel position: x spreads evenly across
  // the width, y is flipped (SVG's 0 is the top) so a falling weight
  // draws a line that goes down on screen, which is what you'd expect.
  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * width
    const y = height - ((p.weight - min) / range) * height
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  return (
    <div>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <polyline
          points={coords.join(' ')}
          fill="none"
          stroke="var(--fb-blue)"
          strokeWidth="2"
        />
      </svg>
      {/* The line alone can't tell you the actual numbers — these are
          the two ends of its y-axis, so a glance says what "the top" and
          "the bottom" of the wiggle actually mean in kg. */}
      <div className="tiny" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>{min} kg</span>
        <span>{max} kg</span>
      </div>
    </div>
  )
}
