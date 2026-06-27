import { useState, useEffect } from 'react'
import RosterScreen from './screens/RosterScreen.jsx'
import RotationScreen from './screens/RotationScreen.jsx'
import RotationPlanScreen from './screens/RotationPlanScreen.jsx'
import CoachScreen from './screens/CoachScreen.jsx'
import SharedRotationScreen from './screens/SharedRotationScreen.jsx'
import { generateRotation } from './utils/generateRotation.js'
import { loadPlayers, savePlayers, loadRotations, saveRotations, saveRotation, deleteRotation } from './utils/storage.js'
import { getShareParam, decodeShareData } from './utils/sharing.js'

export default function App() {
  const [screen, setScreen] = useState('loading')
  const [players, setPlayers] = useState([])
  const [savedRotations, setSavedRotations] = useState([])
  const [rotationStarters, setRotationStarters] = useState([])
  const [rotationBench, setRotationBench] = useState([])
  const [rotationResult, setRotationResult] = useState(null)
  const [activeRotationId, setActiveRotationId] = useState(null)
  const [sharedData, setSharedData] = useState(null)

  useEffect(() => {
    const param = getShareParam()
    if (param) {
      const data = decodeShareData(param)
      if (data) { setSharedData(data); setScreen('shared'); return }
    }

    async function init() {
      // Migrate localStorage data to server if present
      const oldPlayers = localStorage.getItem('bra_players')
      const oldRotations = localStorage.getItem('bra_rotations')
      if (oldPlayers || oldRotations) {
        const [serverPlayers, serverRotations] = await Promise.all([loadPlayers(), loadRotations()])
        const migrations = []
        if (oldPlayers) {
          try {
            const parsed = JSON.parse(oldPlayers)
            if (parsed.length > 0 && serverPlayers.length === 0) {
              migrations.push(savePlayers(parsed))
            }
          } catch {}
        }
        if (oldRotations) {
          try {
            const parsed = JSON.parse(oldRotations)
            if (parsed.length > 0 && serverRotations.length === 0) {
              migrations.push(saveRotations(parsed))
            }
          } catch {}
        }
        await Promise.all(migrations)
        localStorage.removeItem('bra_players')
        localStorage.removeItem('bra_rotations')
      }

      const [p, r] = await Promise.all([loadPlayers(), loadRotations()])
      setPlayers(p)
      setSavedRotations(r)
      setScreen('roster')
    }

    init()
  }, [])

  async function handleSetPlayers(updated) {
    setPlayers(updated)
    await savePlayers(updated)
  }

  function handleGenerateRotation(starters, bench, existingId = null) {
    setRotationStarters(starters)
    setRotationBench(bench)
    setRotationResult(generateRotation(starters, bench))
    setActiveRotationId(existingId)
    setScreen('plan')
  }

  async function handleSaveRotation(name) {
    const rotation = {
      id: activeRotationId || Date.now().toString(),
      name,
      date: new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }),
      starters: rotationStarters,
      bench: rotationBench,
    }
    const updated = await saveRotation(rotation, savedRotations)
    setSavedRotations(updated)
    setActiveRotationId(rotation.id)
  }

  async function handleDeleteRotation(id) {
    const updated = await deleteRotation(id, savedRotations)
    setSavedRotations(updated)
  }

  function handleViewRotation(rotation) {
    handleGenerateRotation(rotation.starters, rotation.bench, rotation.id)
  }

  const activeRotationName = savedRotations.find(r => r.id === activeRotationId)?.name

  if (screen === 'loading') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16 }}>
        <div style={{ fontSize: 48 }}>🏀</div>
        <div style={{ color: '#94a3b8', fontSize: 16 }}>Loading…</div>
      </div>
    )
  }

  return (
    <div>
      {screen === 'shared' && sharedData && (
        <SharedRotationScreen sharedData={sharedData} />
      )}
      {screen === 'roster' && (
        <RosterScreen
          players={players}
          setPlayers={handleSetPlayers}
          savedRotations={savedRotations}
          onDeleteRotation={handleDeleteRotation}
          onViewRotation={handleViewRotation}
          onCreateRotation={() => setScreen('rotation')}
        />
      )}
      {screen === 'rotation' && (
        <RotationScreen
          players={players}
          onBack={() => setScreen('roster')}
          onGenerateRotation={handleGenerateRotation}
        />
      )}
      {screen === 'plan' && rotationResult && (
        <RotationPlanScreen
          starters={rotationStarters}
          bench={rotationBench}
          result={rotationResult}
          activeRotationId={activeRotationId}
          savedRotations={savedRotations}
          onSave={handleSaveRotation}
          onBack={() => setScreen('rotation')}
          onCoachView={() => setScreen('coach')}
        />
      )}
      {screen === 'coach' && rotationResult && (
        <CoachScreen
          starters={rotationStarters}
          bench={rotationBench}
          result={rotationResult}
          rotationName={activeRotationName}
          onBack={() => setScreen('plan')}
        />
      )}
    </div>
  )
}
