import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { feedback } from "@/shared/feedback/feedback";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    PlusCircle,
    RefreshCw,
    Save,
    Sparkles,
    Utensils,
    X,
} from "lucide-react";
import "./SeatingFloorPlan.css";
import { useBackendMessages } from "@/shared/i18n/useBackendMessages";

// Check if candidate position collides with any other table
function hasCollision(x, y, otherPositions = {}, ignoreId = null, minDistance = 11.5) {
    return Object.entries(otherPositions).some(([id, pos]) => {
        if (ignoreId && String(id) === String(ignoreId)) return false;
        if (!pos || typeof pos.x !== "number" || typeof pos.y !== "number") return false;
        return Math.hypot(x - pos.x, y - pos.y) < minDistance;
    });
}

// Find a guaranteed non-overlapping position for a newly created table (scales up to 100 tables)
function findNonOverlappingPosition(existingPositions = {}, totalTables = 0, tableScale = 1.0) {
    const minDistance = Math.max(6.0, 11.5 * tableScale);
    const candidateSpots = [];

    // Dynamically generate spots according to venue scale
    const cols = totalTables > 50 ? 5 : totalTables > 20 ? 3 : 2;
    const leftCols = [];
    const rightCols = [];
    const leftMinX = totalTables > 50 ? 7 : 10;
    const leftMaxX = totalTables > 50 ? 43 : 40;
    const rightMinX = totalTables > 50 ? 57 : 60;
    const rightMaxX = totalTables > 50 ? 93 : 90;

    for (let c = 0; c < cols; c++) {
        const frac = cols === 1 ? 0.5 : c / (cols - 1);
        leftCols.push(Math.round((leftMinX + frac * (leftMaxX - leftMinX)) * 10) / 10);
        rightCols.push(Math.round((rightMinX + frac * (rightMaxX - rightMinX)) * 10) / 10);
    }

    const rowCount = totalTables > 50 ? 10 : totalTables > 20 ? 6 : 4;
    const topY = totalTables > 50 ? 17 : 21;
    const bottomY = totalTables > 50 ? 83 : 78;

    for (let r = 0; r < rowCount; r++) {
        const frac = rowCount === 1 ? 0.5 : r / (rowCount - 1);
        const y = Math.round((topY + frac * (bottomY - topY)) * 10) / 10;
        for (let c = 0; c < cols; c++) {
            candidateSpots.push({ x: leftCols[c], y });
            candidateSpots.push({ x: rightCols[c], y });
        }
    }

    for (const spot of candidateSpots) {
        if (!hasCollision(spot.x, spot.y, existingPositions, null, minDistance)) {
            return spot;
        }
    }

    // Fallback staggered placement
    return {
        x: 8 + (totalTables % 8) * 11,
        y: 18 + Math.floor(totalTables / 8) * 7.5,
    };
}

// Calculate clean, symmetrical banquet hall grid positions for Auto-Arrange (clean rows & columns)
// eslint-disable-next-line react-refresh/only-export-components
export function calculateAutoArrangePositions(tableList = [], venueLayout = {}) {
    if (!tableList || tableList.length === 0) return {};

    // Sort tables naturally by number so តុ 1, តុ 2, ... are sequential
    const sorted = [...tableList].sort((a, b) => {
        const numA = parseInt(String(a.tableName || "").replace(/\D+/g, ""), 10);
        const numB = parseInt(String(b.tableName || "").replace(/\D+/g, ""), 10);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        if (!isNaN(numA)) return -1;
        if (!isNaN(numB)) return 1;
        return (a.tableName || "").localeCompare(b.tableName || "");
    });

    const total = sorted.length;
    const isWalkwayEnabled = venueLayout?.walkway?.enabled !== false;
    const walkwayOrientation = venueLayout?.walkway?.orientation || "vertical";
    const result = {};

    if (isWalkwayEnabled && walkwayOrientation === "vertical") {
        // Two symmetrical wings flanking the center aisle (Walkway at x=50%)
        // Left Wing: x in [7%, 43%], Right Wing: x in [57%, 93%]
        const half = Math.ceil(total / 2);

        // Determine number of columns per wing based on table count (supports up to 100+ tables)
        const colsPerWing = half <= 3 ? 1
            : half <= 10 ? 2
                : half <= 18 ? 3
                    : half <= 32 ? 4
                        : half <= 55 ? 5
                            : 6;

        const rowsPerWing = Math.max(1, Math.ceil(half / colsPerWing));

        // Generate X coordinates for Left and Right wings
        const leftX = [];
        const rightX = [];
        const leftMinX = total > 50 ? 7 : 10;
        const leftMaxX = total > 50 ? 43 : 40;
        const rightMinX = total > 50 ? 57 : 60;
        const rightMaxX = total > 50 ? 93 : 90;

        if (colsPerWing === 1) {
            leftX.push(25);
            rightX.push(75);
        } else {
            for (let c = 0; c < colsPerWing; c++) {
                const fraction = c / (colsPerWing - 1);
                leftX.push(Math.round((leftMinX + fraction * (leftMaxX - leftMinX)) * 10) / 10);
                rightX.push(Math.round((rightMinX + fraction * (rightMaxX - rightMinX)) * 10) / 10);
            }
        }

        // Generate Y coordinates for rows
        const topY = total > 50 ? 17 : 21;
        const bottomY = total > 50 ? 83 : 78;
        const rowY = [];
        if (rowsPerWing === 1) {
            rowY.push(48);
        } else {
            for (let r = 0; r < rowsPerWing; r++) {
                const fraction = r / (rowsPerWing - 1);
                rowY.push(Math.round((topY + fraction * (bottomY - topY)) * 10) / 10);
            }
        }

        // Distribute tables into the grid:
        // Symmetrical row-by-row across Left and Right wings:
        // Row 0: Left wing cols [0..colsPerWing-1], then Right wing cols [0..colsPerWing-1]
        // This guarantees Row 1 contains តុ 1, តុ 2, តុ 3... in the front row!
        let tableIdx = 0;
        for (let r = 0; r < rowsPerWing && tableIdx < total; r++) {
            // Left wing tables for row r
            for (let c = 0; c < colsPerWing && tableIdx < total; c++) {
                const table = sorted[tableIdx++];
                result[table.id] = { x: leftX[c], y: rowY[r] };
            }
            // Right wing tables for row r
            for (let c = 0; c < colsPerWing && tableIdx < total; c++) {
                const table = sorted[tableIdx++];
                result[table.id] = { x: rightX[c], y: rowY[r] };
            }
        }
    } else if (isWalkwayEnabled && walkwayOrientation === "horizontal") {
        // Horizontal Walkway (Walkway at y=50%)
        const half = Math.ceil(total / 2);
        const cols = Math.max(2, Math.min(10, Math.ceil(half / 4)));
        const rowsPerWing = Math.max(1, Math.ceil(half / cols));

        const xCoords = [];
        for (let c = 0; c < cols; c++) {
            const fraction = cols === 1 ? 0.5 : c / (cols - 1);
            xCoords.push(Math.round((10 + fraction * 80) * 10) / 10);
        }

        const topY = [];
        const bottomY = [];
        for (let r = 0; r < rowsPerWing; r++) {
            const frac = rowsPerWing === 1 ? 0.5 : r / (rowsPerWing - 1);
            topY.push(Math.round((18 + frac * 24) * 10) / 10);
            bottomY.push(Math.round((58 + frac * 26) * 10) / 10);
        }

        let tableIdx = 0;
        // Top wing
        for (let r = 0; r < rowsPerWing && tableIdx < total; r++) {
            for (let c = 0; c < cols && tableIdx < total; c++) {
                const table = sorted[tableIdx++];
                result[table.id] = { x: xCoords[c], y: topY[r] };
            }
        }
        // Bottom wing
        for (let r = 0; r < rowsPerWing && tableIdx < total; r++) {
            for (let c = 0; c < cols && tableIdx < total; c++) {
                const table = sorted[tableIdx++];
                result[table.id] = { x: xCoords[c], y: bottomY[r] };
            }
        }
    } else {
        // Walkway Disabled — Full open hall grid (scales to 100 tables)
        let cols = Math.max(2, Math.min(10, Math.ceil(Math.sqrt(total * 1.3))));
        let rows = Math.max(1, Math.ceil(total / cols));

        const xCoords = [];
        for (let c = 0; c < cols; c++) {
            const fraction = cols === 1 ? 0.5 : c / (cols - 1);
            xCoords.push(Math.round((10 + fraction * 80) * 10) / 10);
        }

        const yCoords = [];
        for (let r = 0; r < rows; r++) {
            const fraction = rows === 1 ? 0.5 : r / (rows - 1);
            yCoords.push(Math.round((18 + fraction * 64) * 10) / 10);
        }

        let tableIdx = 0;
        for (let r = 0; r < rows && tableIdx < total; r++) {
            for (let c = 0; c < cols && tableIdx < total; c++) {
                const table = sorted[tableIdx++];
                result[table.id] = { x: xCoords[c], y: yCoords[r] };
            }
        }
    }

    return result;
}

function parsePosition(table, index, total, fallbackGrid = {}) {
    if (table?.notes && typeof table.notes === "string" && table.notes.trim().startsWith("{")) {
        try {
            const parsed = JSON.parse(table.notes);
            if (typeof parsed.x === "number" && typeof parsed.y === "number") {
                return { x: parsed.x, y: parsed.y };
            }
        } catch {
            // fallback
        }
    }
    if (fallbackGrid && fallbackGrid[table?.id]) {
        return fallbackGrid[table.id];
    }
    return { x: 25, y: 35 };
}

// Generate chair positions around a circular table with dynamic scaling
function renderChairs(capacity = 10, scale = 1.0) {
    const chairCount = Math.min(12, Math.max(4, capacity || 10));
    const radius = Math.max(18, Math.round(46 * scale));
    const dotSize = Math.max(4, Math.round(9 * scale));
    const chairs = [];

    for (let i = 0; i < chairCount; i++) {
        const angle = (i / chairCount) * 2 * Math.PI - Math.PI / 2;
        const x = Math.round(Math.cos(angle) * radius);
        const y = Math.round(Math.sin(angle) * radius);
        chairs.push(
            <span
                key={i}
                className="sfp-chair-dot"
                style={{
                    width: `${dotSize}px`,
                    height: `${dotSize}px`,
                    left: `calc(50% + ${x}px - ${dotSize / 2}px)`,
                    top: `calc(50% + ${y}px - ${dotSize / 2}px)`,
                }}
            />
        );
    }
    return chairs;
}

export function SeatingFloorPlan({
    tables = [],
    assignmentsByTable = new Map(),
    onSavePositions,
    onReloadLayout,
    onAssignTable,
    onDirtyChange,
    layout,
    onCreateTable,
    onRequestCreate,
    invitationId = null,
    saving = false,
    readOnly = false,
    highlightTableName = "",
    highlightTableId = null,
}) {
    const uiCopy = useUiCopy();
    const { text: t, lang } = useBackendMessages('floorPlan');
    const label = (english, khmer) => lang === 'en' ? english : khmer;
    const [positions, setPositions] = useState({});
    const [isDirty, setIsDirty] = useState(false);
    const [saveError, setSaveError] = useState("");
    const [positionElement, setPositionElement] = useState("stage");
    const [selectedTableId, setSelectedTableId] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [newTableName, setNewTableName] = useState("");
    const [newTableLabel, setNewTableLabel] = useState("");
    const [newCapacity, setNewCapacity] = useState(10);
    const [collidingTableId, setCollidingTableId] = useState(null);
    const [canvasTheme, setCanvasTheme] = useState("light"); // "light" (Architectural) | "dark" (Night Ballroom)
    const [zoom, setZoom] = useState(1);
    const viewportRef = useRef(null);
    const dirtyRef = useRef(false);
    useEffect(() => {
        dirtyRef.current = isDirty;
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    // Dynamic Table Scale: 1.0 (<=30 tables), 0.82 (31-50), 0.68 (51-75), 0.54 (76-100+)
    const tableScale = useMemo(() => {
        const count = tables.length;
        if (count <= 30) return 1.0;
        if (count <= 50) return 0.82;
        if (count <= 75) return 0.68;
        return 0.54;
    }, [tables.length]);

    // Draggable & Customizable Venue Elements (Stage, Walkway, Entrance)
    const [venueLayout, setVenueLayout] = useState(() => {
        try {
            if (layout?.data?.venue) return layout.data.venue;
            if (invitationId) {
                const saved = localStorage.getItem(`koupreng_venue_layout_${invitationId}`);
                if (saved) return JSON.parse(saved);
            }
        } catch {
            // ignore
        }
        return {
            stage: { x: 50, y: 9 },
            entrance: { x: 50, y: 92 },
            walkway: { x: 50, y: 51, orientation: "vertical", enabled: true },
        };
    });

    // Unified drag target: { type: 'table', id } | { type: 'stage' } | { type: 'entrance' } | { type: 'walkway' }
    const [dragTarget, setDragTarget] = useState(null);
    const canvasRef = useRef(null);
    const dragStartRef = useRef({ clientX: 0, clientY: 0, initialX: 0, initialY: 0 });

    // Refs for buttery smooth dragging without re-attaching event listeners on every tick
    const positionsRef = useRef(positions);
    const tableScaleRef = useRef(tableScale);
    const venueLayoutRef = useRef(venueLayout);

    useEffect(() => { venueLayoutRef.current = venueLayout; }, [venueLayout]);

    useEffect(() => {
        positionsRef.current = positions;
    }, [positions]);

    useEffect(() => {
        tableScaleRef.current = tableScale;
    }, [tableScale]);

    // Initialize positions on tables load
    useEffect(() => {
        const defaultGrid = calculateAutoArrangePositions(tables, venueLayoutRef.current);
        const init = {};
        tables.forEach((t, i) => {
            init[t.id] = parsePosition(t, i, tables.length, defaultGrid);
        });
        setPositions(current => Object.fromEntries(tables.map(table => [table.id,
            dirtyRef.current && current[table.id] ? current[table.id] : layout?.data?.positions?.[table.id] || init[table.id]
        ])));
        if (!dirtyRef.current && layout?.data?.venue) setVenueLayout(layout.data.venue);
    }, [tables, layout]);

    useEffect(() => {
        if (!isDirty) return;
        const warn = event => { event.preventDefault(); event.returnValue = ''; };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [isDirty]);

    const moveElement = (target, coordinate, value) => {
        if (readOnly || !Number.isFinite(value)) return;
        const isTable = target.startsWith("table:");
        const key = isTable ? target.slice(6) : target;
        const min = coordinate === "x" ? (isTable ? 3 : key === "walkway" ? 5 : 10) : key === "walkway" ? 5 : 4;
        const max = coordinate === "x" ? (isTable ? 97 : key === "walkway" ? 95 : 90) : key === "walkway" ? 95 : 96;
        const next = Math.round(Math.max(min, Math.min(max, value)) * 10) / 10;
        if (isTable) {
            setPositions((prev) => ({ ...prev, [key]: { ...prev[key], [coordinate]: next } }));
        } else {
            setVenueLayout((prev) => ({ ...prev, [key]: { ...prev[key], [coordinate]: next } }));
        }
        setIsDirty(true);
        setSaveError("");
    };

    const handlePositionKey = (event, target) => {
        if (readOnly || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const isTable = target.startsWith("table:");
        const position = isTable ? positions[target.slice(6)] : venueLayout[target];
        if (!position) return;
        setPositionElement(target);
        const axis = ["ArrowLeft", "ArrowRight"].includes(event.key) ? "x" : "y";
        const sign = ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 1;
        moveElement(target, axis, position[axis] + sign * (event.shiftKey ? 5 : 1));
    };
    const selectedPosition = positionElement.startsWith("table:")
        ? positions[positionElement.slice(6)] : venueLayout[positionElement];

    // Drag start for tables
    const handleStartDragTable = (e, tableId) => {
        if (readOnly) {
            setSelectedTableId(tableId);
            return;
        }
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const currentPos = positions[tableId] || { x: 50, y: 50 };
        dragStartRef.current = {
            clientX,
            clientY,
            initialX: currentPos.x,
            initialY: currentPos.y,
        };
        setDragTarget({ type: "table", id: tableId });
    };

    // Drag start for venue elements (stage, walkway, entrance)
    const handleStartDragVenue = (e, elementKey) => {
        if (readOnly) return;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const currentPos = venueLayout[elementKey] || { x: 50, y: 50 };
        dragStartRef.current = {
            clientX,
            clientY,
            initialX: currentPos.x,
            initialY: currentPos.y,
        };
        setDragTarget({ type: elementKey });
    };

    useEffect(() => {
        if (!dragTarget) return;

        const handleMove = (e) => {
            if (!canvasRef.current) return;
            const rect = canvasRef.current.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;

            const deltaX = ((clientX - dragStartRef.current.clientX) / rect.width) * 100;
            const deltaY = ((clientY - dragStartRef.current.clientY) / rect.height) * 100;

            let nextX = Math.round((dragStartRef.current.initialX + deltaX) * 10) / 10;
            let nextY = Math.round((dragStartRef.current.initialY + deltaY) * 10) / 10;

            if (dragTarget.type === "table") {
                // Free movement across 100% of the ballroom canvas from edge to edge
                nextX = Math.max(3, Math.min(97, nextX));
                nextY = Math.max(4, Math.min(96, nextY));

                // Collision check (Anti-overlap: kom oy jun knea)
                const collisionDist = Math.max(6.0, 11.0 * tableScaleRef.current);
                const isColliding = hasCollision(nextX, nextY, positionsRef.current, dragTarget.id, collisionDist);
                setCollidingTableId(isColliding ? dragTarget.id : null);

                setPositions((prev) => ({
                    ...prev,
                    [dragTarget.id]: { x: nextX, y: nextY },
                }));
                setIsDirty(true);
            } else if (dragTarget.type === "stage") {
                nextX = Math.max(10, Math.min(90, nextX));
                nextY = Math.max(4, Math.min(96, nextY));
                setVenueLayout((prev) => ({ ...prev, stage: { x: nextX, y: nextY } }));
                setIsDirty(true);
            } else if (dragTarget.type === "entrance") {
                nextX = Math.max(10, Math.min(90, nextX));
                nextY = Math.max(4, Math.min(96, nextY));
                setVenueLayout((prev) => ({ ...prev, entrance: { x: nextX, y: nextY } }));
                setIsDirty(true);
            } else if (dragTarget.type === "walkway") {
                nextX = Math.max(5, Math.min(95, nextX));
                nextY = Math.max(5, Math.min(95, nextY));
                setVenueLayout((prev) => ({ ...prev, walkway: { ...prev.walkway, x: nextX, y: nextY } }));
                setIsDirty(true);
            }
        };

        const handleEnd = () => {
            if (dragTarget?.type === 'table') setSelectedTableId(dragTarget.id);
            // On drop: if table overlaps another table, gently push it to safe clearance
            if (dragTarget?.type === "table") {
                const currentPos = positionsRef.current[dragTarget.id];
                if (currentPos) {
                    const otherTables = Object.entries(positionsRef.current).filter(
                        ([id]) => String(id) !== String(dragTarget.id)
                    );
                    let closest = null;
                    let minDist = 999;
                    for (const [, otherPos] of otherTables) {
                        const d = Math.hypot(currentPos.x - otherPos.x, currentPos.y - otherPos.y);
                        if (d < minDist) {
                            minDist = d;
                            closest = otherPos;
                        }
                    }
                    const dropThreshold = Math.max(6.5, 11.5 * tableScaleRef.current);
                    const safeClearance = Math.max(7.2, 12.5 * tableScaleRef.current);
                    if (closest && minDist < dropThreshold) {
                        const angle = Math.atan2(currentPos.y - closest.y, currentPos.x - closest.x) || (Math.PI / 4);
                        const safeX = Math.max(
                            3,
                            Math.min(97, Math.round((closest.x + Math.cos(angle) * safeClearance) * 10) / 10)
                        );
                        const safeY = Math.max(
                            4,
                            Math.min(96, Math.round((closest.y + Math.sin(angle) * safeClearance) * 10) / 10)
                        );
                        setPositions((prev) => ({
                            ...prev,
                            [dragTarget.id]: { x: safeX, y: safeY },
                        }));
                    }
                }
            }
            setCollidingTableId(null);
            setDragTarget(null);
        };

        window.addEventListener("mousemove", handleMove);
        window.addEventListener("mouseup", handleEnd);
        window.addEventListener("touchmove", handleMove, { passive: false });
        window.addEventListener("touchend", handleEnd);

        return () => {
            window.removeEventListener("mousemove", handleMove);
            window.removeEventListener("mouseup", handleEnd);
            window.removeEventListener("touchmove", handleMove);
            window.removeEventListener("touchend", handleEnd);
        };
    }, [dragTarget]);

    // Auto arrange into clean symmetrical multi-column rows flanking the walkway (like Canva grid)
    const handleAutoArrange = () => {
        const arranged = calculateAutoArrangePositions(tables, venueLayout);
        setPositions(arranged);
        setIsDirty(true);
    };

    const handleSave = async () => {
        if (!onSavePositions) return;
        setSaveError("");
        try {
            if (invitationId && layout === undefined) {
                localStorage.setItem(`koupreng_venue_layout_${invitationId}`, JSON.stringify(venueLayout));
            }
            const saved = await onSavePositions(positions, venueLayout);
            if (saved !== false) setIsDirty(false);
        } catch (error) {
            setSaveError(error.message || "Could not save floor plan. Your edits are retained.");
        }
    };

    const handleQuickAddTable = async (e) => {
        e.preventDefault();
        if (!newTableName.trim() || !onCreateTable) return;
        // Non-overlapping position calculation with tableScale (kom oy jun knea)
        const defaultPos = findNonOverlappingPosition(positions, tables.length, tableScale);
        await onCreateTable({
            tableName: newTableName.trim(),
            tableLabel: newTableLabel.trim(),
            capacity: Number(newCapacity) || 10,
            notes: JSON.stringify(defaultPos),
        });
        setShowAddModal(false);
        setNewTableName("");
        setNewTableLabel("");
        setNewCapacity(10);
    };

    const selectedTable = useMemo(() => {
        return tables.find((t) => t.id === selectedTableId);
    }, [tables, selectedTableId]);

    const selectedGuests = useMemo(() => {
        if (!selectedTableId) return [];
        return assignmentsByTable.get(selectedTableId) || [];
    }, [assignmentsByTable, selectedTableId]);

    return (
        <div className="sfp-container">
            {/* Toolbar (Only for Host Edit mode) */}
            {!readOnly && (
                <div className="sfp-toolbar">
                    <div className="sfp-toolbar__left">
                        <div className="sfp-toolbar__title">
                            <Sparkles size={16} strokeWidth={1.75} style={{ color: "#b98b42" }} aria-hidden="true" />
                            <span>{t('title')}</span>
                        </div>
                        {isDirty && (
                            <span className="sfp-badge-dirty">{t('unsaved')}</span>
                        )}
                    </div>

                    <div className="sfp-toolbar__actions">
                        <button className="sfp-btn sfp-btn--outline" type="button" aria-label={label('Zoom out', 'បង្រួម')} onClick={() => setZoom(value => Math.max(.5, value - .25))} disabled={zoom <= .5}>−</button>
                        <span aria-live="polite">{Math.round(zoom * 100)}%</span>
                        <button className="sfp-btn sfp-btn--outline" type="button" aria-label={label('Zoom in', 'ពង្រីក')} onClick={() => setZoom(value => Math.min(2, value + .25))} disabled={zoom >= 2}>+</button>
                        <button className="sfp-btn sfp-btn--outline" type="button" onClick={() => { setZoom(1); viewportRef.current?.scrollTo?.(0, 0); }}>{label('Fit view', 'ទិដ្ឋភាពពេញ')}</button>
                        <details className="sfp-options"><summary>{label('Venue options', 'ជម្រើសសាល')}</summary><div className="sfp-options-content">
                        {/* Walkway orientation controls */}
                        <div className="sfp-segmented" title={t('walkway')}>
                            <span style={{ fontSize: "0.725rem", fontWeight: 800, color: "#78716c", padding: "0 4px" }}>
                                {t('walkway')}
                            </span>
                            <button
                                type="button"
                                className={`sfp-seg-btn ${
                                    venueLayout.walkway.orientation === "vertical" &&
                                    venueLayout.walkway.enabled !== false
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() => {
                                    setVenueLayout((prev) => ({
                                        ...prev,
                                        walkway: { ...prev.walkway, orientation: "vertical", enabled: true },
                                    }));
                                    setIsDirty(true);
                                }}
                            >
                                {t('vertical')}
                            </button>
                            <button
                                type="button"
                                className={`sfp-seg-btn ${
                                    venueLayout.walkway.orientation === "horizontal" &&
                                    venueLayout.walkway.enabled !== false
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() => {
                                    setVenueLayout((prev) => ({
                                        ...prev,
                                        walkway: { ...prev.walkway, orientation: "horizontal", enabled: true },
                                    }));
                                    setIsDirty(true);
                                }}
                            >
                                {t('horizontal')}
                            </button>
                            <button
                                type="button"
                                className={`sfp-seg-btn ${venueLayout.walkway.enabled === false ? "active" : ""}`}
                                onClick={() => {
                                    setVenueLayout((prev) => ({
                                        ...prev,
                                        walkway: { ...prev.walkway, enabled: false },
                                    }));
                                    setIsDirty(true);
                                }}
                            >
                                {t('off')}
                            </button>
                        </div>

                        {/* Table Density & Counter Badge */}
                        <div className="sfp-tables-counter-badge" title={t('tables')}>
                            <Utensils size={16} strokeWidth={1.75} aria-hidden="true" />
                            <span>{tables.length} {t('tables')}</span>
                        </div>

                        {/* Canvas Theme Toggle */}
                        <button
                            type="button"
                            className="sfp-btn sfp-btn--outline sfp-btn--theme"
                            onClick={() => setCanvasTheme((t) => (t === "light" ? "dark" : "light"))}
                            title={t('theme')}
                        >
                            <span>{t(canvasTheme === 'light' ? 'dark' : 'light')}</span>
                        </button>

                        </div></details>
                        {onCreateTable && (
                            <button
                                type="button"
                                className="sfp-btn sfp-btn--add"
                                onClick={() => {
                                    if (onRequestCreate) { onRequestCreate(); return; }
                                    setNewTableName(`តុ ${tables.length + 1}`);
                                    setShowAddModal(true);
                                }}
                            >
                                <PlusCircle size={18} strokeWidth={1.75} aria-hidden="true" />
                                <span>{t('add')}</span>
                            </button>
                        )}

                        <button
                            type="button"
                            className="sfp-btn sfp-btn--outline"
                            onClick={handleAutoArrange}
                            title={t('arrange')}
                            disabled={tables.length === 0}
                        >
                            <RefreshCw size={16} strokeWidth={1.75} aria-hidden="true" />
                            <span>{t('arrange')}</span>
                        </button>

                        <button
                            type="button"
                            className={`sfp-btn ${isDirty ? "sfp-btn--save-dirty" : "sfp-btn--primary"}`}
                            onClick={handleSave}
                            disabled={saving || !isDirty || layout === null}
                        >
                            <Save size={16} strokeWidth={1.75} aria-hidden="true" />
                            <span>{t(saving ? 'saving' : 'save')}</span>
                        </button>
                    </div>
                </div>
            )}

            {!readOnly && (
                <details className="sfp-advanced"><summary>{label('Advanced positioning', 'កំណត់ទីតាំងលម្អិត')}</summary><fieldset className="sfp-position-controls">
                    <legend>{t('positions')}</legend>
                    <label>{t('element')}
                        <select value={positionElement} onChange={(e) => setPositionElement(e.target.value)}>
                            <option value="stage">{t('stage')}</option>
                            <option value="entrance">{t('entrance')}</option>
                            <option value="walkway">{t('walkway')}</option>
                            {tables.map((table) => <option key={table.id} value={`table:${table.id}`}>{table.tableName}</option>)}
                        </select>
                    </label>
                    {["x", "y"].map((axis) => <label key={axis}>{axis.toUpperCase()} {t('position')}
                        <input type="number" step="0.1" min="0" max="100" value={selectedPosition?.[axis] ?? ""}
                            onChange={(e) => { if (e.target.value !== "") moveElement(positionElement, axis, Number(e.target.value)); }} />
                    </label>)}
                    <small>{label('Arrow keys move a focused element 1%. Shift + arrow moves 5%.', 'គ្រាប់ចុចព្រួញផ្លាស់ទី ១%។ Shift និងព្រួញផ្លាស់ទី ៥%។')}</small>
                </fieldset></details>
            )}
            {!readOnly && <div className="sfp-save-status" role="status"><span>{saving ? label('Saving…', 'កំពុងរក្សាទុក…') : isDirty ? label('Unsaved layout changes', 'ប្លង់មិនទាន់រក្សាទុក') : layout?.version > 0 ? label('Saved to event', 'បានរក្សាទុកទៅកម្មវិធី') : layout === null ? label('Cloud layout unavailable. Reload to retry.', 'មិនអាចទាញយកប្លង់ពីម៉ាស៊ីនមេ។ សូមទាញយកឡើងវិញ។') : layout === undefined ? label('Venue decorations are stored on this device.', 'ការតុបតែងសាលរក្សាទុកក្នុងឧបករណ៍នេះ។') : label('Layout has not been saved to event yet.', 'ប្លង់មិនទាន់បានរក្សាទុកទៅកម្មវិធី។')}</span>{onReloadLayout && <button type="button" className="sfp-btn sfp-btn--outline" disabled={saving} onClick={async () => {
                if (isDirty) {
                    const ok = await feedback.confirm({
                        title: label('Reload saved layout', 'ទាញយកប្លង់ដែលរក្សាទុក'),
                        message: label('Discard local layout edits and reload the saved event layout?', 'បោះបង់ការកែប្លង់ ហើយទាញយកប្លង់ដែលបានរក្សាទុកវិញ?'),
                        confirmText: label('Reload', 'ទាញយកឡើងវិញ'),
                        cancelText: label('Cancel', 'បោះបង់'),
                        destructive: true,
                    });
                    if (!ok) return;
                }
                await Promise.resolve(onReloadLayout());
                dirtyRef.current = false;
                setIsDirty(false);
                setSaveError('');
            }}>{label('Reload saved layout', 'ទាញយកប្លង់ដែលរក្សាទុក')}</button>}</div>}
            {saveError && <p role="alert">{saveError}</p>}

            {/* Quick Add Table Modal */}
            {showAddModal && (
                <div className="sfp-add-modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="sfp-add-modal-box" onClick={(e) => e.stopPropagation()}>
                        <div className="sfp-add-modal-head">
                            <h4>{uiCopy("➕ បន្ថែមតុថ្មីលើប្លង់សាលការ", "➕ Add table to floor plan")}</h4>
                            <button type="button" className="sfp-detail-close" onClick={() => setShowAddModal(false)}>
                                <X size={16} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                        </div>
                        <form onSubmit={handleQuickAddTable} className="sfp-add-form">
                            <div className="sfp-field">
                                <label>{uiCopy("ឈ្មោះតុ *", "Table name *")}</label>
                                <input
                                    type="text"
                                    required
                                    placeholder={uiCopy("ឧ. តុ ១, ភ្ញៀវកិត្តិយស ១", "e.g. Table 1, VIP 1")}
                                    value={newTableName}
                                    onChange={(e) => setNewTableName(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <div className="sfp-field">
                                <label>{uiCopy("ស្លាកសម្គាល់", "Label")}</label>
                                <input
                                    type="text"
                                    placeholder={uiCopy("ឧ. ក្រុមគ្រួសារ មិត្តវិទ្យាល័យ", "e.g. Family, school friends")}
                                    value={newTableLabel}
                                    onChange={(e) => setNewTableLabel(e.target.value)}
                                />
                            </div>
                            <div className="sfp-field">
                                <label>{uiCopy("ចំនួនកៅអី", "Capacity")}</label>
                                <input
                                    type="number"
                                    min="1"
                                    max="30"
                                    value={newCapacity}
                                    onChange={(e) => setNewCapacity(e.target.value)}
                                />
                            </div>
                            <div className="sfp-form-actions">
                                <button type="button" className="sfp-btn sfp-btn--outline" onClick={() => setShowAddModal(false)}>
                                    {uiCopy("បោះបង់", "Cancel")}
                                </button>
                                <button type="submit" className="sfp-btn sfp-btn--primary" disabled={saving || !newTableName.trim()}>
                                    {saving ? uiCopy("កំពុងបន្ថែម...", "Adding...") : uiCopy("ដាក់តុលើប្លង់ភ្លាម", "Add table to plan")}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Interactive Ballroom Canvas */}
            <div className={`sfp-studio ${selectedTable ? 'has-selection' : ''}`}><div className="sfp-viewport" ref={viewportRef}><div
                className={`sfp-canvas-wrapper sfp-canvas--${canvasTheme}`}
                style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
                ref={canvasRef}
                onClick={(e) => {
                    if (e.target === canvasRef.current) {
                        setSelectedTableId(null);
                    }
                }}
            >
                {/* 1. Draggable Main Stage */}
                <div
                    className={`sfp-stage ${!readOnly ? "is-draggable" : ""} ${
                        dragTarget?.type === "stage" ? "is-dragging" : ""
                    }`}
                    style={{
                        left: `${venueLayout.stage.x}%`,
                        top: `${venueLayout.stage.y}%`,
                    }}
                    role={readOnly ? undefined : "button"}
                    tabIndex={readOnly ? undefined : 0}
                    aria-label={readOnly ? undefined : t('moveStage')}
                    onKeyDown={(e) => handlePositionKey(e, "stage")}
                    onMouseDown={(e) => handleStartDragVenue(e, "stage")}
                    onTouchStart={(e) => handleStartDragVenue(e, "stage")}
                >
                    <span className="sfp-stage__title">
                        <span>{t('stage')}</span>
                        {!readOnly && <span className="sfp-drag-handle-hint" aria-hidden="true">{t('drag')}</span>}
                    </span>
                    <span className="sfp-stage__sub" aria-hidden="true">{t('stageHint')}</span>
                </div>

                {/* 2. Draggable & Orientable Red Carpet Walkway */}
                {venueLayout.walkway.enabled !== false && (
                    <div
                        className={`sfp-walkway ${
                            venueLayout.walkway.orientation === "horizontal"
                                ? "sfp-walkway--horizontal"
                                : "sfp-walkway--vertical"
                        } ${!readOnly ? "is-draggable" : ""} ${
                            dragTarget?.type === "walkway" ? "is-dragging" : ""
                        }`}
                        style={{
                            left: `${venueLayout.walkway.x}%`,
                            top: `${venueLayout.walkway.y}%`,
                        }}
                        role={readOnly ? undefined : "button"}
                        tabIndex={readOnly ? undefined : 0}
                        aria-label={readOnly ? undefined : t('moveWalkway')}
                        onKeyDown={(e) => handlePositionKey(e, "walkway")}
                        onMouseDown={(e) => handleStartDragVenue(e, "walkway")}
                        onTouchStart={(e) => handleStartDragVenue(e, "walkway")}
                    >
                        <span className="sfp-walkway__label">
                            <span>{t('walkway')}</span>
                            {!readOnly && <span className="sfp-drag-handle-hint" aria-hidden="true">{t('drag')}</span>}
                        </span>
                    </div>
                )}

                {/* 3. Draggable Entrance */}
                <div
                    className={`sfp-entrance ${!readOnly ? "is-draggable" : ""} ${
                        dragTarget?.type === "entrance" ? "is-dragging" : ""
                    }`}
                    style={{
                        left: `${venueLayout.entrance.x}%`,
                        top: `${venueLayout.entrance.y}%`,
                    }}
                    role={readOnly ? undefined : "button"}
                    tabIndex={readOnly ? undefined : 0}
                    aria-label={readOnly ? undefined : t('moveEntrance')}
                    onKeyDown={(e) => handlePositionKey(e, "entrance")}
                    onMouseDown={(e) => handleStartDragVenue(e, "entrance")}
                    onTouchStart={(e) => handleStartDragVenue(e, "entrance")}
                >
                    <span>
                        {t('entrance')}
                        {!readOnly && <span className="sfp-drag-handle-hint" aria-hidden="true">{t('drag')}</span>}
                    </span>
                </div>

                {/* Empty State when 0 tables */}
                {!readOnly && tables.length === 0 && (
                    <div className="sfp-canvas-empty">
                        <div className="sfp-canvas-empty__icon-wrap">
                            <Utensils size={16} strokeWidth={1.75} aria-hidden="true" />
                        </div>
                        <h3>{uiCopy("ប្លង់សាលការទទេ", "Empty floor plan")}</h3>
                        <p>
                            {uiCopy("សូមចុចប៊ូតុងខាងក្រោមដើម្បីបង្កើតតុដំបូង ហើយអូសដាក់ទីតាំងលើប្លង់សាលការ។", "Create your first table below, then drag it into place on the floor plan.")}
                        </p>
                        <button
                            type="button"
                            className="sfp-btn sfp-btn--add sfp-btn--lg"
                            onClick={() => {
                                setNewTableName("តុ ១");
                                setShowAddModal(true);
                            }}
                        >
                            <PlusCircle size={19} strokeWidth={1.75} aria-hidden="true" />
                            <span>{uiCopy("+ បន្ថែមតុដំបូងឥឡូវនេះ", "+ Add your first table")}</span>
                        </button>
                    </div>
                )}

                {/* 4. Tables with Collision Warning & Dynamic Scaling */}
                {tables.map((table) => {
                    const pos = positions[table.id] || { x: 50, y: 50 };
                    const isDragging = dragTarget?.type === "table" && dragTarget.id === table.id;
                    const isColliding = collidingTableId === table.id;
                    const assigned = table.assignedSeats || 0;
                    const cap = table.capacity || 10;
                    const isFull = assigned >= cap;
                    const isEmpty = assigned === 0;

                    // Match highlight for guest view
                    const isHighlighted =
                        (highlightTableId && String(table.id) === String(highlightTableId)) ||
                        (highlightTableName &&
                            (table.tableName?.trim() === highlightTableName?.trim() ||
                                table.tableLabel?.trim() === highlightTableName?.trim()));

                    return (
                        <div
                            key={table.id}
                            className={`sfp-table-node ${isDragging ? "is-dragging" : ""} ${
                                isColliding ? "is-colliding" : ""
                            } ${readOnly ? "is-readonly" : ""} ${isHighlighted ? "is-highlighted" : ""} ${
                                isFull ? "status-full" : isEmpty ? "status-empty" : ""
                            }`}
                            style={{
                                left: `${pos.x}%`,
                                top: `${pos.y}%`,
                                width: `${Math.round(82 * tableScale)}px`,
                                height: `${Math.round(82 * tableScale)}px`,
                            }}
                            role="button"
                            aria-pressed={selectedTableId === table.id}
                            tabIndex={0}
                            aria-label={`${t(readOnly ? 'viewTable' : 'moveTable')} ${table.tableName}`}
                            onKeyDown={(e) => {
                                if (["Enter", " "].includes(e.key)) { e.preventDefault(); setSelectedTableId(table.id); }
                                else handlePositionKey(e, `table:${table.id}`);
                            }}
                            onMouseDown={(e) => handleStartDragTable(e, table.id)}
                            onTouchStart={(e) => handleStartDragTable(e, table.id)}
                        >
                            {/* Collision Warning Tooltip */}
                            {isColliding && (
                                <div className="sfp-collision-tooltip" aria-hidden="true">
                                    {t('collision')}
                                </div>
                            )}

                            {/* Highlight Badge if this is guest's assigned table */}
                            {isHighlighted && (
                                <div className="sfp-highlight-badge" aria-hidden="true">
                                    {t('yourTable')}
                                </div>
                            )}

                            {/* Circular table with chairs */}
                            <div className="sfp-table-circle">
                                {renderChairs(cap, tableScale)}
                                <span
                                    className="sfp-table-name"
                                    style={{
                                        fontSize: tableScale < 0.6 ? "0.62rem" : tableScale < 0.8 ? "0.72rem" : "0.85rem",
                                    }}
                                    title={table.tableName}
                                >
                                    {table.tableName}
                                </span>
                                {table.tableLabel && tableScale >= 0.7 && (
                                    <span className="sfp-table-label" aria-hidden="true" title={table.tableLabel}>
                                        {table.tableLabel}
                                    </span>
                                )}
                                <span
                                    className="sfp-table-cap"
                                    aria-hidden="true"
                                    style={{
                                        fontSize: tableScale < 0.6 ? "0.55rem" : tableScale < 0.8 ? "0.62rem" : "0.68rem",
                                        padding: tableScale < 0.6 ? "1px 3px" : "2px 6px",
                                    }}
                                >
                                    {assigned}/{cap}
                                </span>
                            </div>
                        </div>
                    );
                })}

                </div></div>
                {/* Selected table inspector stays outside the pan/zoom surface. */}
                {selectedTable && (
                    <div className="sfp-detail-panel">
                        <div className="sfp-detail-header">
                            <div>
                                <div className="sfp-detail-title">{selectedTable.tableName}</div>
                                <div className="sfp-detail-sub">
                                    {selectedTable.tableLabel ? `${selectedTable.tableLabel} • ` : ""}
                                    {selectedTable.assignedSeats || 0}/{selectedTable.capacity} {t('seats')}
                                </div>
                            </div>
                            <button
                                type="button"
                                className="sfp-detail-close"
                                onClick={() => setSelectedTableId(null)}
                                title={t('close')} aria-label={t('close')}
                            >
                                <X size={16} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                        </div>

                        <div className="sfp-detail-guests">
                            {selectedGuests.length > 0 ? (
                                selectedGuests.map((assignment) => (
                                    <div key={assignment.id} className="sfp-detail-guest-item">
                                        <span>
                                            {assignment.guestName || "ភ្ញៀវ"}
                                            {assignment.guestGroup ? ` (${assignment.guestGroup})` : ""}
                                        </span>
                                        <strong>{assignment.seatCount || 1} {t('seats')}</strong>
                                    </div>
                                ))
                            ) : (
                                <div style={{ fontSize: "0.8rem", color: "#94a3b8", textAlign: "center", padding: "10px" }}>
                                    {t('noGuests')}
                                </div>
                            )}
                        </div>
                        {!readOnly && onAssignTable && <button type="button" className="sfp-btn sfp-btn--outline" onClick={() => onAssignTable(selectedTable)}>{label('Assign guests', 'ចាត់កន្លែងភ្ញៀវ')}</button>}
                    </div>
                )}
            </div>

            {/* Legend / Guide */}
            <div className="sfp-legend">
                <div className="sfp-legend__item">
                    <span className="sfp-legend__dot sfp-legend__dot--stage" />
                    <span>{t('stage')}</span>
                </div>
                <div className="sfp-legend__item">
                    <span className="sfp-legend__dot sfp-legend__dot--aisle" />
                    <span>{t('walkway')}</span>
                </div>
                <div className="sfp-legend__item">
                    <span className="sfp-legend__dot sfp-legend__dot--table" />
                    <span>{t('available')}</span>
                </div>
                <div className="sfp-legend__item">
                    <span className="sfp-legend__dot sfp-legend__dot--full" />
                    <span>{t('full')}</span>
                </div>
                {(highlightTableName || highlightTableId) && (
                    <div className="sfp-legend__item">
                        <span className="sfp-legend__dot sfp-legend__dot--guest" />
                        <strong>{t('yourTable')}</strong>
                    </div>
                )}
            </div>
        </div>
    );
}

export default SeatingFloorPlan;
