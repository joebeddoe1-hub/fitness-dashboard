import { useState } from 'react'
import { Card } from '../components/Card'
import { DateNav } from '../components/DateNav'
import { getLogForDate, getMealsForDate, mealTotals, caloriesRemaining } from '../data/calculations'
import { logDailyFields } from '../actions'
import { NUTRITION_TARGETS } from '../data/targets'
import { todayString, formatLocalDate, round1 } from '../format'

function dayBefore(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() - 1)
  return formatLocalDate(d)
}

// Today answers "what do I need to do right now" — it's a status report,
// not a data-entry screen. The actual meal form lives on Nutrition; this
// screen just says how much room is left and links there in one tap.
// The date nav exists for backfilling — forgetting to weigh in, or
// logging dinner the next morning — not for browsing history.
export function TodayScreen({ data, onUpdate, onNavigate }) {
  const [date, setDate] = useState(todayString())
  const isToday = date === todayString()
  const log = getLogForDate(data.dailyLogs, date)
  const previousLog = getLogForDate(data.dailyLogs, dayBefore(date))
  const dayMeals = getMealsForDate(data.meals, date)
  const totals = mealTotals(dayMeals)
  const remaining = caloriesRemaining(totals.calories, NUTRITION_TARGETS.calories)

  const [weightInput, setWeightInput] = useState(log?.weight != null ? String(log.weight) : '')

  function saveWeight(e) {
    e.preventDefault()
    const value = parseFloat(weightInput)
    if (Number.isNaN(value) || value < 20 || value > 400) return
    onUpdate(logDailyFields(data, date, { weight: value }))
  }

  const weightLogged = log?.weight != null
  const trend =
    weightLogged && previousLog?.weight != null ? round1(log.weight - previousLog.weight) : null

  return (
    <>
      <DateNav
        date={date}
        onChange={(next) => {
          setDate(next)
          const nextLog = getLogForDate(data.dailyLogs, next)
          setWeightInput(nextLog?.weight != null ? String(nextLog.weight) : '')
        }}
      />

      <Card>
        <div className="card-heading">Weight</div>
        {weightLogged ? (
          <>
            <div className="big-number">{log.weight} kg</div>
            {trend !== null && (
              <div className="muted">
                vs previous day: {trend > 0 ? '+' : ''}
                {trend} kg
              </div>
            )}
            <button type="button" className="btn-link" onClick={() => setWeightInput(String(log.weight))}>
              change this day's weight
            </button>
            {weightInput !== String(log.weight) && (
              <form onSubmit={saveWeight} className="form-actions">
                <input
                  className="input"
                  type="number"
                  step="any"
                  min="20"
                  max="400"
                  inputMode="decimal"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                />
                <button type="submit" className="btn">Save</button>
              </form>
            )}
          </>
        ) : (
          <form onSubmit={saveWeight}>
            <p className="muted">
              No weight logged for {isToday ? 'today' : 'this day'}.
            </p>
            <div className="form-actions">
              <input
                className="input"
                type="number"
                step="any"
                min="20"
                max="400"
                inputMode="decimal"
                placeholder="kg"
                autoFocus
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
              />
              <button type="submit" className="btn">Log</button>
            </div>
          </form>
        )}
      </Card>

      <Card>
        <div className="card-heading">Calories</div>
        {dayMeals.length === 0 ? (
          <p className="muted">
            Nothing logged yet — {NUTRITION_TARGETS.calories} kcal available {isToday ? 'today' : 'this day'}.
          </p>
        ) : (
          <div className="big-number">
            {remaining >= 0 ? `${Math.round(remaining)} left` : `${Math.round(-remaining)} over`}
          </div>
        )}
        <p className="tiny">
          {Math.round(totals.calories)} of {NUTRITION_TARGETS.calories} kcal logged
        </p>
        <button type="button" className="btn btn-wide" onClick={() => onNavigate('nutrition')}>
          Log a meal
        </button>
      </Card>
    </>
  )
}
