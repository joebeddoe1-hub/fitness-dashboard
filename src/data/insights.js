// Pattern detection for the Insights screen.
//
// Rule for everything in this file: only state a pattern when there's
// enough data to support it, and say what it rests on ("across 11
// logged days"). Word findings as descriptions of the log, not
// diagnoses of the person — "your highest-stress days averaged 180kcal
// over" is something the data actually shows; "stress causes you to
// overeat" is a claim ten days of self-logged data can't back up.
import { getMealsForDate, mealTotals, projectedPace } from './calculations'

const MIN_SAMPLE = 3 // fewer data points than this and a pattern is just noise

export function generateInsights(data, targetCalories) {
  const insights = []

  const adherence = calorieAdherenceInsight(data, targetCalories)
  if (adherence) insights.push(adherence)

  const stress = stressOvereatingInsight(data, targetCalories)
  if (stress) insights.push(stress)

  const exercise = exerciseMoodInsight(data)
  if (exercise) insights.push(exercise)

  const pacing = pacingWarning(data)
  if (pacing) insights.push(pacing)

  return insights
}

function calorieAdherenceInsight(data, targetCalories) {
  const daysWithMeals = data.meals.filter((day) => day.meals.length > 0)
  if (daysWithMeals.length < MIN_SAMPLE) return null

  const underTarget = daysWithMeals.filter(
    (day) => mealTotals(day.meals).calories <= targetCalories
  ).length
  const percent = Math.round((underTarget / daysWithMeals.length) * 100)

  return {
    id: 'calorie-adherence',
    kind: 'observation',
    text: `Days at or under your ${targetCalories} kcal target: ${underTarget}/${daysWithMeals.length} (${percent}%), across ${daysWithMeals.length} logged days.`,
  }
}

function stressOvereatingInsight(data, targetCalories) {
  // Pair each day's stress rating with that day's calorie total, where
  // both were actually logged.
  const paired = data.dailyLogs
    .filter((log) => log.stress !== null && log.stress !== undefined)
    .map((log) => {
      const meals = getMealsForDate(data.meals, log.date)
      if (meals.length === 0) return null
      return { stress: log.stress, calories: mealTotals(meals).calories }
    })
    .filter(Boolean)

  const highStress = paired.filter((d) => d.stress > 7)
  if (highStress.length < MIN_SAMPLE) return null

  const avgOverage = Math.round(
    highStress.reduce((sum, d) => sum + (d.calories - targetCalories), 0) / highStress.length
  )

  const direction = avgOverage >= 0 ? 'over' : 'under'
  return {
    id: 'stress-calories',
    kind: 'observation',
    text: `Your ${highStress.length} highest-stress days (stress above 7) averaged ${Math.abs(avgOverage)} kcal ${direction} target, across ${paired.length} days with both stress and meals logged.`,
  }
}

function exerciseMoodInsight(data) {
  // The data model doesn't have a plain "exercised today" flag — this
  // treats a day as an exercise day if cycling miles or a run distance
  // was logged for it. A strength or gym session with none of those
  // fields filled in won't be picked up; see the note in the app README
  // if that's undercounting your training days.
  const withMood = data.dailyLogs.filter((log) => log.mood !== null && log.mood !== undefined)
  const exerciseDays = withMood.filter(
    (log) => log.cyclingMiles != null || log.run5k != null || log.run10k != null
  )
  const restDays = withMood.filter(
    (log) => log.cyclingMiles == null && log.run5k == null && log.run10k == null
  )
  if (exerciseDays.length < MIN_SAMPLE || restDays.length < MIN_SAMPLE) return null

  const avg = (arr) => arr.reduce((sum, l) => sum + l.mood, 0) / arr.length
  const diff = Math.round((avg(exerciseDays) - avg(restDays)) * 10) / 10

  return {
    id: 'exercise-mood',
    kind: 'observation',
    text: `Mood averaged ${diff >= 0 ? '+' : ''}${diff} points on the ${exerciseDays.length} days with cycling or a run logged, versus the ${restDays.length} days without.`,
  }
}

function pacingWarning(data) {
  const pace = projectedPace(data.dailyLogs, data.goals.weightGoal)
  if (!pace.available || pace.onTrack) return null
  return {
    id: 'pacing-warning',
    kind: 'warning',
    text: `${pace.message} If the target is 1.75 kg/month, that's about 0.4 kg/week — worth a look at the last week's logs.`,
  }
}
