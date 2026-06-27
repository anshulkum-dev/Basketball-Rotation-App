export function encodeShareData(starters, bench, name, date) {
  const data = {
    players: [...starters, ...bench],
    starterIds: starters.map(p => p.id),
    benchIds: bench.map(p => p.id),
    name,
    date,
  }
  return btoa(unescape(encodeURIComponent(JSON.stringify(data))))
}

export function decodeShareData(encoded) {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(encoded))))
  } catch {
    return null
  }
}

export function getShareParam() {
  const hash = window.location.hash
  const match = hash.match(/[#&]share=([^&]+)/)
  return match ? match[1] : null
}

export function buildShareUrl(encoded) {
  const base = window.location.href.split('#')[0]
  return `${base}#share=${encoded}`
}
