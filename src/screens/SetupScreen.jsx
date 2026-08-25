import { useId, useRef, useState } from 'react'
import { Card } from '../components/Card'
import {
  updateProfile,
  updateGoals,
  setGoalEnabled,
  addCustomGoal,
  updateCustomGoal,
  deleteCustomGoal,
  replaceAll,
  resetAll,
} from '../actions'
import { exportToFile, importFromFile } from '../data/storage'

// min/max are sanity bounds, not real limits — they exist to catch an
// obvious typo (1039 instead of 103.9) before it quietly skews a
// weekly average, not to stop anyone hitting a genuine extreme.
function NumberField({ label, value, onChange, optional, min, max }) {
  const id = useId()
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label} {optional && <span className="tiny">(optional)</span>}
      </label>
      <input
        id={id}
        className="input"
        type="number"
        step="any"
        inputMode="decimal"
        min={min}
        max={max}
        value={value ?? ''}
        onChange={(e) => {
          const raw = e.target.value
          onChange(raw === '' ? null : parseFloat(raw))
        }}
      />
    </div>
  )
}

const BUILT_IN_TOGGLES = [
  { id: 'vo2', label: 'VO2 Max' },
  { id: 'run5k', label: '5km time' },
  { id: 'run10k', label: '10km time' },
  { id: 'cycling', label: 'Cycling' },
]

function blankCustomGoal() {
  return { label: '', unit: '', target: '', current: '', direction: 'up' }
}

function CustomGoalForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial)
  const labelId = useId()
  const unitId = useId()
  const currentId = useId()
  const targetId = useId()
  const directionId = useId()
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSave({
          label: form.label.trim() || 'Untitled goal',
          unit: form.unit.trim(),
          current: form.current === '' ? 0 : parseFloat(form.current) || 0,
          target: form.target === '' ? 0 : parseFloat(form.target) || 0,
          direction: form.direction,
        })
      }}
    >
      <div className="field">
        <label className="field-label" htmlFor={labelId}>Goal name</label>
        <input id={labelId} className="input" type="text" placeholder="e.g. Pull-ups" value={form.label} onChange={set('label')} autoFocus />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={unitId}>Unit (optional)</label>
        <input id={unitId} className="input" type="text" placeholder="e.g. reps" value={form.unit} onChange={set('unit')} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={currentId}>Current value</label>
        <input id={currentId} className="input" type="number" step="any" value={form.current} onChange={set('current')} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={targetId}>Target value</label>
        <input id={targetId} className="input" type="number" step="any" value={form.target} onChange={set('target')} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={directionId}>Direction</label>
        <select id={directionId} className="input" value={form.direction} onChange={set('direction')}>
          <option value="up">Higher is better (e.g. reps, miles)</option>
          <option value="down">Lower is better (e.g. a time)</option>
        </select>
      </div>
      <div className="form-actions">
        <button type="submit" className="btn">Save</button>
        <button type="button" className="btn-link" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export function SetupScreen({ data, onUpdate }) {
  const fileInput = useRef(null)
  const [importError, setImportError] = useState(null)
  const [editingCustomId, setEditingCustomId] = useState(null) // null closed, 'new' = adding, else goal id

  const setProfile = (patch) => onUpdate(updateProfile(data, patch))
  const setGoals = (patch) => onUpdate(updateGoals(data, patch))
  const enabled = data.goals.enabled || {}
  const customGoals = data.goals.custom || []

  async function handleImportFile(e) {
    const file = e.target.files[0]
    e.target.value = '' // reset so picking the same file again still fires onChange
    if (!file) return
    try {
      const imported = await importFromFile(file)
      onUpdate(replaceAll(imported))
      setImportError(null)
    } catch (err) {
      setImportError(err.message)
    }
  }

  function handleClearAll() {
    if (window.confirm('This will delete all logged data. Continue?')) {
      onUpdate(resetAll())
    }
  }

  return (
    <>
      <Card>
        <div className="card-heading">Your stats</div>
        <NumberField label="Current weight (kg)" value={data.profile.currentWeight} onChange={(v) => setProfile({ currentWeight: v })} min="20" max="400" />
        <NumberField label="VO2 Max" value={data.profile.currentVO2} onChange={(v) => setProfile({ currentVO2: v })} min="0" max="100" />
        <NumberField label="5km PB (min)" value={data.profile.current5kPB} onChange={(v) => setProfile({ current5kPB: v })} optional min="0" max="500" />
        <NumberField label="10km PB (min)" value={data.profile.current10kPB} onChange={(v) => setProfile({ current10kPB: v })} optional min="0" max="500" />
        <NumberField label="Cycling per week (miles)" value={data.profile.currentCyclingPerWeek} onChange={(v) => setProfile({ currentCyclingPerWeek: v })} optional min="0" max="2000" />
      </Card>

      <Card>
        <div className="card-heading">Your goals</div>
        <NumberField label="Weight goal (kg)" value={data.goals.weightGoal} onChange={(v) => setGoals({ weightGoal: v })} min="20" max="400" />

        {BUILT_IN_TOGGLES.map((toggle) => {
          const fieldMap = { vo2: 'vo2Goal', run5k: 'run5kGoal', run10k: 'run10kGoal', cycling: 'cyclingGoal' }
          const goalField = fieldMap[toggle.id]
          const isEnabled = enabled[toggle.id] !== false
          const checkboxId = `goal-toggle-${toggle.id}`
          return (
            <div key={toggle.id} className="field">
              <label className="field-label" htmlFor={checkboxId} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  id={checkboxId}
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => onUpdate(setGoalEnabled(data, toggle.id, e.target.checked))}
                />
                Track {toggle.label}
              </label>
              {isEnabled && (
                <NumberField
                  label={`${toggle.label} goal`}
                  value={data.goals[goalField]}
                  onChange={(v) => setGoals({ [goalField]: v })}
                  optional
                  min="0"
                  max="2000"
                />
              )}
            </div>
          )
        })}
      </Card>

      <Card>
        <div className="card-heading">Custom goals</div>
        <p className="tiny">
          Anything not covered above — track your own number against your own target.
        </p>

        {customGoals.map((goal) =>
          editingCustomId === goal.id ? (
            <CustomGoalForm
              key={goal.id}
              initial={{ ...goal, current: String(goal.current), target: String(goal.target) }}
              onSave={(patch) => {
                onUpdate(updateCustomGoal(data, goal.id, patch))
                setEditingCustomId(null)
              }}
              onCancel={() => setEditingCustomId(null)}
            />
          ) : (
            <div className="row-name" key={goal.id}>
              <div>
                <strong>{goal.label}</strong>
                <div className="tiny">
                  {goal.current}
                  {goal.unit} → {goal.target}
                  {goal.unit}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                <button type="button" className="btn-link" onClick={() => setEditingCustomId(goal.id)}>
                  edit
                </button>
                <button
                  type="button"
                  className="btn-link danger"
                  onClick={() => onUpdate(deleteCustomGoal(data, goal.id))}
                >
                  delete
                </button>
              </div>
            </div>
          )
        )}

        {editingCustomId === 'new' ? (
          <CustomGoalForm
            initial={blankCustomGoal()}
            onSave={(goal) => {
              onUpdate(addCustomGoal(data, goal))
              setEditingCustomId(null)
            }}
            onCancel={() => setEditingCustomId(null)}
          />
        ) : (
          <button type="button" className="btn btn-wide" style={{ marginTop: 'var(--gap)' }} onClick={() => setEditingCustomId('new')}>
            + Add a custom goal
          </button>
        )}
      </Card>

      <Card>
        <div className="card-heading">Your data</div>
        <p className="tiny">
          Everything is stored only in this browser. Export a backup now and then —
          clearing site data or switching devices wipes it otherwise.
        </p>
        <div className="form-actions">
          <button type="button" className="btn" onClick={() => exportToFile(data)}>
            Export data
          </button>
          <button type="button" className="btn" onClick={() => fileInput.current.click()}>
            Import data
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={handleImportFile}
        />
        {importError && <p className="status-danger tiny">{importError}</p>}
        <hr className="divider" />
        <button type="button" className="btn-link danger" onClick={handleClearAll}>
          Clear all data
        </button>
      </Card>
    </>
  )
}
