// Flat, squared progress bar. `status` picks the fill colour via the
// status-bar-* classes in index.css — pass 'good' | 'warning' | 'danger',
// or leave it off for the plain blue used on the weight-loss meter.
export function ProgressBar({ percent, status }) {
  const clamped = Math.min(100, Math.max(0, percent))
  const statusClass = status ? `status-bar-${status}` : ''
  return (
    <div className={`progress-bar ${statusClass}`}>
      <div className="progress-fill" style={{ width: `${clamped}%` }} />
    </div>
  )
}
