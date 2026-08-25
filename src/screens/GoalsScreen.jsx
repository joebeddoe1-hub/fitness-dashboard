import { Card } from '../components/Card'
import { ProgressBar } from '../components/ProgressBar'
import { Sparkline } from '../components/Sparkline'
import {
  weightProgress,
  weeklyAverageWeight,
  weekOverWeekChange,
  weightSeries,
  projectedPace,
} from '../data/calculations'
import { todayString } from '../format'

// Goals answers "am I trending the right way" — everything here is
// about the multi-week direction, on purpose, so a single bad day never
// dominates the screen the way it would if this showed daily weight.
export function GoalsScreen({ data }) {
  const progress = weightProgress(data)
  const weekly = weeklyAverageWeight(data.dailyLogs, todayString())
  const change = weekOverWeekChange(data.dailyLogs)
  const series = weightSeries(data.dailyLogs, 14)
  const pace = projectedPace(data.dailyLogs, data.goals.weightGoal)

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
              <p className="tiny">Week-over-week change needs 7 more days logged.</p>
            )}
          </>
        ) : (
          <p className="muted">
            Weekly average needs {weekly.neededMore} more day{weekly.neededMore === 1 ? '' : 's'} logged
            ({weekly.loggedDays}/7 so far).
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
            Not enough data yet to project a pace — two full weeks of logged weight will unlock this.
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
    </>
  )
}
