import { formatDateShort, formatLocalDate, todayString, daysAgoString } from '../format'

// Lets a screen look at (and log for) a day other than today — e.g.
// dinner logged the next morning, or backfilling a missed weigh-in.
// Bounded so you can't navigate into the future, since there's nothing
// to log for a day that hasn't happened.
export function DateNav({ date, onChange }) {
  const isToday = date === todayString()
  const yesterday = daysAgoString(1)

  function shiftDays(delta) {
    const d = new Date(date + 'T00:00:00')
    d.setDate(d.getDate() + delta)
    const next = formatLocalDate(d)
    if (next > todayString()) return // no logging for the future
    onChange(next)
  }

  return (
    <div className="row-name" style={{ justifyContent: 'center', gap: '16px' }}>
      <button type="button" className="btn-link" onClick={() => shiftDays(-1)} aria-label="Previous day">
        ‹
      </button>
      <span>
        {isToday ? 'Today' : date === yesterday ? 'Yesterday' : formatDateShort(date)}
      </span>
      <button
        type="button"
        className="btn-link"
        onClick={() => shiftDays(1)}
        disabled={isToday}
        aria-label="Next day"
      >
        ›
      </button>
    </div>
  )
}
