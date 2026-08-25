import { useEffect, useState } from 'react'
import { TopBar } from './components/TopBar'
import { TabBar } from './components/TabBar'
import { loadData, saveData } from './data/storage'
import { TodayScreen } from './screens/TodayScreen'
import { GoalsScreen } from './screens/GoalsScreen'
import { NutritionScreen } from './screens/NutritionScreen'
import { InsightsScreen } from './screens/InsightsScreen'
import { SetupScreen } from './screens/SetupScreen'

const TITLES = {
  today: 'Today',
  goals: 'Goals',
  nutrition: 'Nutrition',
  insights: 'Insights',
  setup: 'Setup',
}

function App() {
  const [tab, setTab] = useState('today')
  // Loaded once, lazily, so the very first render already has whatever
  // was saved last time instead of flashing empty defaults first.
  const [data, setData] = useState(() => loadData())

  // Every time `data` changes — from any screen, via any action — write
  // it to localStorage. This is the only place a save happens, which is
  // what keeps every screen ignorant of localStorage entirely; they just
  // call setData with a new object.
  useEffect(() => {
    saveData(data)
  }, [data])

  return (
    <div className="app-shell">
      <TopBar title={TITLES[tab]} />
      <div className="content">
        {tab === 'today' && <TodayScreen data={data} onUpdate={setData} onNavigate={setTab} />}
        {tab === 'goals' && <GoalsScreen data={data} onUpdate={setData} />}
        {tab === 'nutrition' && <NutritionScreen data={data} onUpdate={setData} />}
        {tab === 'insights' && <InsightsScreen data={data} />}
        {tab === 'setup' && <SetupScreen data={data} onUpdate={setData} />}
      </div>
      <TabBar active={tab} onChange={setTab} />
    </div>
  )
}

export default App
