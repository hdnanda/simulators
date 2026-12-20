"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import {
  getPrismGeometry,
  OpticalPin,
  PAPER_HEIGHT_CM,
  PAPER_WIDTH_CM,
  PrismSpec,
  PX_PER_CM,
  Vec2,
} from "@/lib/prismEngine";
import {
  Compass,
  Eraser,
  Eye,
  FilePlus2,
  Hand,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer2,
  Pen,
  Pencil,
  Pin,
  RotateCcw,
  RotateCw,
  Ruler,
  Search,
  Slash,
  Triangle,
  Type,
  Undo2,
} from "lucide-react";

type BoardTool =
  | "interact"
  | "freehand"
  | "line"
  | "dashed"
  | "point"
  | "text"
  | "pin"
  | "eraser";

interface DrawnLine {
  id: string;
  x1: number; // cm
  y1: number;
  x2: number;
  y2: number;
  dashed: boolean;
}

interface DrawnStroke {
  id: string;
  points: Vec2[]; // cm
}

interface DrawnPoint {
  id: string;
  x: number; // cm
  y: number;
  isPinhole?: boolean;
}

interface DrawnText {
  id: string;
  x: number; // cm
  y: number;
  text: string;
}

interface AcrylicRulerState {
  visible: boolean;
  x: number; // center X cm
  y: number; // center Y cm
  angleDeg: number;
  lengthCm: number;
}

interface AcrylicProtractorState {
  visible: boolean;
  x: number; // center crosshair X cm
  y: number; // center crosshair Y cm
  angleDeg: number;
  radiusCm: number;
}

interface PrismDrawingBoardProps {
  prism: PrismSpec;
  onUpdatePrism: (patch: Partial<PrismSpec>) => void;
  pins: OpticalPin[];
  onChangePins: React.Dispatch<React.SetStateAction<OpticalPin[]>>;
  eyeBase: Vec2;
  onChangeEyeBase: (pos: Vec2) => void;
  sightAngleDeg: number;
  onChangeSightAngleDeg: (deg: number) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

const PIN_HEAD_COLORS = [
  { name: "Crimson", hex: "#dc2626" },
  { name: "Cobalt", hex: "#2563eb" },
  { name: "Emerald", hex: "#059669" },
  { name: "Amber", hex: "#d97706" },
];

type DragTarget =
  | { kind: "prism_move"; startPointer: Vec2; origX: number; origY: number }
  | { kind: "prism_rot"; center: Vec2 }
  | { kind: "pin_move"; pinId: string; startPointer: Vec2; origX: number; origY: number }
  | { kind: "eye_move"; startPointer: Vec2; origX: number; origY: number }
  | { kind: "eye_aim" }
  | { kind: "ruler_move"; startPointer: Vec2; origX: number; origY: number }
  | { kind: "ruler_rot" }
  | { kind: "protractor_move"; startPointer: Vec2; origX: number; origY: number }
  | { kind: "protractor_rot" }
  | { kind: "freehand"; points: Vec2[] }
  | { kind: "line"; start: Vec2; cur: Vec2; dashed: boolean; snappedToRuler: boolean }
  | null;

export default function PrismDrawingBoard({
  prism,
  onUpdatePrism,
  pins,
  onChangePins,
  eyeBase,
  onChangeEyeBase,
  sightAngleDeg,
  onChangeSightAngleDeg,
  isFullscreen,
  onToggleFullscreen,
}: PrismDrawingBoardProps) {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [tool, setTool] = useState<BoardTool>("interact");
  const [boardZoom, setBoardZoom] = useState<number>(1);
  const [pinColorIdx, setPinColorIdx] = useState<number>(0);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [pinCounter, setPinCounter] = useState<number>(1);

  // Persistent paper markings (independent of prism/ruler/protractor)
  const [strokes, setStrokes] = useState<DrawnStroke[]>([]);
  const [lines, setLines] = useState<DrawnLine[]>([]);
  const [marks, setMarks] = useState<DrawnPoint[]>([]);
  const [labels, setLabels] = useState<DrawnText[]>([]);
  const [undoStack, setUndoStack] = useState<
    ({ kind: "stroke" } | { kind: "line" } | { kind: "mark" } | { kind: "label" } | { kind: "pin_add"; id: string })[]
  >([]);

  // Inline text label entry box
  const [pendingTextPos, setPendingTextPos] = useState<Vec2 | null>(null);
  const [pendingTextVal, setPendingTextVal] = useState<string>("");

  // Physical transparent drafting instruments
  const [ruler, setRuler] = useState<AcrylicRulerState>({
    visible: true,
    x: 20,
    y: 16.5,
    angleDeg: 0,
    lengthCm: 18,
  });
  const [protractor, setProtractor] = useState<AcrylicProtractorState>({
    visible: false,
    x: 10,
    y: 9.5,
    angleDeg: 0,
    radiusCm: 4.5,
  });
  const [protractorMagnified, setProtractorMagnified] = useState<boolean>(false);

  const [dragState, setDragState] = useState<DragTarget>(null);
  const [panState, setPanState] = useState<{ startX: number; startY: number; scrollL: number; scrollT: number } | null>(null);

  const svgW = PAPER_WIDTH_CM * PX_PER_CM; // 1680
  const svgH = PAPER_HEIGHT_CM * PX_PER_CM; // 800

  const clientToPaperCm = (clientX: number, clientY: number): Vec2 => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((clientX - rect.left) / (rect.width || 1)) * PAPER_WIDTH_CM;
    const y = ((clientY - rect.top) / (rect.height || 1)) * PAPER_HEIGHT_CM;
    return {
      x: Math.max(0.2, Math.min(PAPER_WIDTH_CM - 0.2, x)),
      y: Math.max(0.2, Math.min(PAPER_HEIGHT_CM - 0.2, y)),
    };
  };

  // Optional subtle ruler-edge guidance ONLY when student explicitly places ruler & draws right along its top edge
  const projectOntoRulerEdge = (pt: Vec2): { projected: Vec2; dist: number } => {
    const rad = (ruler.angleDeg * Math.PI) / 180;
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    // Top graduated edge is offset -1.1 cm in ruler-local Y
    const nx = -uy;
    const ny = ux;
    const edgeOriginX = ruler.x + nx * -1.1;
    const edgeOriginY = ruler.y + ny * -1.1;
    const dx = pt.x - edgeOriginX;
    const dy = pt.y - edgeOriginY;
    const along = dx * ux + dy * uy;
    const perp = Math.abs(dx * nx + dy * ny);
    const clampedAlong = Math.max(-ruler.lengthCm / 2, Math.min(ruler.lengthCm / 2, along));
    return {
      projected: {
        x: edgeOriginX + ux * clampedAlong,
        y: edgeOriginY + uy * clampedAlong,
      },
      dist: perp + (Math.abs(along) > ruler.lengthCm / 2 + 0.5 ? 5 : 0),
    };
  };

  const prismGeom = useMemo(() => getPrismGeometry(prism), [prism]);

  const handlePaperPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1) {
      // Middle-mouse pan
      e.preventDefault();
      if (scrollContainerRef.current) {
        setPanState({
          startX: e.clientX,
          startY: e.clientY,
          scrollL: scrollContainerRef.current.scrollLeft,
          scrollT: scrollContainerRef.current.scrollTop,
        });
      }
      return;
    }

    const pt = clientToPaperCm(e.clientX, e.clientY);

    if (tool === "freehand") {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragState({ kind: "freehand", points: [pt] });
    } else if (tool === "line" || tool === "dashed") {
      e.currentTarget.setPointerCapture(e.pointerId);
      let startPt = pt;
      let snappedToRuler = false;
      if (ruler.visible) {
        const edgeCheck = projectOntoRulerEdge(pt);
        if (edgeCheck.dist < 0.42) {
          startPt = edgeCheck.projected;
          snappedToRuler = true;
        }
      }
      setDragState({
        kind: "line",
        start: startPt,
        cur: startPt,
        dashed: tool === "dashed",
        snappedToRuler,
      });
    } else if (tool === "point") {
      setMarks((prev) => [...prev, { id: `mk_${Date.now()}_${Math.random()}`, x: pt.x, y: pt.y }]);
      setUndoStack((prev) => [...prev, { kind: "mark" }]);
    } else if (tool === "text") {
      setPendingTextPos(pt);
      setPendingTextVal("");
    } else if (tool === "pin") {
      const label = `P${pinCounter}`;
      const newPin: OpticalPin = {
        id: `pin_${Date.now()}_${Math.random()}`,
        label,
        x: Number(pt.x.toFixed(2)),
        y: Number(pt.y.toFixed(2)),
        color: PIN_HEAD_COLORS[pinColorIdx].hex,
        shaftHeightCm: 3.4,
      };
      setPinCounter((c) => c + 1);
      onChangePins((prev) => [...prev, newPin]);
      setSelectedPinId(newPin.id);
      setUndoStack((prev) => [...prev, { kind: "pin_add", id: newPin.id }]);
    } else {
      setSelectedPinId(null);
    }
  };

  const handlePaperPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (panState && scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = panState.scrollL - (e.clientX - panState.startX);
      scrollContainerRef.current.scrollTop = panState.scrollT - (e.clientY - panState.startY);
      return;
    }

    if (!dragState) return;
    const pt = clientToPaperCm(e.clientX, e.clientY);

    switch (dragState.kind) {
      case "freehand": {
        const last = dragState.points[dragState.points.length - 1];
        if (Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.08) {
          setDragState({ kind: "freehand", points: [...dragState.points, pt] });
        }
        break;
      }
      case "line": {
        let nextEnd = pt;
        if (dragState.snappedToRuler && ruler.visible) {
          nextEnd = projectOntoRulerEdge(pt).projected;
        }
        setDragState({ ...dragState, cur: nextEnd });
        break;
      }
      case "prism_move": {
        const dx = pt.x - dragState.startPointer.x;
        const dy = pt.y - dragState.startPointer.y;
        onUpdatePrism({
          x: Math.max(2, Math.min(PAPER_WIDTH_CM - 2, dragState.origX + dx)),
          y: Math.max(2, Math.min(PAPER_HEIGHT_CM - 2, dragState.origY + dy)),
        });
        break;
      }
      case "prism_rot": {
        const ang = (Math.atan2(pt.y - dragState.center.y, pt.x - dragState.center.x) * 180) / Math.PI + 90;
        onUpdatePrism({ angleDeg: Number(ang.toFixed(1)) });
        break;
      }
      case "pin_move": {
        const dx = pt.x - dragState.startPointer.x;
        const dy = pt.y - dragState.startPointer.y;
        onChangePins((prev) =>
          prev.map((p) =>
            p.id === dragState.pinId
              ? {
                  ...p,
                  x: Number(Math.max(0.4, Math.min(PAPER_WIDTH_CM - 0.4, dragState.origX + dx)).toFixed(2)),
                  y: Number(Math.max(0.4, Math.min(PAPER_HEIGHT_CM - 0.4, dragState.origY + dy)).toFixed(2)),
                }
              : p
          )
        );
        break;
      }
      case "eye_move": {
        const dx = pt.x - dragState.startPointer.x;
        const dy = pt.y - dragState.startPointer.y;
        onChangeEyeBase({
          x: Number(Math.max(0.6, Math.min(PAPER_WIDTH_CM - 0.6, dragState.origX + dx)).toFixed(2)),
          y: Number(Math.max(0.6, Math.min(PAPER_HEIGHT_CM - 0.6, dragState.origY + dy)).toFixed(2)),
        });
        break;
      }
      case "eye_aim": {
        const ang = (Math.atan2(pt.y - eyeBase.y, pt.x - eyeBase.x) * 180) / Math.PI;
        onChangeSightAngleDeg(Number(ang.toFixed(1)));
        break;
      }
      case "ruler_move": {
        const dx = pt.x - dragState.startPointer.x;
        const dy = pt.y - dragState.startPointer.y;
        setRuler((r) => ({
          ...r,
          x: Math.max(2, Math.min(PAPER_WIDTH_CM - 2, dragState.origX + dx)),
          y: Math.max(1, Math.min(PAPER_HEIGHT_CM - 1, dragState.origY + dy)),
        }));
        break;
      }
      case "ruler_rot": {
        const ang = (Math.atan2(pt.y - ruler.y, pt.x - ruler.x) * 180) / Math.PI;
        setRuler((r) => ({ ...r, angleDeg: Number(ang.toFixed(1)) }));
        break;
      }
      case "protractor_move": {
        const dx = pt.x - dragState.startPointer.x;
        const dy = pt.y - dragState.startPointer.y;
        setProtractor((p) => ({
          ...p,
          x: Math.max(1, Math.min(PAPER_WIDTH_CM - 1, dragState.origX + dx)),
          y: Math.max(1, Math.min(PAPER_HEIGHT_CM - 1, dragState.origY + dy)),
        }));
        break;
      }
      case "protractor_rot": {
        const ang = (Math.atan2(pt.y - protractor.y, pt.x - protractor.x) * 180) / Math.PI;
        setProtractor((p) => ({ ...p, angleDeg: Number(ang.toFixed(1)) }));
        break;
      }
    }
  };

  const handlePaperPointerUp = () => {
    setPanState(null);
    if (!dragState) return;
    if (dragState.kind === "freehand" && dragState.points.length >= 2) {
      setStrokes((prev) => [...prev, { id: `st_${Date.now()}_${Math.random()}`, points: dragState.points }]);
      setUndoStack((prev) => [...prev, { kind: "stroke" }]);
    } else if (dragState.kind === "line") {
      if (Math.hypot(dragState.cur.x - dragState.start.x, dragState.cur.y - dragState.start.y) >= 0.15) {
        setLines((prev) => [
          ...prev,
          {
            id: `ln_${Date.now()}_${Math.random()}`,
            x1: dragState.start.x,
            y1: dragState.start.y,
            x2: dragState.cur.x,
            y2: dragState.cur.y,
            dashed: dragState.dashed,
          },
        ]);
        setUndoStack((prev) => [...prev, { kind: "line" }]);
      }
    }
    setDragState(null);
  };

  const handleRemovePinKeepHole = (pin: OpticalPin, e?: React.MouseEvent) => {
    e?.stopPropagation();
    onChangePins((prev) => prev.filter((p) => p.id !== pin.id));
    setMarks((prev) => [
      ...prev,
      { id: `hole_${Date.now()}_${Math.random()}`, x: pin.x, y: pin.y, isPinhole: true },
    ]);
    setUndoStack((prev) => [...prev, { kind: "mark" }]);
    if (selectedPinId === pin.id) setSelectedPinId(null);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const top = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    if (top.kind === "stroke") setStrokes((prev) => prev.slice(0, -1));
    else if (top.kind === "line") setLines((prev) => prev.slice(0, -1));
    else if (top.kind === "mark") setMarks((prev) => prev.slice(0, -1));
    else if (top.kind === "label") setLabels((prev) => prev.slice(0, -1));
    else if (top.kind === "pin_add") {
      onChangePins((prev) => prev.filter((p) => p.id !== top.id));
    }
  };

  const handleFreshSheet = () => {
    setStrokes([]);
    setLines([]);
    setMarks([]);
    setLabels([]);
    setUndoStack([]);
    onChangePins([]);
    setSelectedPinId(null);
    setPinCounter(1);
    setPendingTextPos(null);
  };

  const handleCommitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingTextPos && pendingTextVal.trim()) {
      setLabels((prev) => [
        ...prev,
        {
          id: `txt_${Date.now()}_${Math.random()}`,
          x: pendingTextPos.x,
          y: pendingTextPos.y,
          text: pendingTextVal.trim(),
        },
      ]);
      setUndoStack((prev) => [...prev, { kind: "label" }]);
    }
    setPendingTextPos(null);
    setPendingTextVal("");
  };

  const strokeToD = (pts: Vec2[]) =>
    pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${(p.x * PX_PER_CM).toFixed(1)} ${(p.y * PX_PER_CM).toFixed(1)}`)
      .join(" ");

  const rulerPxLen = ruler.lengthCm * PX_PER_CM;
  const protR = protractor.radiusCm * PX_PER_CM;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2.5 shadow-xl">
      {/* Apparatus Shelf & Drafting Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-zinc-800 pb-2.5">
        {/* Drawing Tools */}
        <div className="flex items-center gap-1 flex-wrap">
          {[
            { id: "interact" as const, icon: MousePointer2, label: "Move" },
            { id: "freehand" as const, icon: Pencil, label: "Pencil" },
            { id: "line" as const, icon: Slash, label: "Line" },
            { id: "dashed" as const, icon: Minus, label: "Dashed" },
            { id: "point" as const, icon: Pen, label: "Mark" },
            { id: "text" as const, icon: Type, label: "Label" },
            { id: "pin" as const, icon: Pin, label: "Place Pin" },
            { id: "eraser" as const, icon: Eraser, label: "Eraser" },
          ].map((item) => {
            const Icon = item.icon;
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id)}
                className={`px-2 py-1 rounded text-[11px] font-mono font-semibold border transition flex items-center gap-1 ${
                  active
                    ? "bg-amber-500 text-black border-amber-400"
                    : "bg-zinc-950 text-zinc-300 border-zinc-800 hover:bg-zinc-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {tool === "pin" && (
            <div className="flex items-center gap-1 bg-zinc-950 px-1.5 py-1 rounded border border-zinc-800 ml-1">
              {PIN_HEAD_COLORS.map((col, idx) => (
                <button
                  key={col.name}
                  type="button"
                  onClick={() => setPinColorIdx(idx)}
                  className={`w-3.5 h-3.5 rounded-full border ${
                    pinColorIdx === idx ? "border-white scale-110" : "border-zinc-700 opacity-75"
                  }`}
                  style={{ backgroundColor: col.hex }}
                  title={`${col.name} pinhead (cosmetic)`}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-35 text-zinc-200 border border-zinc-700 ml-1"
            title="Undo last marking or pin"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleFreshSheet}
            className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-[11px] font-mono flex items-center gap-1 transition"
            title="Clear all pencil markings, pinholes & pins (keeps same glass prism)"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Fresh Sheet</span>
          </button>
        </div>

        {/* Physical Apparatus Instruments & Zoom Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onUpdatePrism({ mounted: !prism.mounted })}
            className={`px-2 py-1 rounded text-[11px] font-mono border transition flex items-center gap-1 ${
              prism.mounted
                ? "bg-sky-500/20 text-sky-200 border-sky-500/50 font-semibold"
                : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200"
            }`}
            title="Place or remove glass prism from drawing sheet"
          >
            <Triangle className="w-3.5 h-3.5" />
            <span>{prism.mounted ? "Prism: On Sheet" : "Place Prism"}</span>
          </button>

          <button
            type="button"
            onClick={() => setRuler((r) => ({ ...r, visible: !r.visible }))}
            className={`px-2 py-1 rounded text-[11px] font-mono border transition flex items-center gap-1 ${
              ruler.visible
                ? "bg-amber-500/20 text-amber-300 border-amber-500/50 font-semibold"
                : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200"
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Ruler</span>
          </button>

          <button
            type="button"
            onClick={() => setProtractor((p) => ({ ...p, visible: !p.visible }))}
            className={`px-2 py-1 rounded text-[11px] font-mono border transition flex items-center gap-1 ${
              protractor.visible
                ? "bg-amber-500/20 text-amber-300 border-amber-500/50 font-semibold"
                : "bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-zinc-200"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Protractor</span>
          </button>

          {protractor.visible && (
            <button
              type="button"
              onClick={() => setProtractorMagnified((m) => !m)}
              className={`px-2 py-1 rounded text-[11px] font-mono border transition flex items-center gap-1 ${
                protractorMagnified
                  ? "bg-emerald-600/30 text-emerald-300 border-emerald-500/60 font-semibold"
                  : "bg-zinc-950 text-zinc-300 border-zinc-700 hover:bg-zinc-800"
              }`}
              title="Inspect protractor 1° graduations up close"
            >
              <Search className="w-3 h-3" />
              <span>2× Loupe</span>
            </button>
          )}

          {/* Board Zoom */}
          <div className="flex items-center bg-zinc-950 p-0.5 rounded border border-zinc-800 text-[10px] font-mono">
            {[0.8, 1, 1.5, 2].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setBoardZoom(z)}
                className={`px-1.5 py-0.5 rounded ${
                  boardZoom === z ? "bg-amber-500 text-black font-bold" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {z}×
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 text-[11px] font-mono flex items-center gap-1"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-amber-400" /> : <Maximize2 className="w-3.5 h-3.5 text-amber-400" />}
            <span>{isFullscreen ? "Exit" : "Fullscreen"}</span>
          </button>
        </div>
      </div>

      {/* Selected Instrument Quick Fine-Control Strip (No numeric angle or distance leaks!) */}
      <div className="flex items-center justify-between flex-wrap gap-2 bg-zinc-950/80 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-zinc-300">
        <div className="flex items-center gap-3 flex-wrap">
          {prism.mounted && (
            <div className="flex items-center gap-1">
              <span className="text-sky-300 font-semibold">Prism:</span>
              <button
                type="button"
                onClick={() => onUpdatePrism({ angleDeg: prism.angleDeg - 5 })}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
                title="Rotate prism CCW"
              >
                ↺ 5°
              </button>
              <button
                type="button"
                onClick={() => onUpdatePrism({ angleDeg: prism.angleDeg - 0.5 })}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                ↺
              </button>
              <button
                type="button"
                onClick={() => onUpdatePrism({ angleDeg: prism.angleDeg + 0.5 })}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                ↻
              </button>
              <button
                type="button"
                onClick={() => onUpdatePrism({ angleDeg: prism.angleDeg + 5 })}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
                title="Rotate prism CW"
              >
                5° ↻
              </button>
            </div>
          )}

          {ruler.visible && (
            <div className="flex items-center gap-1">
              <span className="text-amber-300 font-semibold">Ruler:</span>
              <button
                type="button"
                onClick={() => setRuler((r) => ({ ...r, angleDeg: r.angleDeg - 5 }))}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                <RotateCcw className="w-3 h-3 inline" />
              </button>
              <button
                type="button"
                onClick={() => setRuler((r) => ({ ...r, angleDeg: r.angleDeg - 0.5 }))}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setRuler((r) => ({ ...r, angleDeg: r.angleDeg + 0.5 }))}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                ›
              </button>
              <button
                type="button"
                onClick={() => setRuler((r) => ({ ...r, angleDeg: r.angleDeg + 5 }))}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                <RotateCw className="w-3 h-3 inline" />
              </button>
            </div>
          )}

          {protractor.visible && (
            <div className="flex items-center gap-1">
              <span className="text-emerald-300 font-semibold">Protractor:</span>
              <button
                type="button"
                onClick={() => setProtractor((p) => ({ ...p, angleDeg: p.angleDeg - 15 }))}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                ↺
              </button>
              <button
                type="button"
                onClick={() => setProtractor((p) => ({ ...p, angleDeg: p.angleDeg - 0.5 }))}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setProtractor((p) => ({ ...p, angleDeg: p.angleDeg + 0.5 }))}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                ›
              </button>
              <button
                type="button"
                onClick={() => setProtractor((p) => ({ ...p, angleDeg: p.angleDeg + 15 }))}
                className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700"
              >
                ↻
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedPinId && (() => {
            const sp = pins.find((p) => p.id === selectedPinId);
            if (!sp) return null;
            return (
              <button
                type="button"
                onClick={() => handleRemovePinKeepHole(sp)}
                className="px-2 py-0.5 rounded bg-rose-950 hover:bg-rose-900 text-rose-200 border border-rose-700 text-[10px]"
              >
                Pull Pin {sp.label} (Leave Mark)
              </button>
            );
          })()}
          <span className="text-zinc-500 text-[10px]">
            Pins on paper: {pins.length} • Marks: {marks.length} • Drag corner handles to rotate instruments
          </span>
        </div>
      </div>

      {/* Scrollable / Pan-Zoomable White Drawing Board Container */}
      <div className="relative rounded-lg border-4 border-[#3f2c1d] bg-[#2a1d13] p-2 shadow-inner">
        <div
          ref={scrollContainerRef}
          className="relative overflow-auto rounded bg-[#f8f7f2] border border-zinc-400"
          style={{ maxHeight: isFullscreen ? "56vh" : "460px" }}
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${svgW} ${svgH}`}
            style={{ width: `${100 * boardZoom}%`, minWidth: "960px" }}
            onPointerDown={handlePaperPointerDown}
            onPointerMove={handlePaperPointerMove}
            onPointerUp={handlePaperPointerUp}
            onPointerLeave={handlePaperPointerUp}
            onPointerCancel={handlePaperPointerUp}
            className={`block h-auto select-none touch-none ${
              tool === "interact"
                ? "cursor-default"
                : tool === "eraser"
                ? "cursor-not-allowed"
                : "cursor-crosshair"
            }`}
          >
            <defs>
              {/* Crisp subtle paper grain background */}
              <linearGradient id={`paper-sheet-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fdfcf8" />
                <stop offset="100%" stopColor="#f3f1ea" />
              </linearGradient>

              {/* Pale optical crown glass tint */}
              <linearGradient id={`prism-glass-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#bae6fd" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.42" />
              </linearGradient>

              {/* Semi-transparent acrylic scale & protractor shading */}
              <linearGradient id={`acrylic-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.42" />
              </linearGradient>
            </defs>

            {/* White Drawing Sheet + 4 Brass Board Clips */}
            <rect x="0" y="0" width={svgW} height={svgH} fill={`url(#paper-sheet-${uid})`} />
            {[
              { x: 24, y: 20 },
              { x: svgW - 24, y: 20 },
              { x: 24, y: svgH - 20 },
              { x: svgW - 24, y: svgH - 20 },
            ].map((clip, i) => (
              <g key={`clip-${i}`} className="pointer-events-none">
                <circle cx={clip.x} cy={clip.y} r="9" fill="#d97706" stroke="#78350f" strokeWidth="1.5" />
                <circle cx={clip.x - 2} cy={clip.y - 2} r="2.5" fill="#fef3c7" opacity="0.7" />
              </g>
            ))}

            {/* ── LAYER 1: PERSISTENT STUDENT PENCIL MARKINGS & PINHOLES ─────────────── */}
            {/* Freehand pencil strokes */}
            {strokes.map((st) => (
              <g
                key={st.id}
                onClick={(e) => {
                  if (tool === "eraser") {
                    e.stopPropagation();
                    setStrokes((prev) => prev.filter((s) => s.id !== st.id));
                  }
                }}
              >
                <path
                  d={strokeToD(st.points)}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="14"
                  className={tool === "eraser" ? "cursor-pointer" : undefined}
                />
                <path
                  d={strokeToD(st.points)}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ))}

            {/* Active freehand preview */}
            {dragState?.kind === "freehand" && dragState.points.length >= 2 && (
              <path
                d={strokeToD(dragState.points)}
                fill="none"
                stroke="#334155"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            )}

            {/* Straight & dashed pencil lines */}
            {lines.map((ln) => (
              <g
                key={ln.id}
                onClick={(e) => {
                  if (tool === "eraser") {
                    e.stopPropagation();
                    setLines((prev) => prev.filter((l) => l.id !== ln.id));
                  }
                }}
              >
                <line
                  x1={ln.x1 * PX_PER_CM}
                  y1={ln.y1 * PX_PER_CM}
                  x2={ln.x2 * PX_PER_CM}
                  y2={ln.y2 * PX_PER_CM}
                  stroke="transparent"
                  strokeWidth="14"
                  className={tool === "eraser" ? "cursor-pointer" : undefined}
                />
                <line
                  x1={ln.x1 * PX_PER_CM}
                  y1={ln.y1 * PX_PER_CM}
                  x2={ln.x2 * PX_PER_CM}
                  y2={ln.y2 * PX_PER_CM}
                  stroke="#1e293b"
                  strokeWidth="1.8"
                  strokeDasharray={ln.dashed ? "8 6" : undefined}
                  strokeLinecap="round"
                />
              </g>
            ))}

            {/* Active straight/dashed line preview */}
            {dragState?.kind === "line" && (
              <line
                x1={dragState.start.x * PX_PER_CM}
                y1={dragState.start.y * PX_PER_CM}
                x2={dragState.cur.x * PX_PER_CM}
                y2={dragState.cur.y * PX_PER_CM}
                stroke="#475569"
                strokeWidth="1.8"
                strokeDasharray={dragState.dashed ? "8 6" : undefined}
                strokeLinecap="round"
              />
            )}

            {/* Pencil marks & leftover pinholes */}
            {marks.map((mk) => (
              <g
                key={mk.id}
                onClick={(e) => {
                  if (tool === "eraser") {
                    e.stopPropagation();
                    setMarks((prev) => prev.filter((m) => m.id !== mk.id));
                  }
                }}
                className={tool === "eraser" ? "cursor-pointer" : undefined}
              >
                <circle cx={mk.x * PX_PER_CM} cy={mk.y * PX_PER_CM} r="10" fill="transparent" />
                {mk.isPinhole ? (
                  <>
                    <circle
                      cx={mk.x * PX_PER_CM}
                      cy={mk.y * PX_PER_CM}
                      r="5.5"
                      fill="none"
                      stroke="#1e293b"
                      strokeWidth="1.3"
                    />
                    <circle cx={mk.x * PX_PER_CM} cy={mk.y * PX_PER_CM} r="1.6" fill="#0f172a" />
                  </>
                ) : (
                  <circle cx={mk.x * PX_PER_CM} cy={mk.y * PX_PER_CM} r="2.6" fill="#1e293b" />
                )}
              </g>
            ))}

            {/* Hand-entered pencil annotations */}
            {labels.map((lb) => (
              <text
                key={lb.id}
                x={lb.x * PX_PER_CM}
                y={lb.y * PX_PER_CM}
                fill="#0f172a"
                fontSize="16"
                fontFamily="monospace"
                fontWeight="700"
                onClick={(e) => {
                  if (tool === "eraser") {
                    e.stopPropagation();
                    setLabels((prev) => prev.filter((l) => l.id !== lb.id));
                  }
                }}
                className={tool === "eraser" ? "cursor-pointer hover:fill-rose-600" : undefined}
              >
                {lb.text}
              </text>
            ))}

            {/* ── LAYER 2: TRANSLUCENT GLASS EQUILATERAL PRISM ──────────────────────── */}
            {prism.mounted && (() => {
              const pts = prismGeom.vertices.map((v) => `${v.x * PX_PER_CM},${v.y * PX_PER_CM}`).join(" ");
              const rotHandlePt = prismGeom.vertices[0];
              return (
                <g>
                  {/* Subtle drop shadow */}
                  <polygon
                    points={pts}
                    fill="rgba(15, 23, 42, 0.14)"
                    transform="translate(5, 5)"
                    className="pointer-events-none"
                  />
                  {/* Transparent beveled glass body (marks underneath stay clearly visible!) */}
                  <polygon
                    points={pts}
                    fill={`url(#prism-glass-${uid})`}
                    stroke="#0284c7"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    style={{ cursor: tool === "interact" ? "grab" : undefined }}
                    onPointerDown={(e) => {
                      if (tool !== "interact") return;
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      const pt = clientToPaperCm(e.clientX, e.clientY);
                      setDragState({
                        kind: "prism_move",
                        startPointer: pt,
                        origX: prism.x,
                        origY: prism.y,
                      });
                    }}
                  />
                  {/* Inner bevel highlight lines */}
                  <polygon
                    points={pts}
                    fill="none"
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="1.0"
                    className="pointer-events-none"
                  />
                  {/* Corner rotation handle (available in Interact mode) */}
                  {tool === "interact" && (
                    <circle
                      cx={rotHandlePt.x * PX_PER_CM}
                      cy={rotHandlePt.y * PX_PER_CM}
                      r="8"
                      fill="#0ea5e9"
                      stroke="#ffffff"
                      strokeWidth="1.8"
                      className="cursor-grab"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        setDragState({
                          kind: "prism_rot",
                          center: { x: prism.x, y: prism.y },
                        });
                      }}
                    >
                      <title>Drag apex handle to rotate prism</title>
                    </circle>
                  )}
                </g>
              );
            })()}

            {/* ── LAYER 3: TRANSPARENT 18 CM MILLIMETER RULER ───────────────────────── */}
            {ruler.visible && (
              <g
                transform={`translate(${ruler.x * PX_PER_CM}, ${ruler.y * PX_PER_CM}) rotate(${ruler.angleDeg})`}
              >
                {/* Acrylic body */}
                <rect
                  x={-rulerPxLen / 2 - 14}
                  y={-1.1 * PX_PER_CM}
                  width={rulerPxLen + 28}
                  height={2.2 * PX_PER_CM}
                  rx="4"
                  fill={`url(#acrylic-${uid})`}
                  stroke="#64748b"
                  strokeWidth="1.4"
                  style={{ cursor: tool === "interact" ? "grab" : undefined }}
                  onPointerDown={(e) => {
                    if (tool !== "interact") return;
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    const pt = clientToPaperCm(e.clientX, e.clientY);
                    setDragState({
                      kind: "ruler_move",
                      startPointer: pt,
                      origX: ruler.x,
                      origY: ruler.y,
                    });
                  }}
                />
                {/* Millimeter & Centimeter graduations along top edge */}
                {Array.from({ length: ruler.lengthCm * 10 + 1 }, (_, mm) => {
                  const tx = -rulerPxLen / 2 + (mm / 10) * PX_PER_CM;
                  const isCm = mm % 10 === 0;
                  const isHalf = !isCm && mm % 5 === 0;
                  const tickH = isCm ? 15 : isHalf ? 10 : 6;
                  return (
                    <g key={mm} className="pointer-events-none">
                      <line
                        x1={tx}
                        y1={-1.1 * PX_PER_CM}
                        x2={tx}
                        y2={-1.1 * PX_PER_CM + tickH}
                        stroke="#0f172a"
                        strokeWidth={isCm ? 1.4 : isHalf ? 1 : 0.6}
                      />
                      {isCm && (
                        <text
                          x={tx}
                          y={-1.1 * PX_PER_CM + 27}
                          fill="#0f172a"
                          fontSize="11"
                          fontFamily="monospace"
                          fontWeight="700"
                          textAnchor="middle"
                        >
                          {mm / 10}
                        </text>
                      )}
                    </g>
                  );
                })}
                {/* Rotation handle at right end of ruler */}
                {tool === "interact" && (
                  <circle
                    cx={rulerPxLen / 2 + 4}
                    cy={0}
                    r="8"
                    fill="#f59e0b"
                    stroke="#18181b"
                    strokeWidth="1.5"
                    className="cursor-grab"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      setDragState({ kind: "ruler_rot" });
                    }}
                  >
                    <title>Drag to rotate ruler</title>
                  </circle>
                )}
              </g>
            )}

            {/* ── LAYER 4: TRANSPARENT 180° SEMICIRCULAR PROTRACTOR ─────────────────── */}
            {protractor.visible && (
              <g
                transform={`translate(${protractor.x * PX_PER_CM}, ${protractor.y * PX_PER_CM}) rotate(${protractor.angleDeg})`}
              >
                {/* Clear semicircular acrylic disk + flat baseline flange */}
                <path
                  d={`M ${-protR} 0 A ${protR} ${protR} 0 0 1 ${protR} 0 L ${protR} 22 L ${-protR} 22 Z`}
                  fill={`url(#acrylic-${uid})`}
                  stroke="#0284c7"
                  strokeWidth="1.5"
                  style={{ cursor: tool === "interact" ? "grab" : undefined }}
                  onPointerDown={(e) => {
                    if (tool !== "interact") return;
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    const pt = clientToPaperCm(e.clientX, e.clientY);
                    setDragState({
                      kind: "protractor_move",
                      startPointer: pt,
                      origX: protractor.x,
                      origY: protractor.y,
                    });
                  }}
                />
                {/* Inner concentric semicircular cutout look */}
                <path
                  d={`M ${-protR * 0.42} 0 A ${protR * 0.42} ${protR * 0.42} 0 0 1 ${protR * 0.42} 0 Z`}
                  fill="rgba(255,255,255,0.22)"
                  stroke="#64748b"
                  strokeWidth="0.9"
                  className="pointer-events-none"
                />
                {/* Straight 0°-180° baseline & central alignment crosshair */}
                <line x1={-protR} y1="0" x2={protR} y2="0" stroke="#0f172a" strokeWidth="1.2" className="pointer-events-none" />
                <line x1="0" y1="-12" x2="0" y2="12" stroke="#dc2626" strokeWidth="1.3" className="pointer-events-none" />
                <circle cx="0" cy="0" r="3.5" fill="none" stroke="#dc2626" strokeWidth="1.2" className="pointer-events-none" />

                {/* 1°, 5°, 10° semicircular graduations + dual outer & inner 0..180 numerals */}
                {Array.from({ length: 181 }, (_, deg) => {
                  const rad = (deg * Math.PI) / 180;
                  const cos = Math.cos(rad);
                  const sin = Math.sin(rad);
                  const isMajor = deg % 10 === 0;
                  const isFive = !isMajor && deg % 5 === 0;
                  const len = isMajor ? 16 : isFive ? 11 : 6;
                  const x1 = -protR * cos;
                  const y1 = -protR * sin;
                  const x2 = -(protR - len) * cos;
                  const y2 = -(protR - len) * sin;

                  return (
                    <g key={deg} className="pointer-events-none">
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#0f172a"
                        strokeWidth={isMajor ? 1.25 : isFive ? 0.85 : 0.45}
                      />
                      {isMajor && (
                        <>
                          {/* Outer scale: 0 (left) -> 180 (right) */}
                          <text
                            x={-(protR - 25) * cos}
                            y={-(protR - 25) * sin}
                            fill="#0f172a"
                            fontSize="8.5"
                            fontFamily="monospace"
                            fontWeight="700"
                            textAnchor="middle"
                            dominantBaseline="central"
                          >
                            {deg}
                          </text>
                          {/* Inner scale: 180 (left) -> 0 (right) */}
                          {deg !== 90 && (
                            <text
                              x={-(protR - 37) * cos}
                              y={-(protR - 37) * sin}
                              fill="#0369a1"
                              fontSize="7.2"
                              fontFamily="monospace"
                              fontWeight="700"
                              textAnchor="middle"
                              dominantBaseline="central"
                            >
                              {180 - deg}
                            </text>
                          )}
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Rotation knob on right baseline */}
                {tool === "interact" && (
                  <circle
                    cx={protR - 6}
                    cy={11}
                    r="8"
                    fill="#10b981"
                    stroke="#064e3b"
                    strokeWidth="1.5"
                    className="cursor-grab"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      setDragState({ kind: "protractor_rot" });
                    }}
                  >
                    <title>Drag to rotate protractor</title>
                  </circle>
                )}
              </g>
            )}

            {/* ── LAYER 5: OPTICAL PINS (Top-Down Insertion Point + Pin Head) ──────── */}
            {pins.map((pin) => {
              const px = pin.x * PX_PER_CM;
              const py = pin.y * PX_PER_CM;
              const isSel = selectedPinId === pin.id;
              return (
                <g
                  key={pin.id}
                  style={{ cursor: tool === "eraser" ? "not-allowed" : "grab" }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (tool === "eraser") {
                      handleRemovePinKeepHole(pin);
                      return;
                    }
                    setSelectedPinId(pin.id);
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    const pt = clientToPaperCm(e.clientX, e.clientY);
                    setDragState({
                      kind: "pin_move",
                      pinId: pin.id,
                      startPointer: pt,
                      origX: pin.x,
                      origY: pin.y,
                    });
                  }}
                >
                  <circle cx={px} cy={py} r="13" fill="transparent" />
                  {isSel && (
                    <circle
                      cx={px}
                      cy={py}
                      r="10"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.6"
                      strokeDasharray="3 2"
                    />
                  )}
                  {/* Shadow of vertical shaft */}
                  <line
                    x1={px}
                    y1={py}
                    x2={px + 8}
                    y2={py + 4}
                    stroke="rgba(15,23,42,0.28)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  {/* Exact paper insertion point */}
                  <circle cx={px} cy={py} r="2.2" fill="#0f172a" />
                  {/* Optical pin head */}
                  <circle cx={px + 2} cy={py - 3} r="5.2" fill={pin.color} stroke="#0f172a" strokeWidth="1" />
                  <circle cx={px + 0.5} cy={py - 4.5} r="1.5" fill="rgba(255,255,255,0.75)" />
                  <text
                    x={px + 10}
                    y={py - 7}
                    fill="#0f172a"
                    fontSize="12"
                    fontFamily="monospace"
                    fontWeight="800"
                  >
                    {pin.label}
                  </text>
                </g>
              );
            })}

            {/* ── LAYER 6: OBSERVER EYE MARKER ON PAPER ────────────────────────────── */}
            {(() => {
              const ex = eyeBase.x * PX_PER_CM;
              const ey = eyeBase.y * PX_PER_CM;
              const rad = (sightAngleDeg * Math.PI) / 180;
              const aimX = ex + Math.cos(rad) * 58;
              const aimY = ey + Math.sin(rad) * 58;
              return (
                <g>
                  {/* Subtle short sightline field-of-view cone (never extends through prism!) */}
                  <line
                    x1={ex}
                    y1={ey}
                    x2={aimX}
                    y2={aimY}
                    stroke="#f59e0b"
                    strokeWidth="1.8"
                    strokeDasharray="4 4"
                    className="pointer-events-none"
                  />
                  {/* Draggable Observer Eye marker */}
                  <g
                    transform={`translate(${ex}, ${ey}) rotate(${sightAngleDeg})`}
                    className="cursor-grab"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      const pt = clientToPaperCm(e.clientX, e.clientY);
                      setDragState({
                        kind: "eye_move",
                        startPointer: pt,
                        origX: eyeBase.x,
                        origY: eyeBase.y,
                      });
                    }}
                  >
                    <circle cx="0" cy="0" r="15" fill="rgba(245,158,11,0.18)" stroke="#d97706" strokeWidth="1.5" />
                    <path
                      d="M -9 0 Q 0 -7 9 0 Q 0 7 -9 0 Z"
                      fill="#ffffff"
                      stroke="#18181b"
                      strokeWidth="1.4"
                    />
                    <circle cx="2" cy="0" r="3" fill="#0f172a" />
                  </g>
                  {/* Aim direction knob */}
                  <circle
                    cx={aimX}
                    cy={aimY}
                    r="6"
                    fill="#f59e0b"
                    stroke="#18181b"
                    strokeWidth="1.3"
                    className="cursor-grab"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      setDragState({ kind: "eye_aim" });
                    }}
                  >
                    <title>Drag to rotate observer viewing direction</title>
                  </circle>
                </g>
              );
            })()}
          </svg>

          {/* Inline Text Annotation Prompt */}
          {pendingTextPos && (
            <form
              onSubmit={handleCommitText}
              style={{
                left: `${(pendingTextPos.x / PAPER_WIDTH_CM) * 100}%`,
                top: `${(pendingTextPos.y / PAPER_HEIGHT_CM) * 100}%`,
              }}
              className="absolute -translate-y-1/2 z-30 flex items-center gap-1 bg-zinc-900 border border-amber-500 rounded px-1.5 py-1 shadow-xl"
            >
              <input
                autoFocus
                type="text"
                value={pendingTextVal}
                onChange={(e) => setPendingTextVal(e.target.value)}
                placeholder="Label (e.g. 40°)"
                className="w-28 bg-zinc-950 text-white text-xs font-mono px-1.5 py-0.5 rounded border border-zinc-700 focus:outline-none"
              />
              <button
                type="submit"
                className="px-2 py-0.5 bg-amber-500 text-black text-[10px] font-mono font-bold rounded"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setPendingTextPos(null)}
                className="px-1.5 py-0.5 bg-zinc-800 text-zinc-300 text-[10px] font-mono rounded"
              >
                ×
              </button>
            </form>
          )}
        </div>

        {/* 2× Close-Up Protractor Inspection Overlay (Renders exact same protractor & underlying markings!) */}
        {protractor.visible && protractorMagnified && (
          <div className="absolute top-4 right-4 z-30 w-64 h-44 bg-zinc-950/95 border-2 border-amber-500/80 rounded-xl p-2 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between text-[10px] font-mono text-amber-300 mb-1">
              <span className="font-bold flex items-center gap-1">
                <Eye className="w-3 h-3" />
                Protractor 2× Loupe
              </span>
              <button
                type="button"
                onClick={() => setProtractorMagnified(false)}
                className="text-zinc-400 hover:text-white px-1"
              >
                Close
              </button>
            </div>
            <svg
              viewBox={`${(protractor.x - protractor.radiusCm * 1.15) * PX_PER_CM} ${
                (protractor.y - protractor.radiusCm * 1.15) * PX_PER_CM
              } ${protractor.radiusCm * 2.3 * PX_PER_CM} ${protractor.radiusCm * 1.45 * PX_PER_CM}`}
              className="w-full flex-1 rounded bg-[#fdfcf8] border border-zinc-600"
            >
              {/* Underlying pencil strokes & lines */}
              {strokes.map((st) => (
                <path
                  key={`zm-st-${st.id}`}
                  d={strokeToD(st.points)}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="1.5"
                />
              ))}
              {lines.map((ln) => (
                <line
                  key={`zm-ln-${ln.id}`}
                  x1={ln.x1 * PX_PER_CM}
                  y1={ln.y1 * PX_PER_CM}
                  x2={ln.x2 * PX_PER_CM}
                  y2={ln.y2 * PX_PER_CM}
                  stroke="#1e293b"
                  strokeWidth="1.5"
                  strokeDasharray={ln.dashed ? "8 6" : undefined}
                />
              ))}
              {/* Protractor synchronized identically */}
              <g transform={`translate(${protractor.x * PX_PER_CM}, ${protractor.y * PX_PER_CM}) rotate(${protractor.angleDeg})`}>
                <path
                  d={`M ${-protR} 0 A ${protR} ${protR} 0 0 1 ${protR} 0 L ${protR} 18 L ${-protR} 18 Z`}
                  fill="rgba(224,242,254,0.35)"
                  stroke="#0284c7"
                  strokeWidth="1.2"
                />
                <line x1={-protR} y1="0" x2={protR} y2="0" stroke="#0f172a" strokeWidth="1" />
                <circle cx="0" cy="0" r="2.8" fill="none" stroke="#dc2626" strokeWidth="1.1" />
                {Array.from({ length: 181 }, (_, deg) => {
                  const rad = (deg * Math.PI) / 180;
                  const cos = Math.cos(rad);
                  const sin = Math.sin(rad);
                  const isMajor = deg % 10 === 0;
                  const isFive = !isMajor && deg % 5 === 0;
                  const len = isMajor ? 15 : isFive ? 10 : 5.5;
                  return (
                    <g key={deg}>
                      <line
                        x1={-protR * cos}
                        y1={-protR * sin}
                        x2={-(protR - len) * cos}
                        y2={-(protR - len) * sin}
                        stroke="#0f172a"
                        strokeWidth={isMajor ? 1.1 : isFive ? 0.75 : 0.4}
                      />
                      {isMajor && (
                        <text
                          x={-(protR - 23) * cos}
                          y={-(protR - 23) * sin}
                          fill="#0f172a"
                          fontSize="7.5"
                          fontFamily="monospace"
                          fontWeight="700"
                          textAnchor="middle"
                          dominantBaseline="central"
                        >
                          {deg}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>
        )}
      </div>

      {/* Non-directive footer */}
      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 flex-wrap gap-2">
        <span>
          Tools: Move/Drag handles • Pencil/Line/Dashed • Ruler-edge draw • Protractor • Optical Pins (middle-drag to pan)
        </span>
        <span className="flex items-center gap-1">
          <Hand className="w-3 h-3" />
          <span>Sheet: {PAPER_WIDTH_CM} × {PAPER_HEIGHT_CM} cm ({boardZoom}×)</span>
        </span>
      </div>
    </div>
  );
}
