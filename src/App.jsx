import { useState, useEffect } from 'react'
import RosterScreen from './screens/RosterScreen.jsx'
import RotationScreen from './screens/RotationScreen.jsx'
import RotationPlanScreen from './screens/RotationPlanScreen.jsx'
import SharedRotationScreen from './screens/SharedRotationScreen.jsx'
import { generateRotation } from './utils/generateRotation.js'
import { loadPlayers, savePlayers, loadRotations, saveRotation, deleteRotation } from './utils/storage.js'
import { getShareParam, decodeShareData } from './utils/sharing.js'

export default function App() {
  const [screen, setScreen] = useState('roster')
  const [players, setPlayers] = useState(() => loadPlayers())
  const [savedRotations, setSavedRotations] = useState(() => loadRotations())
  const [rotationStarters, setRotationStarters] = useState([])
  const [rotationBench, setRotationBench] = useState([])
  const [rotationResult, setRotationResult] = useState(null)
  const [activeRotationId, setActiveRotationId] = useState(null)
  const [sharedData, setSharedData] = useState(null)

  // Check for shared rotation in URL on load
  useEffect(() => {
    const param = getShareParam()
    if (param) {
      const data = decodeShareData(param)
      if (data) {
        setSharedData(data)
        setScreen('shared')
      }
    }
  }, [])

  function handleSetPlayers(updated) {
    setPlayers(updated)
    savePlayers(updated)
  }

  function handleGenerateRotation(starters, bench, existingId = null) {
    setRotationStarters(starters)
    setRotationBench(bench)
    setRotationResult(generateRotation(starters, bench))
    setActiveRotationId(existingId)
    setScreen('plan')
  }

  function handleSaveRotation(name) {
    const rotation = {
      id: activeRotationId || Date.now().toString(),
      name,
      date: new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }),
      starters: rotationStarters,
      bench: rotationBench,
    }
    const updated = saveRotation(rotation)
    setSavedRotations(updated)
    setActiveRotationId(rotation.id)
  }

  function handleDeleteRotation(id) {
    const updated = deleteRotation(id)
    setSavedRotations(updated)
  }

  function handleViewRotation(rotation) {
    handleGenerateRotation(rotation.starters, rotation.bench, rotation.id)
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
        />
      )}
    </div>
  )
}
