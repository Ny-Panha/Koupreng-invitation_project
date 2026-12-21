import { useState } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Group,
  Image,
  LayoutGrid,
  ListPlus,
  Lock,
  MapPin,
  Music,
  Plus,
  Search,
  Trash2,
  Type,
  Ungroup,
  Video,
} from "lucide-react";
import { optionLabel, resolveNodeStage } from "./creativeEditor";

const icons = { Layout: LayoutGrid, Text: Type, Media: Image, Invitation: Group };
const componentIcons = { GROUP: Group, VIDEO: Video, AUDIO: Music, EVENT_DETAILS: CalendarDays, MAP: MapPin };
const labelFor = (definition, copy) => definition ? copy(definition.label.en, definition.label.km) : "";

function Draggable({ id, data, label, copy }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id, data });
  return <button type="button" ref={setNodeRef} className="cs-drag" data-dragging={isDragging || undefined}
    aria-label={`${copy("Drag", "អូស")} ${label}`} title={copy("Drag or use Space and arrows", "អូស ឬប្រើ Space និងគ្រាប់ចុចព្រួញ")}
    {...attributes} {...listeners}><GripVertical size={16} aria-hidden="true" /></button>;
}

export function ComponentLibrary({ definitions, add, copy }) {
  const [query, setQuery] = useState("");
  const types = definitions.filter(type => `${type.label.en} ${type.label.km} ${type.category} ${optionLabel(type.category, copy)}`.toLowerCase().includes(query.toLowerCase().trim()));
  return <div className="cs-components">
    <label className="cs-search"><Search size={15} aria-hidden="true" /><input placeholder={copy("Search components", "ស្វែងរកធាតុ")}
      aria-label={copy("Search components", "ស្វែងរកធាតុ")} value={query} onChange={event => setQuery(event.target.value)} /></label>
    {Object.entries(Object.groupBy(types, type => type.category)).map(([category, group]) => {
      return <details className="cs-component-group" key={category} open><summary><span>{optionLabel(category, copy)}</span><span className="cs-group-meta"><em>{group.length}</em><ChevronDown size={14} aria-hidden="true" /></span></summary>{group.map(type => {
        const Icon = componentIcons[type.id] || icons[category] || LayoutGrid;
        return (
        <div className="cs-library-row" key={type.id}>
          <button type="button" className="cs-add-component" onClick={() => add(type.id)}>
            <Icon size={16} aria-hidden="true" /><span>{labelFor(type, copy)}</span><Plus size={15} aria-hidden="true" />
          </button>
          <Draggable id={`library-${type.id}`} data={{ type: type.id }} label={labelFor(type, copy)} copy={copy} />
        </div>);
      })}</details>;
    })}
    {!types.length && <p className="cs-muted">{copy("No matching components.", "គ្មានធាតុដែលត្រូវគ្នា។")}</p>}
  </div>;
}

export function Insertion({ parent = null, index, active, canvas = false }) {
  const { setNodeRef, isOver } = useDroppable({ id: canvas ? "canvas" : `position-${parent || "root"}-${index}`, data: { parent, index } });
  return <div ref={setNodeRef} aria-hidden="true" className={canvas ? "cs-canvas-drop" : "cs-insertion"}
    data-active={active || undefined} data-over={isOver || undefined} />;
}

function LayerRows({ nodes, parent, depth, selected, select, definitions, copy, dragging, stageFilter, query, onToggleHidden }) {
  const q = (query || "").trim().toLowerCase();
  return <>
    {nodes.map((node, index) => {
      const definition = definitions[node.type];
      const nodeStage = resolveNodeStage(node);
      if (stageFilter && depth === 0 && nodeStage !== stageFilter) return null;
      const displayLabel = node.props.text || node.props.textKm || labelFor(definition, copy);
      const childMatch = q && (node.children || []).some((child) => {
        const childDef = definitions[child.type];
        return `${child.props?.text || ""} ${child.props?.textKm || ""} ${labelFor(childDef, copy)} ${child.type}`.toLowerCase().includes(q);
      });
      if (q && !`${displayLabel} ${node.type}`.toLowerCase().includes(q) && !childMatch) return null;
      const isLockedClosing = node.type === "CLOSING";
      const isHidden = !isLockedClosing && node.style?.hidden === true;
      return <div key={node.id}>
        <Insertion parent={parent} index={index} active={dragging} />
        <div className="cs-layer-row" style={{ "--cs-level": depth, opacity: isHidden ? 0.55 : 1 }} data-selected={node.id === selected}>
          <button type="button" aria-pressed={node.id === selected} onClick={() => select(node.id)} className="cs-layer-select">
            {definition?.children ? <Group size={16} aria-hidden="true" /> : <span className="cs-layer-dot" aria-hidden="true" />}
            <span>{displayLabel}</span>
            {depth === 0 && (
              <em className="cs-layer-stage-tag">{nodeStage === "cover" ? copy("01 Cover", "០១ គម្រប") : copy("03 Content", "០៣ ខ្លឹមសារ")}</em>
            )}
          </button>
          {onToggleHidden && (
            <button
              type="button"
              className="cs-drag"
              disabled={isLockedClosing}
              aria-label={isLockedClosing ? copy("Required closing section locked", "ផ្នែកបញ្ចប់ចាំបាច់ត្រូវបានចាក់សោ") : (isHidden ? copy("Show layer", "បង្ហាញស្រទាប់") : copy("Hide layer", "លាក់ស្រទាប់"))}
              title={isLockedClosing ? copy("Final Closing section cannot be hidden", "ផ្នែកបញ្ចប់មិនអាចលាក់បានទេ") : (isHidden ? copy("Show layer", "បង្ហាញស្រទាប់") : copy("Hide layer", "លាក់ស្រទាប់"))}
              aria-pressed={isHidden}
              onClick={() => { if (!isLockedClosing) onToggleHidden(node.id); }}
            >
              {isLockedClosing ? <Lock size={14} aria-hidden="true" /> : (isHidden ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />)}
            </button>
          )}
          <Draggable id={node.id} data={{ nodeId: node.id }} label={labelFor(definition, copy)} copy={copy} />
        </div>
        {node.children && <LayerRows nodes={node.children} parent={node.id} depth={depth + 1} selected={selected}
          select={select} definitions={definitions} copy={copy} dragging={dragging} stageFilter={null} query={query} onToggleHidden={onToggleHidden} />}
      </div>;
    })}
    <Insertion parent={parent} index={nodes.length} active={dragging} />
  </>;
}

export function CreativeLayers({ nodes, selected, select, definitions, copy, dragging, actions, stageFilter, onToggleStageFilter, onToggleHidden }) {
  const [layerQuery, setLayerQuery] = useState("");
  const buttons = [
    [ArrowUp, "Move up", "រំកិលឡើង"],
    [ArrowDown, "Move down", "រំកិលចុះ"],
    [Copy, "Duplicate", "ចម្លង"],
    [Group, "Group", "ដាក់ជាក្រុម"],
    [Ungroup, "Ungroup", "ដកក្រុម"],
    [Trash2, "Delete", "លុប"],
  ];
  const handlers = [actions.up, actions.down, actions.duplicate, actions.group, actions.ungroup, actions.remove];
  return <>
    <label className="cs-search">
      <Search size={14} aria-hidden="true" />
      <input
        value={layerQuery}
        onChange={(e) => setLayerQuery(e.target.value)}
        placeholder={copy("Filter layers…", "ត្រងស្រទាប់…")}
        aria-label={copy("Filter layers", "ត្រងស្រទាប់")}
      />
    </label>
    <div className="cs-layer-actions">
      {buttons.map(([Icon, en, km], index) => <button key={en} type="button" aria-label={copy(en, km)} title={copy(en, km)}
        onClick={handlers[index]} disabled={!selected || !handlers[index]}><Icon size={16} aria-hidden="true" /></button>)}
      {actions.insertAbove && (
        <button type="button" onClick={actions.insertAbove} title={copy("Insert section above", "បញ្ចូលផ្នែកខាងលើ")} aria-label={copy("Insert section above", "បញ្ចូលផ្នែកខាងលើ")}>
          <ListPlus size={15} aria-hidden="true" />
          <span className="text-[11px] font-semibold">{copy("Above", "ខាងលើ")}</span>
        </button>
      )}
      {actions.insertBelow && (
        <button type="button" onClick={actions.insertBelow} title={copy("Insert section below", "បញ្ចូលផ្នែកខាងក្រោម")} aria-label={copy("Insert section below", "បញ្ចូលផ្នែកខាងក្រោម")}>
          <ListPlus size={15} aria-hidden="true" />
          <span className="text-[11px] font-semibold">{copy("Below", "ខាងក្រោម")}</span>
        </button>
      )}
    </div>
    {onToggleStageFilter && (
      <div className="cs-tab-row cs-stage-filter-tabs" role="group" aria-label={copy("Layer filter", "ត្រងស្រទាប់")}>
        <button type="button" aria-pressed={Boolean(stageFilter)} onClick={() => onToggleStageFilter(true)}>
          {copy("Active stage", "ដំណាក់កាលសកម្ម")}
        </button>
        <button type="button" aria-pressed={!stageFilter} onClick={() => onToggleStageFilter(false)}>
          {copy("All layers", "ស្រទាប់ទាំងអស់")}
        </button>
      </div>
    )}
    {!nodes.length && <p className="cs-muted">{copy("Add a component to begin.", "បន្ថែមធាតុមួយដើម្បីចាប់ផ្តើម។")}</p>}
    <LayerRows nodes={nodes} depth={0} parent={null} selected={selected} select={select} definitions={definitions} copy={copy} dragging={dragging} stageFilter={stageFilter} query={layerQuery} onToggleHidden={onToggleHidden} />
  </>;
}
