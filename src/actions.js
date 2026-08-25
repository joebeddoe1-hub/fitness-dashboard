// Every write to the data lives here, one function per kind of change.
// Each one takes the current data and returns a brand new object rather
// than mutating the one it was given — React only re-renders when it
// sees a new object reference, and keeping every write in one file
// means there's exactly one place to check when something saves wrong.
import { defaultData } from './data/defaultData'

function findLogIndex(dailyLogs, date) {
  return dailyLogs.findIndex((log) => log.date === date)
}

function blankLog(date) {
  return {
    date,
    weight: null,
    cyclingMiles: null,
    vo2: null,
    run5k: null,
    run10k: null,
    mood: null,
    energy: null,
    stress: null,
    motivation: null,
    cravings: null,
    notes: '',
  }
}

// Merges `patch` into the log entry for `date`, creating that day's
// entry first if it doesn't exist yet. Used for weight, mood, cycling
// miles — anything that lives on dailyLogs.
export function logDailyFields(data, date, patch) {
  const dailyLogs = [...data.dailyLogs]
  const index = findLogIndex(dailyLogs, date)
  if (index === -1) {
    dailyLogs.push({ ...blankLog(date), ...patch })
  } else {
    dailyLogs[index] = { ...dailyLogs[index], ...patch }
  }
  return { ...data, dailyLogs }
}

export function updateProfile(data, patch) {
  return { ...data, profile: { ...data.profile, ...patch } }
}

export function updateGoals(data, patch) {
  return { ...data, goals: { ...data.goals, ...patch } }
}

export function setGoalEnabled(data, goalId, enabled) {
  return {
    ...data,
    goals: { ...data.goals, enabled: { ...data.goals.enabled, [goalId]: enabled } },
  }
}

function makeCustomGoalId() {
  return `custom-${Date.now()}-${Math.floor(Math.random() * 10000)}`
}

export function addCustomGoal(data, goal) {
  const custom = [...(data.goals.custom || []), { ...goal, id: makeCustomGoalId() }]
  return { ...data, goals: { ...data.goals, custom } }
}

export function updateCustomGoal(data, goalId, patch) {
  const custom = (data.goals.custom || []).map((g) => (g.id === goalId ? { ...g, ...patch } : g))
  return { ...data, goals: { ...data.goals, custom } }
}

export function deleteCustomGoal(data, goalId) {
  const custom = (data.goals.custom || []).filter((g) => g.id !== goalId)
  return { ...data, goals: { ...data.goals, custom } }
}

function findMealDayIndex(meals, date) {
  return meals.findIndex((day) => day.date === date)
}

export function addMeal(data, date, meal) {
  const meals = [...data.meals]
  const index = findMealDayIndex(meals, date)
  if (index === -1) {
    meals.push({ date, meals: [meal] })
  } else {
    meals[index] = { ...meals[index], meals: [...meals[index].meals, meal] }
  }
  return { ...data, meals }
}

export function updateMeal(data, date, mealIndex, meal) {
  const meals = [...data.meals]
  const dayIndex = findMealDayIndex(meals, date)
  if (dayIndex === -1) return data
  const dayMeals = [...meals[dayIndex].meals]
  dayMeals[mealIndex] = meal
  meals[dayIndex] = { ...meals[dayIndex], meals: dayMeals }
  return { ...data, meals }
}

export function deleteMeal(data, date, mealIndex) {
  const meals = [...data.meals]
  const dayIndex = findMealDayIndex(meals, date)
  if (dayIndex === -1) return data
  const dayMeals = meals[dayIndex].meals.filter((_, i) => i !== mealIndex)
  meals[dayIndex] = { ...meals[dayIndex], meals: dayMeals }
  return { ...data, meals }
}

export function replaceAll(newData) {
  return newData
}

export function resetAll() {
  return defaultData()
}
