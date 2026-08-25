import { Card } from '../components/Card'
import { generateInsights } from '../data/insights'
import { NUTRITION_TARGETS } from '../data/targets'

export function InsightsScreen({ data }) {
  const insights = generateInsights(data, NUTRITION_TARGETS.calories)

  return (
    <Card>
      <div className="card-heading">Patterns</div>
      {insights.length === 0 ? (
        <p className="muted">
          Not enough logged data yet for a pattern to be worth trusting — keep logging
          weight and meals and this fills in.
        </p>
      ) : (
        insights.map((insight) => (
          <p key={insight.id} className={insight.kind === 'warning' ? 'status-warning' : ''}>
            {insight.text}
          </p>
        ))
      )}
    </Card>
  )
}
