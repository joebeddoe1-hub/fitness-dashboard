// Every number the app shows is computed here, as a pure function:
// data goes in, an answer comes out, nothing is stored or mutated.
// Screens call these instead of doing the maths inline in JSX, so the
// logic for "what counts as on-target" only exists in one place.
import { daysAgoString, round1 } from '../format'

// ---- lookups --------------------------------------------------------

export function getLogForDate(dailyLogs, date) {
  return dailyLogs.find((log) => log.date === date) || null
}

export function getMealsForDate(meals, date) {
  const day = meals.find((m) => m.date === date)
  return day ? day.meals : []
}

// The most recent weight anyone has actually logged, falling back to
// the Setup screen's starting figure if nothing's been logged yet.
// This is "current weight" everywhere in the app except Setup itself.
export function getCurrentWeight(data) {
  const logged = [...data.dailyLogs]
    .filter((log) => log.weight !== null && log.weight !== undefined)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
  if (logged.length > 0) return logged[0].weight
  return data.profile.currentWeight
}

// ---- nutrition --------------------------------------------------------

// Sums a day's meals into totals. Any meal missing a macro (or holding
// a corrupted non-number) contributes 0 to that macro rather than
// turning the whole total into NaN — one bad row shouldn't blank out
// the whole day's numbers.
export function mealTotals(mealEntries) {
  const safe = (n) => (typeof n === 'number' && !Number.isNaN(n) ? n : 0)
  return mealEntries.reduce(
    (totals, meal) => ({
      calories: totals.calories + safe(meal.calories),
      protein: round1(totals.protein + safe(meal.protein)),
      carbs: round1(totals.carbs + safe(meal.carbs)),
      fat: round1(totals.fat + safe(meal.fat)),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  )
}

// Calories have one target number, not a range, so status is judged as
// distance from that single figure: comfortably under is good, right
// on top of it is a yellow "close" band, over it is red. 95%/105% are
// the exact bands from the spec.
export function calorieStatus(actual, target) {
  if (!target) return 'good'
  const ratio = actual / target
  if (ratio <= 0.95) return 'good'
  if (ratio <= 1.05) return 'warning'
  return 'danger'
}

export function caloriesRemaining(actual, target) {
  return target - actual
}

// Macros are given as a range (e.g. protein 180-200g), not a single
// number, so "on target" just means inside the range. Outside the
// range, this borrows the same 5%-tolerance idea the calorie status
// uses: judged against the midpoint of the range, being within 5% of
// that midpoint past the edge is "close" (yellow), further out is red.
// This isn't specified explicitly for macros — it's the most direct
// way to extend the calorie rule to a range instead of a point.
export function macroStatus(actual, min, max) {
  if (min == null || max == null) return 'good'
  if (actual >= min && actual <= max) return 'good'
  const mid = (min + max) / 2
  const distance = actual < min ? min - actual : actual - max
  const ratioOver = mid > 0 ? distance / mid : 0
  return ratioOver <= 0.05 ? 'warning' : 'danger'
}

// ---- weight trend -----------------------------------------------------

// A trailing 7-day average, but only once 7 distinct days actually have
// a logged weight — averaging 2 or 3 days and calling it "weekly" would
// be misleading, since daily weight swings by up to a kilo for reasons
// unrelated to fat loss. Returns which case applies so the screen can
// show "needs N more days" instead of a number.
export function weeklyAverageWeight(dailyLogs, todayStr) {
  const windowDates = Array.from({ length: 7 }, (_, i) => daysAgoString(6 - i))
  const weights = windowDates
    .map((date) => getLogForDate(dailyLogs, date))
    .filter((log) => log && log.weight !== null && log.weight !== undefined)
    .map((log) => log.weight)

  if (weights.length < 7) {
    return { average: null, loggedDays: weights.length, neededMore: 7 - weights.length }
  }
  const mean = weights.reduce((a, b) => a + b, 0) / weights.length
  return { average: round1(mean), loggedDays: 7, neededMore: 0 }
}

// Same idea one window back, so week-over-week change can be shown
// once two full weeks (14 days) of weight are logged.
function weeklyAverageWeightEndingDaysAgo(dailyLogs, offsetDays) {
  const windowDates = Array.from({ length: 7 }, (_, i) => daysAgoString(offsetDays + 6 - i))
  const weights = windowDates
    .map((date) => getLogForDate(dailyLogs, date))
    .filter((log) => log && log.weight !== null && log.weight !== undefined)
    .map((log) => log.weight)
  if (weights.length < 7) return null
  return weights.reduce((a, b) => a + b, 0) / weights.length
}

export function weekOverWeekChange(dailyLogs) {
  const thisWeek = weeklyAverageWeightEndingDaysAgo(dailyLogs, 0)
  const lastWeek = weeklyAverageWeightEndingDaysAgo(dailyLogs, 7)
  if (thisWeek === null || lastWeek === null) return null
  return round1(thisWeek - lastWeek)
}

// Raw daily weights for the sparkline, oldest first, skipping days
// with no weight logged rather than plotting a false zero.
export function weightSeries(dailyLogs, days = 14) {
  const windowDates = Array.from({ length: days }, (_, i) => daysAgoString(days - 1 - i))
  return windowDates
    .map((date) => ({ date, log: getLogForDate(dailyLogs, date) }))
    .filter(({ log }) => log && log.weight !== null && log.weight !== undefined)
    .map(({ date, log }) => ({ date, weight: log.weight }))
}

// Progress toward the weight goal, measured from the weight recorded
// at Setup (profile.currentWeight is the starting line) to the goal.
export function weightProgress(data) {
  const start = data.profile.currentWeight
  const goal = data.goals.weightGoal
  const current = getCurrentWeight(data)
  const totalToLose = start - goal
  const lostSoFar = start - current
  const percent = totalToLose > 0 ? Math.min(100, Math.max(0, (lostSoFar / totalToLose) * 100)) : 0
  return {
    start,
    goal,
    current,
    toGo: round1(current - goal),
    percent: round1(percent),
  }
}

// A pacing projection built only from what's actually been logged —
// the rate between last week's average and this week's average — so
// it's arithmetic you can check, not a guess. Needs two full weeks of
// data; below that, projecting is more misleading than useful.
export function projectedPace(dailyLogs, goalWeight) {
  const thisWeek = weeklyAverageWeightEndingDaysAgo(dailyLogs, 0)
  const lastWeek = weeklyAverageWeightEndingDaysAgo(dailyLogs, 7)
  if (thisWeek === null || lastWeek === null) return { available: false }

  const ratePerWeek = lastWeek - thisWeek // positive = losing weight
  if (ratePerWeek <= 0) {
    return {
      available: true,
      onTrack: false,
      ratePerWeek: round1(ratePerWeek),
      message: `Weekly average moved up ${round1(-ratePerWeek)} kg over the last 7 days, not down.`,
    }
  }
  const ratePerMonth = round1(ratePerWeek * (30 / 7))
  const remaining = thisWeek - goalWeight
  const weeksRemaining = remaining > 0 ? Math.ceil(remaining / ratePerWeek) : 0
  return {
    available: true,
    onTrack: true,
    ratePerWeek: round1(ratePerWeek),
    ratePerMonth,
    weeksRemaining,
  }
}
