import { useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import './CoachScreen.css'

function fmt(mins) {
  const m = Math.floor(mins)
  const s = Math.round((mins - m) * 60)
  return s > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${m}:00`
}

export default function CoachScreen({ starters, bench, result, rotationName, onBack }) {
  const { segments, tallIds } = result
  const tableRef = useRef(null)
  const [screenshotState, setScreenshotState] = useState('idle') // idle | saving | done

  const half1 = segments.filter(s => s.half === 1)
  const half2 = segments.filter(s => s.half === 2)

  async function handleScreenshot() {
    setScreenshotState('saving')
    try {
      const canvas = await html2canvas(tableRef.current, {
        backgroundColor: '#0a0a1a',
        scale: 2,
        useCORS: true,
        logging: false,
      })
      const link = document.createElement('a')
      link.download = `${rotationName || 'rotation'}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      setScreenshotState('done')
      setTimeout(() => setScreenshotState('idle'), 3000)
    } catch {
      setScreenshotState('idle')
    }
  }

  function renderRows(segs) {
    return segs.map((seg, i) => {
      const isLast = seg.endTime === 20 || seg.endTime === 40
      const halfEnd = seg.half === 1 ? 20 : 40
      const cdStart = halfEnd - seg.startTime
      const cdEnd = halfEnd - seg.endTime
      return (
        <tr key={i} className={isLast ? 'last-row' : ''}>
          <td className="col-time">
            <span className="time-range">{fmt(cdStart)} – {fmt(cdEnd)}</span>
            <span className="time-dur">{(seg.endTime - seg.startTime).toFixed(0)} min</span>
          </td>
          <td className="col-off">
            {seg.subsOut.length > 0
              ? seg.subsOut.map(p => (
                  <span key={p.id} className="name-chip off">{p.name}</span>
                ))
              : <span className="em-dash">—</span>
            }
          </td>
          <td className="col-on">
            {seg.subsIn.length > 0
              ? seg.subsIn.map(p => (
                  <span key={p.id} className="name-chip on">{p.name}</span>
                ))
              : <span className="em-dash">—</span>
            }
          </td>
          <td className="col-court">
            <div className="court-names">
              {seg.onCourt.map(p => (
                <span key={p.id} className={`court-name ${tallIds.includes(p.id) ? 'tall' : ''}`}>
                  {p.name}{tallIds.includes(p.id) ? ' 📏' : ''}
                </span>
              ))}
            </div>
          </td>
        </tr>
      )
    })
  }

  return (
    <div className="coach-screen">
      <header className="coach-header">
        <button className="back-btn" onClick={onBack}>← Back</button>
        <div className="header-center">
          <h1>🏀 {rotationName || 'Rotation'}</h1>
          <p className="header-sub">Coach View</p>
        </div>
        <button
          className={`screenshot-btn ${screenshotState === 'done' ? 'done' : ''}`}
          onClick={handleScreenshot}
          disabled={screenshotState === 'saving'}
        >
          {screenshotState === 'saving' ? '⏳ Saving…' : screenshotState === 'done' ? '✅ Saved!' : '📸 Save Image'}
        </button>
      </header>

      <div className="coach-content" ref={tableRef}>
        <div className="table-title">
          <span className="title-text">🏀 {rotationName || 'Rotation Plan'}</span>
          <span className="title-legend">
            <span className="legend-tall">📏 Tall player</span>
          </span>
        </div>

        {/* Half 1 */}
        <div className="half-block">
          <div className="half-heading">1st Half &nbsp;·&nbsp; 0:00 – 20:00</div>
          <table className="rotation-table">
            <thead>
              <tr>
                <th className="col-time">Time</th>
                <th className="col-off">Coming Off ↓</th>
                <th className="col-on">Coming On ↑</th>
                <th className="col-court">On Court (5)</th>
              </tr>
            </thead>
            <tbody>
              {renderRows(half1)}
            </tbody>
          </table>
        </div>

        {/* Halftime divider */}
        <div className="halftime-row">🏀 Halftime — Starters Reset for 2nd Half</div>

        {/* Half 2 */}
        <div className="half-block">
          <div className="half-heading">2nd Half &nbsp;·&nbsp; 20:00 – 40:00</div>
          <table className="rotation-table">
            <thead>
              <tr>
                <th className="col-time">Time</th>
                <th className="col-off">Coming Off ↓</th>
                <th className="col-on">Coming On ↑</th>
                <th className="col-court">On Court (5)</th>
              </tr>
            </thead>
            <tbody>
              {renderRows(half2)}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          Starters: {starters.map(p => p.name).join(', ')}
          &nbsp;&nbsp;·&nbsp;&nbsp;
          Bench: {bench.map(p => p.name).join(', ')}
        </div>
      </div>
    </div>
  )
}
