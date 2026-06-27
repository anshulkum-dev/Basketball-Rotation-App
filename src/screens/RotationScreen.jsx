import { useState } from 'react'
import './RotationScreen.css'

export default function RotationScreen({ players, onBack, onGenerateRotation }) {
  const [starters, setStarters] = useState([])
  const [bench, setBench] = useState([])

  const unassigned = players.filter(
    p => !starters.find(s => s.id === p.id) && !bench.find(b => b.id === p.id)
  )

  function moveToStarters(player) {
    if (starters.length >= 5) return
    setBench(bench.filter(b => b.id !== player.id))
    setStarters([...starters, player])
  }

  function moveToBench(player) {
    setStarters(starters.filter(s => s.id !== player.id))
    setBench([...bench, player])
  }

  function removeFromLineup(player) {
    setStarters(starters.filter(s => s.id !== player.id))
    setBench(bench.filter(b => b.id !== player.id))
  }

  function handleReset() {
    setStarters([])
    setBench([])
  }

  const isComplete = starters.length === 5

  return (
    <div className="rotation-screen">
      <header className="rotation-header">
        <button className="back-btn" onClick={onBack}>← Back</button>
        <div className="header-center">
          <div className="header-icon">🏆</div>
          <h1>Create Rotation</h1>
        </div>
        <button className="reset-btn" onClick={handleReset}>Reset</button>
      </header>

      <div className="rotation-content">
        {/* Starters */}
        <section className="lineup-section">
          <div className="section-header">
            <h2>Starting 5</h2>
            <span className={`badge ${starters.length === 5 ? 'badge-full' : 'badge-partial'}`}>
              {starters.length}/5
            </span>
          </div>
          <div className="slots-grid">
            {Array.from({ length: 5 }).map((_, i) => {
              const player = starters[i]
              return (
                <div className={`slot starter-slot ${player ? 'filled' : 'empty'}`} key={i}>
                  {player ? (
                    <>
                      <div className="slot-avatar">{player.name.charAt(0).toUpperCase()}</div>
                      <div className="slot-info">
                        <div className="slot-name">{player.name}</div>
                        {player.height && <div className="slot-height">{player.height}</div>}
                      </div>
                      <div className="slot-actions">
                        <button className="move-btn bench-btn" onClick={() => moveToBench(player)} title="Move to bench">→ Bench</button>
                        <button className="remove-btn" onClick={() => removeFromLineup(player)} title="Remove">✕</button>
                      </div>
                    </>
                  ) : (
                    <div className="empty-slot-label">
                      <span className="slot-number">{i + 1}</span>
                      <span>Open spot</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Bench */}
        <section className="lineup-section">
          <div className="section-header">
            <h2>Bench</h2>
            <span className="badge badge-neutral">{bench.length}</span>
          </div>
          {bench.length === 0 ? (
            <div className="empty-section">Players moved to bench will appear here</div>
          ) : (
            <div className="bench-list">
              {bench.map(player => (
                <div className="bench-card" key={player.id}>
                  <div className="slot-avatar bench-avatar">{player.name.charAt(0).toUpperCase()}</div>
                  <div className="slot-info">
                    <div className="slot-name">{player.name}</div>
                    {player.height && <div className="slot-height">{player.height}</div>}
                  </div>
                  <div className="slot-actions">
                    <button
                      className="move-btn starter-btn"
                      onClick={() => moveToStarters(player)}
                      disabled={starters.length >= 5}
                      title="Move to starters"
                    >
                      ↑ Start
                    </button>
                    <button className="remove-btn" onClick={() => removeFromLineup(player)} title="Remove">✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Unassigned */}
        {unassigned.length > 0 && (
          <section className="lineup-section">
            <div className="section-header">
              <h2>Players</h2>
              <span className="badge badge-neutral">{unassigned.length}</span>
            </div>
            <div className="bench-list">
              {unassigned.map(player => (
                <div className="bench-card unassigned-card" key={player.id}>
                  <div className="slot-avatar unassigned-avatar">{player.name.charAt(0).toUpperCase()}</div>
                  <div className="slot-info">
                    <div className="slot-name">{player.name}</div>
                    {player.height && <div className="slot-height">{player.height}</div>}
                  </div>
                  <div className="slot-actions">
                    <button
                      className="move-btn starter-btn"
                      onClick={() => moveToStarters(player)}
                      disabled={starters.length >= 5}
                      title="Add to starters"
                    >
                      ↑ Start
                    </button>
                    <button className="move-btn bench-btn" onClick={() => moveToBench(player)} title="Add to bench">→ Bench</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="rotation-footer">
        <div className={`completion-bar ${isComplete ? 'complete' : ''}`}>
          <div className="completion-fill" style={{ width: `${(starters.length / 5) * 100}%` }} />
        </div>
        <button
          className="btn-save-rotation"
          disabled={!isComplete}
          onClick={() => isComplete && onGenerateRotation(starters, bench)}
        >
          {isComplete ? '📋 Create Rotation' : `Select ${5 - starters.length} more starter${5 - starters.length !== 1 ? 's' : ''}`}
        </button>
        {!isComplete && (
          <p className="footer-hint">Choose 5 starters to complete your rotation</p>
        )}
      </div>
    </div>
  )
}
