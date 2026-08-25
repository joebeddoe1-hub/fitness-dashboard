import { useRef, useState } from 'react'
import { Card } from '../components/Card'
import { updateProfile, updateGoals, replaceAll, resetAll } from '../actions'
import { exportToFile, importFromFile } from '../data/storage'

function NumberField({ label, value, onChange, optional }) {
  return (
    <div className="field">
      <label className="field-label">
        {label} {optional && <span className="tiny">(optional)</span>}
      </label>
      <input
        className="input"
        type="number"
        step="0.1"
        inputMode="decimal"
        value={value ?? ''}
        onChange={(e) => {
          const raw = e.target.value
          onChange(raw === '' ? null : parseFloat(raw))
        }}
      />
    </div>
  )
}

export function SetupScreen({ data, onUpdate }) {
  const fileInput = useRef(null)
  const [importError, setImportError] = useState(null)

  const setProfile = (patch) => onUpdate(updateProfile(data, patch))
  const setGoals = (patch) => onUpdate(updateGoals(data, patch))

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
        <NumberField label="Current weight (kg)" value={data.profile.currentWeight} onChange={(v) => setProfile({ currentWeight: v })} />
        <NumberField label="VO2 Max" value={data.profile.currentVO2} onChange={(v) => setProfile({ currentVO2: v })} />
        <NumberField label="5km PB (min)" value={data.profile.current5kPB} onChange={(v) => setProfile({ current5kPB: v })} optional />
        <NumberField label="10km PB (min)" value={data.profile.current10kPB} onChange={(v) => setProfile({ current10kPB: v })} optional />
        <NumberField label="Cycling per week (miles)" value={data.profile.currentCyclingPerWeek} onChange={(v) => setProfile({ currentCyclingPerWeek: v })} optional />
      </Card>

      <Card>
        <div className="card-heading">Your goals</div>
        <NumberField label="Weight goal (kg)" value={data.goals.weightGoal} onChange={(v) => setGoals({ weightGoal: v })} />
        <NumberField label="VO2 Max goal" value={data.goals.vo2Goal} onChange={(v) => setGoals({ vo2Goal: v })} />
        <NumberField label="5km goal (min)" value={data.goals.run5kGoal} onChange={(v) => setGoals({ run5kGoal: v })} optional />
        <NumberField label="10km goal (min)" value={data.goals.run10kGoal} onChange={(v) => setGoals({ run10kGoal: v })} optional />
        <NumberField label="Cycling goal (miles/week)" value={data.goals.cyclingGoal} onChange={(v) => setGoals({ cyclingGoal: v })} optional />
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
