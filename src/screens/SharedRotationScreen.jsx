import { useMemo } from 'react'
import { generateRotation } from '../utils/generateRotation.js'
import RotationPlanScreen from './RotationPlanScreen.jsx'

export default function SharedRotationScreen({ sharedData }) {
  const { players, starterIds, benchIds, name, date } = sharedData
  const starters = players.filter(p => starterIds.includes(p.id))
  const bench = players.filter(p => benchIds.includes(p.id))

  const result = useMemo(() => generateRotation(starters, bench), [])

  return (
    <RotationPlanScreen
      starters={starters}
      bench={bench}
      result={result}
      sharedMeta={{ name, date }}
      readOnly
      onBack={null}
    />
  )
}
