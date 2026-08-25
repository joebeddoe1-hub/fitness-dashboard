import { useState } from 'react'
import { Card } from '../components/Card'
import { ProgressBar } from '../components/ProgressBar'
import { Sparkline } from '../components/Sparkline'
import {
  weightProgress,
  weeklyAverageWeight,
  weekOverWeekChange,
  weightSeries,
  projectedPace,
  enabledBuiltInGoals,
  customGoalsWithProgress,
} from '../data/calculations'
import { updateCustomGoal } from '../actions'
import { todayString } from '../format'

// One row for a secondary goal — VO2, a 5km time, or a custom goal.
// These don't have a daily log to trend from, so it's just current vs
// target, with a bar only where a 0-baseline percentage is honest (see
// goalPercent's comment in calculations.js).
function GoalRow({ label, current, target, unit, percent }) {
  return (
    <div className="row-name">
      <div style={{ width: '100%' }}>
        <div className="macro-row">
          <span>{label}</span>
          <span className="muted">
            {current ?? '—'}
            {unit} → {target}
            {unit}
          </span>
        </div>
        {percent !== null && <ProgressBar percent={percent} />}
      </div>
    </div>
  )
}

function CustomGoalRow({ goal, onUpdate }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(String(goal.current))

  if (editing) {
    return (
      <form
        className="row-name"
        onSubmit={(e) => {
          e.preventDefault()
          const parsed = parseFloat(value)
          if (!Number.isNaN(parsed)) onUpdate({ current: parsed })
          setEditing(false)
        }}
      >
        <div style={{ width: '100%' }}>
          <div className="field-label">{goal.label}</div>
          <div className="form-actions">
            <input
              className="input"
              type="number"
              step="any"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
            />
            <button type="submit" className="btn">Save</button>
            <button type="button" className="btn-link" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      </form>
    )
  }

  return (
    <div className="row-name">
      <div style={{ width: '100%' }}>
        <div className="macro-row">
          <span>{goal.label}</span>
          <span className="muted">
            {goal.current}
            {goal.unit} → {goal.target}
            {goal.unit}
          </span>
        </div>
        {goal.percent !== null && <ProgressBar percent={goal.percent} />}
        <button type="button" className="btn-link" onClick={() => setEditing(true)}>
          update
        </button>
      </div>
    </div>
  )
}

// Goals answers "am I trending the right way" — everything here is
// about the multi-week direction, on purpose, so a single bad day never
// dominates the screen the way it would if this showed daily weight.
export function GoalsScreen({ data, onUpdate }) {
  const progress = weightProgress(data)
  const weekly = weeklyAverageWeight(data.dailyLogs, todayString())
  const change = weekOverWeekChange(data.dailyLogs)
  const series = weightSeries(data.dailyLogs, 14)
  const pace = projectedPace(data.dailyLogs, data.goals.weightGoal)
  const otherGoals = enabledBuiltInGoals(data)
  const customGoals = customGoalsWithProgress(data)

  if (!progress) {
    return (
      <Card>
        <div className="card-heading">Weight goal</div>
        <p className="muted">
          Set your current weight and goal weight on the Setup tab to start tracking progress.
        </p>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <div className="card-heading">Weight goal</div>
        <div className="big-number">
          {progress.start} kg → {progress.goal} kg
        </div>
        <p className="muted">{progress.toGo} kg to go</p>
        <ProgressBar percent={progress.percent} />
        <p className="tiny">{progress.percent}% of the way there</p>
      </Card>

      <Card>
        <div className="card-heading">Weekly average</div>
        {weekly.average !== null ? (
          <>
            <div className="big-number">{weekly.average} kg</div>
            {change !== null ? (
              <p className="muted">
                vs last week: {change > 0 ? '+' : ''}
                {change} kg
              </p>
            ) : (
              <p className="tiny">Week-over-week change needs a few more days logged in the last two weeks.</p>
            )}
          </>
        ) : (
          <p className="muted">
            Weekly average needs {weekly.neededMore} more day{weekly.neededMore === 1 ? '' : 's'} logged
            this week ({weekly.loggedDays}/7 so far).
          </p>
        )}
      </Card>

      <Card>
        <div className="card-heading">Last 2 weeks</div>
        <Sparkline points={series} />
      </Card>

      <Card>
        <div className="card-heading">Pace</div>
        {!pace.available && (
          <p className="muted">
            Not enough data yet to project a pace — logging most days for two weeks will unlock this.
          </p>
        )}
        {pace.available && !pace.onTrack && <p className="muted">{pace.message}</p>}
        {pace.available && pace.onTrack && (
          <p className="muted">
            On track for {pace.weeksRemaining} more week{pace.weeksRemaining === 1 ? '' : 's'} at{' '}
            {pace.ratePerMonth} kg/month ({pace.ratePerWeek} kg last week).
          </p>
        )}
      </Card>

      {otherGoals.length > 0 && (
        <Card>
          <div className="card-heading">Other goals</div>
          {otherGoals.map((g) => (
            <GoalRow key={g.id} label={g.label} current={g.current} target={g.target} unit={g.unit} percent={g.percent} />
          ))}
          <p className="tiny">Update these from the Setup tab.</p>
        </Card>
      )}

      {customGoals.length > 0 && (
        <Card>
          <div className="card-heading">Custom goals</div>
          {customGoals.map((g) => (
            <CustomGoalRow
              key={g.id}
              goal={g}
              onUpdate={(patch) => onUpdate(updateCustomGoal(data, g.id, patch))}
            />
          ))}
        </Card>
      )}
    </>
  )
}
