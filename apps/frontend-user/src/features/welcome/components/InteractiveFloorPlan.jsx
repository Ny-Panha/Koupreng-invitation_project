import { useMemo, useRef, useState } from 'react';
import { Armchair, Compass, List, MapPin, Minus, Plus, RotateCcw } from 'lucide-react';

function tableCoord(table, idx, total) {
  if (typeof table?.x === 'number' && typeof table?.y === 'number') {
    return { x: table.x, y: table.y };
  }
  const cols = Math.max(2, Math.min(4, Math.ceil(Math.sqrt(Math.max(1, total)))));
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  const rows = Math.max(1, Math.ceil(total / cols));
  return {
    x: 18 + col * (64 / Math.max(1, cols - 1)),
    y: rows === 1 ? 52 : 30 + row * (48 / Math.max(1, rows - 1)),
  };
}

/**
 * Mobile-first interactive seating floor plan with zoom/pan/reset, entrance-to-table
 * path when venue entrance coordinates are present, and optional simplified list view.
 * Never displays other guests' names or private seating assignments.
 */
export default function InteractiveFloorPlan({
  floorPlan,
  matchedTableId = null,
  matchedTableName = null,
  guestSeatLabel = null,
  english = false,
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [simplified, setSimplified] = useState(false);
  const dragOrigin = useRef(null);

  const tables = useMemo(() => (Array.isArray(floorPlan?.tables) ? floorPlan.tables : []), [floorPlan]);
  const stage = floorPlan?.venue?.stage || null;
  const entrance = floorPlan?.venue?.entrance || null;

  const coords = useMemo(() => {
    const map = new Map();
    tables.forEach((table, idx) => {
      const id = table.tableId ?? table.id ?? idx;
      map.set(id, tableCoord(table, idx, tables.length));
    });
    return map;
  }, [tables]);

  const matchedTableObj = useMemo(() => {
    if (!tables.length) return null;
    if (matchedTableId != null) {
      const byId = tables.find((t) => String(t.tableId ?? t.id) === String(matchedTableId));
      if (byId) return byId;
    }
    if (matchedTableName) {
      return tables.find(
        (t) => String(t.tableName || '').trim().toLowerCase() === String(matchedTableName).trim().toLowerCase()
      ) || null;
    }
    return null;
  }, [tables, matchedTableId, matchedTableName]);

  if (!floorPlan || !tables.length) return null;

  const matchedKey = matchedTableObj ? (matchedTableObj.tableId ?? matchedTableObj.id) : null;
  const matchedPt = matchedKey != null ? coords.get(matchedKey) : null;

  const hasVerifiedGeometry = Boolean(
    entrance &&
    typeof entrance.x === 'number' &&
    typeof entrance.y === 'number' &&
    matchedPt &&
    typeof matchedTableObj?.x === 'number' &&
    typeof matchedTableObj?.y === 'number'
  );

  const handlePointerDown = (e) => {
    if (zoom <= 1) return;
    dragOrigin.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handlePointerMove = (e) => {
    if (!dragOrigin.current) return;
    const nextX = Math.max(-140, Math.min(140, e.clientX - dragOrigin.current.x));
    const nextY = Math.max(-120, Math.min(120, e.clientY - dragOrigin.current.y));
    setPan({ x: nextX, y: nextY });
  };

  const stopDrag = () => {
    dragOrigin.current = null;
  };

  const adjustZoom = (delta) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(2.4, Number((prev + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="welcome-floorplan" aria-label={english ? 'Reception Floor Plan' : 'ប្លង់តុនៅក្នុងសាលពិធី'}>
      <div className="welcome-floorplan-toolbar">
        <div className="welcome-floorplan-legend">
          <span className="legend-dot legend-dot--yours" />
          <span>{english ? 'Your Table' : 'តុរបស់អ្នក'}</span>
          <span className="legend-dot legend-dot--other" />
          <span>{english ? 'Other Tables' : 'តុផ្សេងទៀត'}</span>
          {hasVerifiedGeometry && (
            <>
              <span className="legend-dot legend-dot--route" />
              <span>{english ? 'Walking Path' : 'ផ្លូវដើរពីច្រកចូល'}</span>
            </>
          )}
        </div>

        <div className="welcome-floorplan-controls" role="group" aria-label={english ? 'Floor plan view controls' : 'ឧបករណ៍ប្លង់តុ'}>
          {!simplified && (
            <>
              <button
                type="button"
                className="welcome-fp-btn"
                onClick={() => adjustZoom(-0.25)}
                disabled={zoom <= 1}
                aria-label={english ? 'Zoom out floor plan' : 'បង្រួមប្លង់'}
              >
                <Minus size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="welcome-fp-btn"
                onClick={resetView}
                aria-label={english ? 'Reset floor plan zoom' : 'កំណត់ប្លង់ដើមវិញ'}
              >
                <RotateCcw size={14} aria-hidden="true" />
              </button>
              <span className="welcome-fp-zoom-badge" aria-live="polite">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="welcome-fp-btn"
                onClick={() => adjustZoom(0.25)}
                disabled={zoom >= 2.4}
                aria-label={english ? 'Zoom in floor plan' : 'ពង្រីកប្លង់'}
              >
                <Plus size={15} aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            className={`welcome-fp-btn ${simplified ? 'is-active' : ''}`}
            onClick={() => setSimplified((v) => !v)}
            aria-pressed={simplified}
          >
            <List size={15} aria-hidden="true" />
            <span>{simplified ? (english ? 'Map View' : 'មើលផែនទី') : (english ? 'Simple List' : 'បញ្ជីតុ')}</span>
          </button>
        </div>
      </div>

      {simplified ? (
        <ul className="welcome-floorplan-simple-list">
          {tables.map((t, idx) => {
            const id = t.tableId ?? t.id ?? idx;
            const isMatch = matchedKey != null && String(id) === String(matchedKey);
            return (
              <li key={id} className={`welcome-fp-list-item ${isMatch ? 'is-match' : ''}`}>
                <div className="welcome-fp-list-title">
                  <Armchair size={16} aria-hidden="true" />
                  <strong>
                    {english ? 'Table' : 'តុ'} {t.tableName || t.tableLabel}
                  </strong>
                  {isMatch && (
                    <span className="welcome-fp-yours-badge">
                      {guestSeatLabel
                        ? (english ? `Your Seat · ${guestSeatLabel}` : `កៅអីរបស់អ្នក · ${guestSeatLabel}`)
                        : (english ? 'Your Table' : 'តុរបស់អ្នក')}
                    </span>
                  )}
                </div>
                {(t.zoneKm || t.zoneEn) && (
                  <p className="welcome-fp-list-zone">
                    <MapPin size={13} aria-hidden="true" />
                    <span>{english ? (t.zoneEn || t.zoneKm) : (t.zoneKm || t.zoneEn)}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div
          className="welcome-floorplan-viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDrag}
          onPointerLeave={stopDrag}
        >
          <svg
            viewBox="0 0 100 104"
            className="welcome-floorplan-svg"
            role="img"
            aria-label={english ? 'Hall seating map showing your highlighted table' : 'ប្លង់សាលបង្ហាញទីតាំងតុរបស់អ្នក'}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <rect x="2" y="2" width="96" height="98" rx="4" className="fp-hall-bg" />

            {/* Subtle walking aisle hint */}
            <line x1="50" y1="22" x2="50" y2="88" strokeDasharray="1.8 2" className="fp-aisle" />

            {/* Verified entrance-to-table path when geometry coordinates exist */}
            {hasVerifiedGeometry && (
              <path
                d={`M ${entrance.x} ${Math.min(92, entrance.y)} L ${entrance.x} ${matchedPt.y} L ${matchedPt.x} ${matchedPt.y}`}
                className="fp-route-path"
                fill="none"
              />
            )}

            <g transform={`translate(${stage?.x ?? 50}, ${stage?.y ?? 10})`}>
              <rect x="-18" y="-5" width="36" height="9" rx="2.5" className="fp-stage" />
              <text textAnchor="middle" y="1.4" className="fp-landmark-text">
                {english ? 'STAGE' : 'ឆាក'}
              </text>
            </g>

            <g transform={`translate(${entrance?.x ?? 50}, ${entrance?.y ?? 92})`}>
              <rect x="-16" y="-4.5" width="32" height="8" rx="2.5" className="fp-entrance" />
              <text textAnchor="middle" y="1" className="fp-landmark-text">
                {english ? 'ENTRANCE' : 'ច្រកចូល'}
              </text>
            </g>

            {tables.map((t, idx) => {
              const id = t.tableId ?? t.id ?? idx;
              const isMatch = matchedKey != null && String(id) === String(matchedKey);
              const pt = coords.get(id) || { x: 50, y: 50 };
              return (
                <g key={id} transform={`translate(${pt.x}, ${pt.y})`} className={isMatch ? 'fp-table fp-table--match' : 'fp-table'}>
                  {isMatch && (
                    <>
                      <circle r="8.2" className="fp-pulse" />
                      <circle r="5.5" className="fp-match-ring" />
                    </>
                  )}
                  <circle r={isMatch ? 5.2 : 4.2} className="fp-table-circle" />
                  <text textAnchor="middle" y="1.35" className="fp-table-num">
                    {String(t.tableName || '').slice(0, 4)}
                  </text>
                  {isMatch && guestSeatLabel && (
                    <g transform="translate(0, -8.5)">
                      <rect x="-10" y="-3.2" width="20" height="5.4" rx="2" className="fp-seat-pill" />
                      <text textAnchor="middle" y="0.7" className="fp-seat-pill-text">
                        {english ? `Seat ${guestSeatLabel}` : `កៅអី ${guestSeatLabel}`}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {matchedPt && hasVerifiedGeometry && (
        <p className="welcome-fp-route-note">
          <Compass size={14} aria-hidden="true" />
          <span>
            {english
              ? 'Dashed path guides you from the main entrance to your assigned table.'
              : 'ខ្សែដាច់ៗបង្ហាញទិសដៅដើរពីច្រកចូលសាលទៅកាន់តុរបស់អ្នក។'}
          </span>
        </p>
      )}
    </div>
  );
}
