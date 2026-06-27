const HALF_DURATION = 20

function getLimits(n) {
  if (n >= 9) return { intervalMins: 3, swapCount: 2, maxCourt: 8, maxBench: 6 }
  const benchSize = n - 5
  if (benchSize <= 0) return { intervalMins: 4, swapCount: 0, maxCourt: null, maxBench: null }
  // Bench limit: always 1 interval (4 mins) — player must come on after sitting one rotation
  // Court limit: scales up as bench shrinks (fewer subs = longer stints are unavoidable)
  //   bench=3 (N=8): 4 × ceil(5/3) = 8 mins
  //   bench=2 (N=7): 4 × ceil(5/2) = 12 mins
  //   bench=1 (N=6): mathematically impossible to enforce — skip court limit
  const maxCourt = benchSize >= 2 ? 4 * Math.ceil(5 / benchSize) : null
  return { intervalMins: 4, swapCount: benchSize, maxCourt, maxBench: 4 }
}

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
  const tallCount = Math.max(1, Math.ceil(allPlayers.length / 3))
  const tallThreshold = sorted[tallCount - 1]?.inches || 0
  return allPlayers
    .filter(p => parseHeightInches(p.height) >= tallThreshold && tallThreshold > 0)
    .map(p => p.id)
}

function hasTall(players, tallIds) {
  return players.some(p => tallIds.includes(p.id))
}

function buildSubstitution({ onCourt, offCourt, swapCount, mustComeOff, mustComeOn, tallIds, minutesPlayed }) {
  const mustOnIds = new Set(mustComeOn.map(p => p.id))
  const mustOffIds = new Set(mustComeOff.map(p => p.id))

  // --- Build comingIn ---
  // Priority: mustComeOn first, then by least minutes played
  const tallMustLeave = mustComeOff.some(p => tallIds.includes(p.id))
  const tallAlreadyStaying = onCourt.filter(
    p => tallIds.includes(p.id) && !mustOffIds.has(p.id)
  )

  const benchByPriority = [
    ...mustComeOn,
    ...[...offCourt]
      .filter(p => !mustOnIds.has(p.id))
      .sort((a, b) => {
        // If a tall replacement is needed, sort tall players first
        if (tallMustLeave && tallAlreadyStaying.length === 0) {
          const aTall = tallIds.includes(a.id) ? 0 : 1
          const bTall = tallIds.includes(b.id) ? 0 : 1
          if (aTall !== bTall) return aTall - bTall
        }
        return minutesPlayed[a.id] - minutesPlayed[b.id]
      }),
  ]

  const subCount = Math.max(swapCount, mustComeOff.length, mustComeOn.length)
  const comingIn = benchByPriority.slice(0, Math.min(subCount, offCourt.length))

  // --- Build goingOut ---
  // Priority: mustComeOff first, then by most minutes, respecting tall constraint
  const candidates = [
    ...mustComeOff,
    ...[...onCourt]
      .filter(p => !mustOffIds.has(p.id))
      .sort((a, b) => minutesPlayed[b.id] - minutesPlayed[a.id]),
  ]

  const goingOut = []
  for (const p of candidates) {
    if (goingOut.length >= comingIn.length) break
    const afterCourt = [
      ...onCourt.filter(x => x.id !== p.id && !goingOut.find(g => g.id === x.id)),
      ...comingIn,
    ]
    if (hasTall(afterCourt, tallIds) || !hasTall(onCourt, tallIds)) {
      goingOut.push(p)
    }
  }

  // Fallback: tall constraint can't be met — pick non-tall to fill remaining slots
  if (goingOut.length < comingIn.length) {
    for (const p of [...onCourt]
      .filter(p => !goingOut.find(g => g.id === p.id) && !tallIds.includes(p.id))
      .sort((a, b) => minutesPlayed[b.id] - minutesPlayed[a.id])) {
      if (goingOut.length >= comingIn.length) break
      goingOut.push(p)
    }
  }

  const finalIn = comingIn.slice(0, goingOut.length)
  return { comingIn: finalIn, goingOut }
}

function generateHalf(starters, bench, tallIds, intervalMins, swapCount, halfOffset, minutesPlayed, maxCourtMins, maxBenchMins) {
  const segments = []
  let onCourt = [...starters]
  let offCourt = [...bench]

  const courtMins = {}  // consecutive minutes on court
  const benchMins = {}  // consecutive minutes on bench
  ;[...starters, ...bench].forEach(p => {
    courtMins[p.id] = 0
    benchMins[p.id] = 0
  })

  let t = halfOffset
  const halfEnd = halfOffset + HALF_DURATION

  while (t < halfEnd) {
    const end = Math.min(t + intervalMins, halfEnd)
    const duration = end - t
    const isLastSegment = end >= halfEnd

    let subsIn = []
    let subsOut = []

    if (!isLastSegment) {
      const nextDuration = Math.min(intervalMins, halfEnd - end)

      // Players who MUST come off: would exceed max court time if they play another interval
      const mustComeOff = maxCourtMins
        ? onCourt.filter(p => courtMins[p.id] + duration + nextDuration > maxCourtMins)
        : []

      // Players who MUST come on: would exceed max bench time if they sit another interval
      const mustComeOn = maxBenchMins
        ? offCourt.filter(p => benchMins[p.id] + duration + nextDuration > maxBenchMins)
        : []

      const { comingIn, goingOut } = buildSubstitution({
        onCourt, offCourt, swapCount, mustComeOff, mustComeOn, tallIds, minutesPlayed,
      })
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

    // Update minutes for players who just played this interval
    onCourt.forEach(p => {
      minutesPlayed[p.id] += duration
      courtMins[p.id] += duration
    })
    offCourt.forEach(p => {
      benchMins[p.id] += duration
    })

    // Apply subs — reset clocks for moving players
    if (subsIn.length) {
      subsOut.forEach(p => { courtMins[p.id] = 0 })
      subsIn.forEach(p => { benchMins[p.id] = 0 })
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
  const { intervalMins, swapCount, maxCourt, maxBench } = getLimits(n)
  const maxCourtMins = maxCourt
  const maxBenchMins = maxBench

  const tallIds = identifyTallPlayers(allPlayers)
  const minutesPlayed = {}
  allPlayers.forEach(p => { minutesPlayed[p.id] = 0 })

  const half1 = generateHalf(starters, bench, tallIds, intervalMins, swapCount, 0, minutesPlayed, maxCourtMins, maxBenchMins)
  const half2Bench = allPlayers.filter(p => !starters.find(s => s.id === p.id))
  const half2 = generateHalf(starters, half2Bench, tallIds, intervalMins, swapCount, HALF_DURATION, minutesPlayed, maxCourtMins, maxBenchMins)

  return {
    segments: [...half1, ...half2],
    minutesPlayed,
    tallIds,
    intervalMins,
    swapCount,
  }
}
