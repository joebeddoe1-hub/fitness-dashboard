// The only file in the app that talks to localStorage.
//
// Screens never import from here directly — they call functions on the
// data object that App.jsx passes down. That's what makes the "could I
// swap localStorage for a real database?" test pass: only this file and
// App.jsx would need to change, no screen would notice.
import { defaultData } from './defaultData'
import { todayString } from '../format'

const STORAGE_KEY = 'fitness-dashboard-data'

// Reads the saved data back out, or hands back a fresh default shape if
// there's nothing saved yet, or if what's saved is corrupted. A broken
// localStorage blob (partial write, manual edit, browser bug) should
// never crash the app on load — worst case you start from defaults.
export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultData()
    const parsed = JSON.parse(raw)
    // Merge over the defaults so a saved blob from an older version of
    // the app (missing a field added later) still has every key the
    // rest of the app expects to find.
    return {
      ...defaultData(),
      ...parsed,
      profile: { ...defaultData().profile, ...parsed.profile },
      goals: { ...defaultData().goals, ...parsed.goals },
      dailyLogs: Array.isArray(parsed.dailyLogs) ? parsed.dailyLogs : [],
      meals: Array.isArray(parsed.meals) ? parsed.meals : [],
    }
  } catch {
    return defaultData()
  }
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

// Export: hand the whole data object back as a downloadable JSON file.
// This matters more than it would for a normal app, because this app's
// only copy of your data lives in one browser's localStorage — clearing
// site data (or switching phones) wipes it. The JSON file is your backup.
export function exportToFile(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const date = todayString()
  a.href = url
  a.download = `fitness-dashboard-${date}.json`
  a.click()
  URL.revokeObjectURL(url)
}

// Import: reads a File object (from an <input type="file">), parses it,
// and resolves with a full data object merged over the defaults — same
// defensive merge as loadData, so an import from an older export still
// works.
export function importFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result)
        resolve({
          ...defaultData(),
          ...parsed,
          profile: { ...defaultData().profile, ...parsed.profile },
          goals: { ...defaultData().goals, ...parsed.goals },
          dailyLogs: Array.isArray(parsed.dailyLogs) ? parsed.dailyLogs : [],
          meals: Array.isArray(parsed.meals) ? parsed.meals : [],
        })
      } catch {
        reject(new Error('That file is not a valid fitness dashboard export.'))
      }
    }
    reader.onerror = () => reject(new Error('Could not read that file.'))
    reader.readAsText(file)
  })
}

export { defaultData }
