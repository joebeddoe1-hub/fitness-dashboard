// Shared formatting helpers, used by screens and calculations alike so
// a date string is built the same way everywhere.

// 'YYYY-MM-DD' in local time — matches the date field used throughout
// dailyLogs/meals. Deliberately not toISOString(), which reports UTC
// and would roll over to tomorrow's date for anyone west of Greenwich
// in the evening.
export function todayString() {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function daysAgoString(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatDateShort(dateString) {
  const d = new Date(dateString + 'T00:00:00')
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

// Rounds to 1 decimal place without the classic 0.1+0.2 float mess,
// and returns null through unchanged so callers can keep treating
// "not logged" as missing rather than 0.
export function round1(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return null
  return Math.round(n * 10) / 10
}
