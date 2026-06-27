import { useState } from 'react'
import { encodeShareData, buildShareUrl } from '../utils/sharing.js'
import './RotationPlanScreen.css'

function fmt(mins) {
  const m = Math.floor(mins)
  const s = Math.round((mins - m) * 60)
  return s > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${m}:00`
}

export default function RotationPlanScreen({
  starters, bench, result,
  onBack, onSave, onCoachView,
  activeRotationId, savedRotations,
  sharedMeta, readOnly,
}) {
  const { segments, minutesPlayed, tallIds, intervalMins, swapCount } = result
  const allPlayers = [...starters, ...bench]
  const avgMinutes = (Object.values(minutesPlayed).reduce((a, b) => a + b, 0) / allPlayers.length)

  const half1 = segments.filter(s => s.half === 1)
  const half2 = segments.filter(s => s.half === 2)

  const [saveState, setSaveState] = useState('idle') // idle | naming | saved
  const [rotationName, setRotationName] = useState('')
  const [copyState, setCopyState] = useState('idle') // idle | copied

  const isSaved = !!activeRotationId || saveState === 'saved'
  const savedName = savedRotations?.find(r => r.id === activeRotationId)?.name

  function handleSaveClick() {
    if (saveState === 'idle') setSaveState('naming')
  }

  function handleConfirmSave() {
    if (!rotationName.trim()) return
    onSave(rotationName.trim())
    setSaveState('saved')
  }

  async function handleShare() {
    const name = savedName || rotationName || 'Rotation'
    const date = new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })
    const encoded = encodeShareData(starters, bench, name, date)
    const url = buildShareUrl(encoded)
    try {
      await navigator.clipboard.writeText(url)
      setCopyState('copied')
      setTimeout(() => setCopyState('idle'), 3000)
    } catch {
      window.prompt('Copy this link to share:', url)
    }
  }

  function renderSegment(seg, idx) {
    const isLast = seg.endTime === 20 || seg.endTime === 40
    return (
      <div className="segment" key={idx}>
        <div className="segment-time">
          <span className="time-label">{fmt(seg.startTime)}</span>
          <span className="time-sep">–</span>
          <span className="time-label">{fmt(seg.endTime)}</span>
          <span className="time-mins">{(seg.endTime - seg.startTime).toFixed(0)} min</span>
        </div>

        <div className="segment-court">
          {seg.onCourt.map(p => (
            <span
              key={p.id}
              className={`player-chip ${tallIds.includes(p.id) ? 'tall' : ''}`}
            >
              {p.name}{tallIds.includes(p.id) ? ' 📏' : ''}
            </span>
          ))}
        </div>

        {!isLast && seg.subsIn.length > 0 && (
          <div className="segment-subs">
            <span className="sub-in">↑ {seg.subsIn.map(p => p.name).join(', ')}</span>
            <span className="sub-out">↓ {seg.subsOut.map(p => p.name).join(', ')}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="plan-screen">
      <header className="plan-header">
        {!readOnly && onBack ? (
          <button className="back-btn" onClick={onBack}>← Back</button>
        ) : (
          <div style={{ width: 64 }} />
        )}
        <div className="header-center">
          <div className="header-icon">📋</div>
          <h1>{sharedMeta?.name || savedName || 'Rotation Plan'}</h1>
          {sharedMeta?.date && <p className="header-sub">Shared on {sharedMeta.date}</p>}
          {!sharedMeta && (
            <p className="header-sub">
              {allPlayers.length} players · {intervalMins}-min intervals · {swapCount} at a time
            </p>
          )}
          {readOnly && <span className="readonly-badge">Shared View</span>}
        </div>
        <div style={{ width: 64 }} />
      </header>

      {/* Save & Share bar */}
      {!readOnly && (
        <div className="action-bar">
          {saveState === 'naming' ? (
            <div className="name-input-row">
              <input
                className="name-input"
                value={rotationName}
                onChange={e => setRotationName(e.target.value)}
                placeholder="Name this rotation (e.g. vs Lakers)"
                autoFocus
                onKeyDown={e => e.key === 'Enter' && handleConfirmSave()}
              />
              <button className="btn-confirm-save" onClick={handleConfirmSave} disabled={!rotationName.trim()}>
                Save
              </button>
              <button className="btn-cancel-name" onClick={() => setSaveState('idle')}>✕</button>
            </div>
          ) : (
            <div className="action-row">
              <button
                className={`btn-action ${isSaved ? 'saved' : ''}`}
                onClick={handleSaveClick}
                disabled={isSaved}
              >
                {isSaved ? `✅ Saved${savedName ? ` — ${savedName}` : ''}` : '💾 Save Rotation'}
              </button>
              <button
                className={`btn-action share ${copyState === 'copied' ? 'copied' : ''}`}
                onClick={handleShare}
              >
                {copyState === 'copied' ? '✅ Link Copied!' : '🔗 Share Link'}
              </button>
              <button className="btn-action coach" onClick={onCoachView}>
                📋 Coach View
              </button>
            </div>
          )}
        </div>
      )}

      <div className="plan-content">
        <div className="legend">
          <span className="legend-item"><span className="dot tall-dot" />Tall player</span>
          <span className="legend-item"><span className="sub-in-dot">↑</span> In</span>
          <span className="legend-item"><span className="sub-out-dot">↓</span> Out</span>
        </div>

        <section className="half-section">
          <div className="half-label">1st Half — 0:00 to 20:00</div>
          <div className="segments-header">
            <span>Time</span><span>On Court (5)</span><span>Substitution</span>
          </div>
          {half1.map((seg, i) => renderSegment(seg, i))}
        </section>

        <div className="halftime-banner">🏀 Halftime — Starters Reset</div>

        <section className="half-section">
          <div className="half-label">2nd Half — 20:00 to 40:00</div>
          <div className="segments-header">
            <span>Time</span><span>On Court (5)</span><span>Substitution</span>
          </div>
          {half2.map((seg, i) => renderSegment(seg, i + half1.length))}
        </section>

        <section className="minutes-summary">
          <h2>Playing Time Summary</h2>
          <p className="avg-label">Target: ~{avgMinutes.toFixed(1)} min each</p>
          <div className="minutes-list">
            {allPlayers
              .sort((a, b) => minutesPlayed[b.id] - minutesPlayed[a.id])
              .map(p => {
                const mins = minutesPlayed[p.id]
                const pct = (mins / 40) * 100
                return (
                  <div className="minutes-row" key={p.id}>
                    <div className="minutes-name">
                      {p.name}
                      {tallIds.includes(p.id) && <span className="tall-tag">📏</span>}
                      {starters.find(s => s.id === p.id) && <span className="starter-tag">S</span>}
                    </div>
                    <div className="minutes-bar-wrap">
                      <div className="minutes-bar" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="minutes-val">{mins.toFixed(0)} min</div>
                  </div>
                )
              })}
          </div>
        </section>
      </div>
    </div>
  )
}
