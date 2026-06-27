import { useState } from 'react'
import './RosterScreen.css'

const emptyForm = { name: '', height: '', strengths: '', weaknesses: '' }

export default function RosterScreen({ players, setPlayers, onCreateRotation, savedRotations, onDeleteRotation, onViewRotation }) {
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleAddPlayer() {
    if (!form.name.trim()) return
    if (editingId !== null) {
      setPlayers(players.map(p => p.id === editingId ? { ...form, id: editingId } : p))
      setEditingId(null)
    } else {
      setPlayers([...players, { ...form, id: Date.now() }])
    }
    setForm(emptyForm)
  }

  function handleEdit(player) {
    setForm({ name: player.name, height: player.height, strengths: player.strengths, weaknesses: player.weaknesses })
    setEditingId(player.id)
  }

  function handleDelete(id) {
    setPlayers(players.filter(p => p.id !== id))
    if (editingId === id) {
      setEditingId(null)
      setForm(emptyForm)
    }
  }

  function handleCancel() {
    setEditingId(null)
    setForm(emptyForm)
  }

  return (
    <div className="roster-screen">
      <header className="roster-header">
        <div className="header-icon">🏀</div>
        <h1>Basketball Rotation App</h1>
        <p className="header-sub">Build your roster</p>
      </header>

      <div className="roster-content">
        <section className="add-player-card">
          <h2>{editingId !== null ? 'Edit Player' : 'Add Player'}</h2>
          <div className="form-grid">
            <div className="form-field">
              <label>Player Name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. LeBron James"
              />
            </div>
            <div className="form-field">
              <label>Height</label>
              <input
                name="height"
                value={form.height}
                onChange={handleChange}
                placeholder="e.g. 6'9&quot;"
              />
            </div>
            <div className="form-field full-width">
              <label>Strengths</label>
              <textarea
                name="strengths"
                value={form.strengths}
                onChange={handleChange}
                placeholder="e.g. Great passer, strong defender, three-point shooter"
                rows={2}
              />
            </div>
            <div className="form-field full-width">
              <label>Weaknesses</label>
              <textarea
                name="weaknesses"
                value={form.weaknesses}
                onChange={handleChange}
                placeholder="e.g. Struggles off the dribble, slow first step"
                rows={2}
              />
            </div>
          </div>
          <div className="form-actions">
            {editingId !== null && (
              <button className="btn-secondary" onClick={handleCancel}>Cancel</button>
            )}
            <button
              className="btn-primary"
              onClick={handleAddPlayer}
              disabled={!form.name.trim()}
            >
              {editingId !== null ? 'Save Changes' : '+ Add Player'}
            </button>
          </div>
        </section>

        {players.length > 0 && (
          <section className="player-list">
            <h2>Roster <span className="count">{players.length} player{players.length !== 1 ? 's' : ''}</span></h2>
            <div className="player-cards">
              {players.map(player => (
                <div className="player-card" key={player.id}>
                  <div className="player-card-top">
                    <div className="player-avatar">{player.name.charAt(0).toUpperCase()}</div>
                    <div className="player-info">
                      <div className="player-name">{player.name}</div>
                      {player.height && <div className="player-height">{player.height}</div>}
                    </div>
                    <div className="player-actions">
                      <button className="icon-btn" onClick={() => handleEdit(player)} title="Edit">✏️</button>
                      <button className="icon-btn danger" onClick={() => handleDelete(player.id)} title="Remove">🗑️</button>
                    </div>
                  </div>
                  {(player.strengths || player.weaknesses) && (
                    <div className="player-details">
                      {player.strengths && (
                        <div className="detail-row">
                          <span className="detail-label strength">💪 Strengths</span>
                          <span className="detail-value">{player.strengths}</span>
                        </div>
                      )}
                      {player.weaknesses && (
                        <div className="detail-row">
                          <span className="detail-label weakness">⚠️ Weaknesses</span>
                          <span className="detail-value">{player.weaknesses}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {savedRotations && savedRotations.length > 0 && (
          <section className="saved-rotations">
            <h2>Saved Rotations <span className="count">{savedRotations.length}</span></h2>
            <div className="rotation-list">
              {savedRotations.map(r => (
                <div className="rotation-item" key={r.id}>
                  <div className="rotation-item-info">
                    <div className="rotation-item-name">{r.name}</div>
                    <div className="rotation-item-meta">{r.date} · {r.starters.length + r.bench.length} players</div>
                  </div>
                  <div className="rotation-item-actions">
                    <button className="btn-view" onClick={() => onViewRotation(r)}>View</button>
                    <button className="icon-btn danger" onClick={() => onDeleteRotation(r.id)} title="Delete">🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="roster-footer">
        <button
          className="btn-create-rotation"
          onClick={onCreateRotation}
          disabled={players.length < 1}
        >
          🏆 Create New Rotation
        </button>
        {players.length < 1 && (
          <p className="footer-hint">Add at least one player to create a rotation</p>
        )}
      </div>
    </div>
  )
}
