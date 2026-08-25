import { useId, useState } from 'react'
import { Card } from '../components/Card'
import { DateNav } from '../components/DateNav'
import { getMealsForDate, mealTotals, calorieStatus, macroStatus, caloriesRemaining } from '../data/calculations'
import { addMeal, updateMeal, deleteMeal } from '../actions'
import { NUTRITION_TARGETS } from '../data/targets'
import { todayString } from '../format'

function currentTime() {
  return new Date().toTimeString().slice(0, 5) // 'HH:MM'
}

function blankMeal() {
  return { time: currentTime(), name: '', calories: '', protein: '', carbs: '', fat: '' }
}

// Turns the form's text-input strings into the numbers the data model
// expects. A blank macro field means "didn't log it", not zero, but for
// a single meal row 0 and "not logged" behave the same in a sum — so
// blank just becomes 0 here rather than null, which keeps mealTotals
// simple (see the comment in calculations.js for why dailyLogs is
// stricter about this). Values are also capped at a generous ceiling —
// not a real limit, just enough to catch a stray extra digit.
function mealFromForm(form) {
  const num = (v, cap) => (v === '' ? 0 : Math.min(cap, Math.max(0, parseFloat(v) || 0)))
  return {
    time: form.time || currentTime(),
    name: form.name.trim() || 'Untitled meal',
    calories: num(form.calories, 10000),
    protein: num(form.protein, 500),
    carbs: num(form.carbs, 500),
    fat: num(form.fat, 500),
  }
}

function MealForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial)
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })
  const timeId = useId()
  const nameId = useId()
  const calId = useId()
  const proteinId = useId()
  const carbsId = useId()
  const fatId = useId()

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSave(mealFromForm(form))
      }}
    >
      <div className="field">
        <label className="field-label" htmlFor={timeId}>Time</label>
        <input id={timeId} className="input" type="time" value={form.time} onChange={set('time')} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={nameId}>Meal</label>
        <input
          id={nameId}
          className="input"
          type="text"
          placeholder="e.g. Rice Noodle Bowl"
          value={form.name}
          onChange={set('name')}
          autoFocus
        />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={calId}>Calories</label>
        <input id={calId} className="input" type="number" inputMode="numeric" min="0" max="10000" step="any" value={form.calories} onChange={set('calories')} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={proteinId}>Protein (g)</label>
        <input id={proteinId} className="input" type="number" inputMode="decimal" min="0" max="500" step="any" value={form.protein} onChange={set('protein')} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={carbsId}>Carbs (g)</label>
        <input id={carbsId} className="input" type="number" inputMode="decimal" min="0" max="500" step="any" value={form.carbs} onChange={set('carbs')} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={fatId}>Fat (g)</label>
        <input id={fatId} className="input" type="number" inputMode="decimal" min="0" max="500" step="any" value={form.fat} onChange={set('fat')} />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn">Save</button>
        <button type="button" className="btn-link" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

function MacroLine({ label, actual, min, max }) {
  const status = macroStatus(actual, min, max)
  return (
    <div className="macro-row">
      <span>{label}</span>
      <span className={`status-${status}`}>
        {Math.round(actual)}g / {min}-{max}g
      </span>
    </div>
  )
}

export function NutritionScreen({ data, onUpdate }) {
  const [date, setDate] = useState(todayString())
  const isToday = date === todayString()
  const meals = getMealsForDate(data.meals, date)
  const totals = mealTotals(meals)
  const [editingIndex, setEditingIndex] = useState(null) // null = closed, -1 = adding, n = editing row n
  const remaining = caloriesRemaining(totals.calories, NUTRITION_TARGETS.calories)
  const calStatus = calorieStatus(totals.calories, NUTRITION_TARGETS.calories)

  function saveNew(meal) {
    onUpdate(addMeal(data, date, meal))
    setEditingIndex(null)
  }

  function saveEdit(index, meal) {
    onUpdate(updateMeal(data, date, index, meal))
    setEditingIndex(null)
  }

  function remove(index) {
    const meal = meals[index]
    if (window.confirm(`Delete "${meal.name}"?`)) {
      onUpdate(deleteMeal(data, date, index))
    }
  }

  return (
    <>
      <DateNav
        date={date}
        onChange={(next) => {
          setDate(next)
          setEditingIndex(null)
        }}
      />

      <Card>
        <div className="card-heading">{isToday ? "Today's meals" : 'Meals'}</div>

        {meals.length === 0 && editingIndex !== -1 && (
          <p className="muted">Nothing logged yet {isToday ? 'today' : 'for this day'}.</p>
        )}

        {meals.map((meal, index) =>
          editingIndex === index ? (
            <MealForm
              key={index}
              initial={{ ...meal, calories: String(meal.calories), protein: String(meal.protein), carbs: String(meal.carbs), fat: String(meal.fat) }}
              onSave={(m) => saveEdit(index, m)}
              onCancel={() => setEditingIndex(null)}
            />
          ) : (
            <div className="row-name" key={index}>
              <div>
                <div>
                  <strong>{meal.name}</strong> <span className="tiny">{meal.time}</span>
                </div>
                <div className="tiny">
                  {Math.round(meal.calories)} kcal · P{meal.protein}g C{meal.carbs}g F{meal.fat}g
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                <button type="button" className="btn-link" onClick={() => setEditingIndex(index)}>
                  edit
                </button>
                <button type="button" className="btn-link danger" onClick={() => remove(index)}>
                  delete
                </button>
              </div>
            </div>
          )
        )}

        {editingIndex === -1 ? (
          <MealForm initial={blankMeal()} onSave={saveNew} onCancel={() => setEditingIndex(null)} />
        ) : (
          <button type="button" className="btn btn-wide" style={{ marginTop: 'var(--gap)' }} onClick={() => setEditingIndex(-1)}>
            + Add a meal
          </button>
        )}
      </Card>

      <Card>
        <div className="card-heading">{isToday ? "Today's totals" : 'Daily totals'}</div>
        <div className="macro-row">
          <span>Calories</span>
          <span className={`status-${calStatus}`}>
            {Math.round(totals.calories)} / {NUTRITION_TARGETS.calories}
          </span>
        </div>
        <p className="tiny">
          {remaining >= 0 ? `${Math.round(remaining)} kcal left` : `${Math.round(-remaining)} kcal over`}
        </p>
        <hr className="divider" />
        <MacroLine label="Protein" actual={totals.protein} min={NUTRITION_TARGETS.protein.min} max={NUTRITION_TARGETS.protein.max} />
        <MacroLine label="Carbs" actual={totals.carbs} min={NUTRITION_TARGETS.carbs.min} max={NUTRITION_TARGETS.carbs.max} />
        <MacroLine label="Fat" actual={totals.fat} min={NUTRITION_TARGETS.fat.min} max={NUTRITION_TARGETS.fat.max} />
      </Card>
    </>
  )
}
