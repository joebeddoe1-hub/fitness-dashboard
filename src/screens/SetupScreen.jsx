import { useId, useRef, useState } from 'react'
import { Card } from '../components/Card'
import {
  updateProfile,
  updateGoals,
  addCustomGoal,
  updateCustomGoal,
  deleteCustomGoal,
  replaceAll,
  resetAll,
} from '../actions'
import { exportToFile, importFromFile } from '../data/storage'
import { GOAL_PRESETS } from '../data/goalPresets'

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

function blankCustomGoal(preset) {
  return {
    label: preset?.label ?? '',
    unit: preset?.unit ?? '',
    target: '',
    current: '',
    direction: preset?.direction ?? 'up',
  }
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
  const [newGoalDraft, setNewGoalDraft] = useState(blankCustomGoal())

  const setProfile = (patch) => onUpdate(updateProfile(data, patch))
  const setGoals = (patch) => onUpdate(updateGoals(data, patch))
  const customGoals = data.goals.custom || []

  function startNewGoal(preset) {
    setNewGoalDraft(blankCustomGoal(preset))
    setEditingCustomId('new')
  }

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
      </Card>

      <Card>
        <div className="card-heading">Weight goal</div>
        <NumberField label="Weight goal (kg)" value={data.goals.weightGoal} onChange={(v) => setGoals({ weightGoal: v })} min="20" max="400" />
      </Card>

      <Card>
        <div className="card-heading">Other goals</div>
        <p className="tiny">
          Weight is the only goal built into the app — everything else is yours to define.
          Start from a common one or write your own.
        </p>

        {editingCustomId !== 'new' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: 'var(--gap)' }}>
            {GOAL_PRESETS.map((preset) => (
              <button key={preset.label} type="button" className="btn-link" onClick={() => startNewGoal(preset)}>
                + {preset.label}
              </button>
            ))}
          </div>
        )}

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
            initial={newGoalDraft}
            onSave={(goal) => {
              onUpdate(addCustomGoal(data, goal))
              setEditingCustomId(null)
            }}
            onCancel={() => setEditingCustomId(null)}
          />
        ) : (
          <button type="button" className="btn btn-wide" onClick={() => startNewGoal()}>
            + Add a goal from scratch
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
