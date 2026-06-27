const BASE = '/api'

export async function loadPlayers() {
  try {
    const res = await fetch(`${BASE}/players`)
    return await res.json()
  } catch { return [] }
}

export async function savePlayers(players) {
  await fetch(`${BASE}/players`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(players),
  })
}

export async function loadRotations() {
  try {
    const res = await fetch(`${BASE}/rotations`)
    return await res.json()
  } catch { return [] }
}

export async function saveRotations(rotations) {
  await fetch(`${BASE}/rotations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rotations),
  })
}

export async function saveRotation(rotation, current) {
  const existing = current.findIndex(r => r.id === rotation.id)
  const updated = existing >= 0
    ? current.map(r => r.id === rotation.id ? rotation : r)
    : [rotation, ...current]
  await saveRotations(updated)
  return updated
}

export async function deleteRotation(id, current) {
  const updated = current.filter(r => r.id !== id)
  await saveRotations(updated)
  return updated
}
