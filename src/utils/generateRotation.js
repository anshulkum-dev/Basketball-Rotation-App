const GAME_DURATION = 40
const HALF_DURATION = 20

function parseHeightInches(str) {
  if (!str) return 0
  const feetInches = str.match(/(\d+)['\s\-ft]+(\d+)/)
  if (feetInches) return parseInt(feetInches[1]) * 12 + parseInt(feetInches[2])
  const inchesOnly = str.match(/^(\d+)"?$/)
  if (inchesOnly) return parseInt(inchesOnly[1])
  return 0
}

export function identifyTallPlayers(allPlayers) {
  const withHeight = allPlayers.map(p => ({ ...p, inches: parseHeightInches(p.height) }))
  const sorted = [...withHeight].sort((a, b) => b.inches - a.inches)
  // Top third by height are "tall", minimum 1
  const tallCount = Math.max(1, Math.ceil(allPlayers.length / 3))
  const tallThreshold = sorted[tallCount - 1]?.inches || 0
  return allPlayers
    .filter(p => parseHeightInches(p.height) >= tallThreshold && tallThreshold > 0)
    .map(p => p.id)
}

function hasTall(players, tallIds) {
  return players.some(p => tallIds.includes(p.id))
}

function pickGoingOut(onCourt, count, comingIn, tallIds, minutesPlayed) {
  // Sort by most minutes played — those go out first
  const sorted = [...onCourt].sort((a, b) => minutesPlayed[b.id] - minutesPlayed[a.id])
  const goingOut = []

  for (const p of sorted) {
    if (goingOut.length >= count) break
    const afterCourt = [
      ...onCourt.filter(x => x.id !== p.id && !goingOut.find(g => g.id === x.id)),
      ...comingIn,
    ]
    if (hasTall(afterCourt, tallIds) || !hasTall(onCourt, tallIds)) {
      goingOut.push(p)
    }
  }

  // Fallback: if tall constraint blocked us, pick non-tall players
  if (goingOut.length < count) {
    for (const p of sorted) {
      if (goingOut.length >= count) break
      if (!goingOut.find(g => g.id === p.id) && !tallIds.includes(p.id)) {
        goingOut.push(p)
      }
    }
  }

  return goingOut
}

function generateHalf(starters, bench, tallIds, intervalMins, swapCount, halfOffset, minutesPlayed) {
  const segments = []
  let onCourt = [...starters]
  let offCourt = [...bench]

  let t = halfOffset
  const halfEnd = halfOffset + HALF_DURATION

  while (t < halfEnd) {
    const end = Math.min(t + intervalMins, halfEnd)
    const duration = end - t

    // Determine subs for NEXT interval (shown at end of this segment)
    const isLastSegment = end >= halfEnd
    let subsIn = []
    let subsOut = []

    if (!isLastSegment) {
      const sortedOff = [...offCourt].sort((a, b) => minutesPlayed[a.id] - minutesPlayed[b.id])
      const comingIn = sortedOff.slice(0, swapCount)
      const goingOut = pickGoingOut(onCourt, comingIn.length, comingIn, tallIds, minutesPlayed)
      subsIn = comingIn
      subsOut = goingOut
    }

    segments.push({
      startTime: t,
      endTime: end,
      half: halfOffset === 0 ? 1 : 2,
      onCourt: [...onCourt],
      subsIn,
      subsOut,
    })

    // Update minutes for this interval
    onCourt.forEach(p => { minutesPlayed[p.id] += duration })

    // Apply subs
    if (subsIn.length) {
      onCourt = [...onCourt.filter(p => !subsOut.find(g => g.id === p.id)), ...subsIn]
      offCourt = [...offCourt.filter(p => !subsIn.find(c => c.id === p.id)), ...subsOut]
    }

    t = end
  }

  return segments
}

export function generateRotation(starters, bench) {
  const allPlayers = [...starters, ...bench]
  const n = allPlayers.length
  const intervalMins = n >= 9 ? 3 : 4
  const swapCount = n >= 9 ? 2 : bench.length

  const tallIds = identifyTallPlayers(allPlayers)
  const minutesPlayed = {}
  allPlayers.forEach(p => { minutesPlayed[p.id] = 0 })

  const half1 = generateHalf(starters, bench, tallIds, intervalMins, swapCount, 0, minutesPlayed)
  // 2nd half resets to starters
  const half2Bench = allPlayers.filter(p => !starters.find(s => s.id === p.id))
  const half2 = generateHalf(starters, half2Bench, tallIds, intervalMins, swapCount, HALF_DURATION, minutesPlayed)

  return {
    segments: [...half1, ...half2],
    minutesPlayed,
    tallIds,
    intervalMins,
    swapCount,
  }
}
