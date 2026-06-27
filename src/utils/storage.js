const PLAYERS_KEY = 'bra_players'
const ROTATIONS_KEY = 'bra_rotations'

export function loadPlayers() {
  try {
    return JSON.parse(localStorage.getItem(PLAYERS_KEY)) || []
  } catch { return [] }
}

export function savePlayers(players) {
  localStorage.setItem(PLAYERS_KEY, JSON.stringify(players))
}

export function loadRotations() {
  try {
    return JSON.parse(localStorage.getItem(ROTATIONS_KEY)) || []
  } catch { return [] }
}

export function saveRotation(rotation) {
  const rotations = loadRotations()
  const existing = rotations.findIndex(r => r.id === rotation.id)
  if (existing >= 0) {
    rotations[existing] = rotation
  } else {
    rotations.unshift(rotation)
  }
  localStorage.setItem(ROTATIONS_KEY, JSON.stringify(rotations))
  return rotations
}

export function deleteRotation(id) {
  const rotations = loadRotations().filter(r => r.id !== id)
  localStorage.setItem(ROTATIONS_KEY, JSON.stringify(rotations))
  return rotations
}
