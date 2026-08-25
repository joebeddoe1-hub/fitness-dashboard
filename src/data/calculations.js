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

// The minimum number of days within a trailing 7-day window before an
// average is trustworthy enough to show. Requiring all 7 sounds more
// rigorous, but it means one missed weigh-in makes the average vanish
// for a full week afterwards — which is the same "one bad day dominates
// the screen" problem this app exists to avoid, just inverted. 4 of 7
// is enough for daily noise to mostly cancel out.
const MIN_DAYS_FOR_WEEKLY_AVERAGE = 4

// A trailing 7-day average of whatever days actually have a logged
// weight. Returns which case applies so the screen can show "needs N
// more days" instead of a number when there's too little to average.
export function weeklyAverageWeight(dailyLogs, todayStr) {
  const windowDates = Array.from({ length: 7 }, (_, i) => daysAgoString(6 - i))
  const weights = windowDates
    .map((date) => getLogForDate(dailyLogs, date))
    .filter((log) => log && log.weight !== null && log.weight !== undefined)
    .map((log) => log.weight)

  if (weights.length < MIN_DAYS_FOR_WEEKLY_AVERAGE) {
    return {
      average: null,
      loggedDays: weights.length,
      neededMore: MIN_DAYS_FOR_WEEKLY_AVERAGE - weights.length,
    }
  }
  const mean = weights.reduce((a, b) => a + b, 0) / weights.length
  return { average: round1(mean), loggedDays: weights.length, neededMore: 0 }
}

// Same idea one window back, so week-over-week change can be shown
// once two windows each have enough logged days.
function weeklyAverageWeightEndingDaysAgo(dailyLogs, offsetDays) {
  const windowDates = Array.from({ length: 7 }, (_, i) => daysAgoString(offsetDays + 6 - i))
  const weights = windowDates
    .map((date) => getLogForDate(dailyLogs, date))
    .filter((log) => log && log.weight !== null && log.weight !== undefined)
    .map((log) => log.weight)
  if (weights.length < MIN_DAYS_FOR_WEEKLY_AVERAGE) return null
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

// Progress toward the weight goal, measured from a starting line to
// the goal. The starting line is the earliest logged weight, not
// profile.currentWeight — profile.currentWeight is editable on Setup at
// any time (e.g. to fix a typo), and if the progress bar's "start" moved
// every time that field changed, "how much have I lost" would silently
// rewrite itself. Once you've logged at least one day, that first entry
// is locked in as day zero. Before that, profile.currentWeight is the
// only number available, so it's used as a placeholder starting line.
function getStartWeight(data) {
  const earliest = [...data.dailyLogs]
    .filter((log) => log.weight !== null && log.weight !== undefined)
    .sort((a, b) => (a.date > b.date ? 1 : -1))
  if (earliest.length > 0) return earliest[0].weight
  return data.profile.currentWeight
}

// Returns null when there isn't yet a starting weight and a goal to
// measure between — a fresh install (or a friend's copy before they've
// filled in Setup) has neither, and a 0%/NaN progress bar would be
// worse than the screen plainly saying "set your stats first."
export function weightProgress(data) {
  const start = getStartWeight(data)
  const goal = data.goals.weightGoal
  const current = getCurrentWeight(data)
  if (start == null || goal == null || current == null) return null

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

// ---- configurable goals -------------------------------------------------

// The five goal types every install starts with. Each maps to a static
// Setup-entered "current" value (profile) and target (goals) — unlike
// weight, these don't have a daily log to trend from, so they're shown
// as a plain current-vs-target comparison, not a time series.
const BUILT_IN_GOALS = [
  { id: 'vo2', label: 'VO2 Max', unit: '', direction: 'up', profileField: 'currentVO2', goalField: 'vo2Goal' },
  { id: 'run5k', label: '5km time', unit: 'min', direction: 'down', profileField: 'current5kPB', goalField: 'run5kGoal' },
  { id: 'run10k', label: '10km time', unit: 'min', direction: 'down', profileField: 'current10kPB', goalField: 'run10kGoal' },
  { id: 'cycling', label: 'Cycling', unit: 'mi/week', direction: 'up', profileField: 'currentCyclingPerWeek', goalField: 'cyclingGoal' },
]

// A percentage only makes sense for "up" goals, where 0 is a natural,
// honest starting line (0 VO2, 0 miles cycled). A "down" goal like a 5km
// time has no equivalent natural baseline — there's no meaningful "0
// minutes" to measure progress from — so those are shown as plain
// numbers instead of a fabricated bar.
function goalPercent(current, target, direction) {
  if (current == null || target == null || direction !== 'up' || target <= 0) return null
  return round1(Math.min(100, Math.max(0, (current / target) * 100)))
}

// The built-in goals the person has switched on and actually given a
// target — a goal nobody set a number for yet has nothing to show.
export function enabledBuiltInGoals(data) {
  const enabled = data.goals.enabled || {}
  return BUILT_IN_GOALS.filter((g) => enabled[g.id] !== false)
    .map((g) => {
      const current = data.profile[g.profileField]
      const target = data.goals[g.goalField]
      return { ...g, current, target, percent: goalPercent(current, target, g.direction) }
    })
    .filter((g) => g.target != null)
}

// User-defined goals, each a hand-updated current-vs-target number.
export function customGoalsWithProgress(data) {
  return (data.goals.custom || []).map((g) => ({
    ...g,
    percent: goalPercent(g.current, g.target, g.direction),
  }))
}

// A pacing projection built only from what's actually been logged —
// the rate between last week's average and this week's average — so
// it's arithmetic you can check, not a guess. Needs two full weeks of
// data; below that, projecting is more misleading than useful.
export function projectedPace(dailyLogs, goalWeight) {
  if (goalWeight == null) return { available: false }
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
