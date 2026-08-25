import { useState } from 'react'
import { Card } from '../components/Card'
import { getLogForDate, getMealsForDate, mealTotals, caloriesRemaining } from '../data/calculations'
import { logDailyFields } from '../actions'
import { NUTRITION_TARGETS } from '../data/targets'
import { todayString, daysAgoString, round1 } from '../format'

// Today answers "what do I need to do right now" — it's a status report,
// not a data-entry screen. The actual meal form lives on Nutrition; this
// screen just says how much room is left and links there in one tap.
export function TodayScreen({ data, onUpdate, onNavigate }) {
  const today = todayString()
  const todayLog = getLogForDate(data.dailyLogs, today)
  const yesterdayLog = getLogForDate(data.dailyLogs, daysAgoString(1))
  const todayMeals = getMealsForDate(data.meals, today)
  const totals = mealTotals(todayMeals)
  const remaining = caloriesRemaining(totals.calories, NUTRITION_TARGETS.calories)

  const [weightInput, setWeightInput] = useState(
    todayLog?.weight != null ? String(todayLog.weight) : ''
  )

  function saveWeight(e) {
    e.preventDefault()
    const value = parseFloat(weightInput)
    if (Number.isNaN(value)) return
    onUpdate(logDailyFields(data, today, { weight: value }))
  }

  const weightLogged = todayLog?.weight != null
  const trend =
    weightLogged && yesterdayLog?.weight != null
      ? round1(todayLog.weight - yesterdayLog.weight)
      : null

  return (
    <>
      <Card>
        <div className="card-heading">Weight</div>
        {weightLogged ? (
          <>
            <div className="big-number">{todayLog.weight} kg</div>
            {trend !== null && (
              <div className="muted">
                vs yesterday: {trend > 0 ? '+' : ''}
                {trend} kg
              </div>
            )}
            <button type="button" className="btn-link" onClick={() => setWeightInput(String(todayLog.weight))}>
              change today's weight
            </button>
            {weightInput !== String(todayLog.weight) && (
              <form onSubmit={saveWeight} className="form-actions">
                <input
                  className="input"
                  type="number"
                  step="0.1"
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
            <p className="muted">No weight logged yet today.</p>
            <div className="form-actions">
              <input
                className="input"
                type="number"
                step="0.1"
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
        {todayMeals.length === 0 ? (
          <p className="muted">
            Nothing logged yet — {NUTRITION_TARGETS.calories} kcal available today.
          </p>
        ) : (
          <div className="big-number">
            {remaining >= 0 ? `${Math.round(remaining)} left` : `${Math.round(-remaining)} over`}
          </div>
        )}
        <p className="tiny">
          {Math.round(totals.calories)} of {NUTRITION_TARGETS.calories} kcal logged today
        </p>
        <button type="button" className="btn btn-wide" onClick={() => onNavigate('nutrition')}>
          Log a meal
        </button>
      </Card>
    </>
  )
}
