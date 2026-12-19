"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import {
  BENCH_LENGTH_CM,
  BenchStand,
  clampStandRailPosition,
  OPTICAL_AXIS_HEIGHT_CM,
} from "@/lib/opticsEngine";
import {
  Lock,
  Unlock,
  ArrowUpDown,
  ArrowLeftRight,
  Search,
  ChevronLeft,
  ChevronRight,
  PackageMinus,
  PackagePlus,
  FlipHorizontal,
} from "lucide-react";

interface OpticalBenchApparatusProps {
  stands: BenchStand[];
  selectedStandId: string;
  onSelectStand: (id: string) => void;
  onUpdateStand: (id: string, patch: Partial<BenchStand>) => void;
  onMoveStandRail: (id: string, targetZ: number) => void;
  benchLengthCm?: number;
  windowLightOn?: boolean;
}

const MIN_TIP_Y = 13.0;
const MAX_TIP_Y = 23.0;

export default function OpticalBenchApparatus({
  stands,
  selectedStandId,
  onSelectStand,
  onUpdateStand,
  onMoveStandRail,
  benchLengthCm = BENCH_LENGTH_CM,
  windowLightOn = false,
}: OpticalBenchApparatusProps) {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [loupeSpanCm, setLoupeSpanCm] = useState<6 | 3>(6); // 5x vs 10x scale zoom

  const dragOriginRef = useRef<{
    id: string;
    startClientX: number;
    startZ: number;
  } | null>(null);

  const vw = 1120;
  const vh = 290;
  const railLeftX = 56;
  const railRightX = 1064;
  const railSpanPx = railRightX - railLeftX;

  const zToX = (z: number) => railLeftX + (z / benchLengthCm) * railSpanPx;

  const selectedStand = useMemo(
    () => stands.find((s) => s.id === selectedStandId) ?? stands[0],
    [stands, selectedStandId]
  );

  // Dragging stand along rail (pointer-to-rail mapping immune to CSS zoom & fullscreen)
  const handleStandPointerDown = (e: React.PointerEvent, stand: BenchStand) => {
    e.stopPropagation();
    onSelectStand(stand.id);
    if (stand.locked || !stand.mounted) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(stand.id);
    dragOriginRef.current = {
      id: stand.id,
      startClientX: e.clientX,
      startZ: stand.z,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragOriginRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;

    const { id, startClientX, startZ } = dragOriginRef.current;
    const stand = stands.find((s) => s.id === id);
    if (!stand || stand.locked) return;

    const dxPx = ((e.clientX - startClientX) / rect.width) * vw;
    const scaleMult = e.shiftKey ? 0.2 : 1.0; // Shift for ultra-fine drag
    const deltaZ = (dxPx / railSpanPx) * benchLengthCm * scaleMult;
    onMoveStandRail(id, startZ + deltaZ);
  };

  const handleSvgPointerUp = () => {
    dragOriginRef.current = null;
    setDraggingId(null);
  };

  // Fine mouse-wheel scroll along rail when hovering an unlocked stand
  const handleStandWheel = (e: React.WheelEvent, stand: BenchStand) => {
    if (stand.locked || !stand.mounted) return;
    e.preventDefault();
    onSelectStand(stand.id);
    const step = e.shiftKey ? 0.05 : 0.2;
    const dir = e.deltaY < 0 ? 1 : -1;
    onMoveStandRail(stand.id, stand.z + dir * step);
  };

  // Keyboard fine movement when bench container is focused
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!selectedStand || !selectedStand.mounted || selectedStand.locked) return;
    const fine = e.shiftKey ? 0.02 : 0.1;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      onMoveStandRail(selectedStand.id, selectedStand.z - fine);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      onMoveStandRail(selectedStand.id, selectedStand.z + fine);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      onUpdateStand(selectedStand.id, {
        tipY: Number(Math.min(MAX_TIP_Y, selectedStand.tipY + fine).toFixed(2)),
      });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onUpdateStand(selectedStand.id, {
        tipY: Number(Math.max(MIN_TIP_Y, selectedStand.tipY - fine).toFixed(2)),
      });
    }
  };

  // Toggle mount/unmount cleanly finding an open non-colliding rail slot when mounting
  const handleToggleMount = (stand: BenchStand) => {
    if (stand.mounted) {
      onUpdateStand(stand.id, { mounted: false, locked: false });
      return;
    }
    const candidate = clampStandRailPosition(
      stand.id,
      stand.z,
      stands.map((s) => (s.id === stand.id ? { ...s, mounted: true } : s)),
      benchLengthCm
    );
    // If default slot was blocked by another stand, nudge right then left to find nearest clear slot
    let placedZ = candidate;
    const tempStands = stands.map((s) => (s.id === stand.id ? { ...s, mounted: true } : s));
    const hasCollision = (zPos: number) =>
      tempStands.some((o) => o.id !== stand.id && o.mounted && Math.abs(o.z - zPos) < 3.6);
    if (hasCollision(placedZ)) {
      for (let off = 4; off <= benchLengthCm; off += 2) {
        if (stand.z + off <= benchLengthCm - 3 && !hasCollision(stand.z + off)) {
          placedZ = stand.z + off;
          break;
        }
        if (stand.z - off >= 3 && !hasCollision(stand.z - off)) {
          placedZ = stand.z - off;
          break;
        }
      }
    }
    onUpdateStand(stand.id, { mounted: true, z: Number(placedZ.toFixed(2)) });
  };

  // Precompute scale ruler ticks on main bench
  const mainTicks = useMemo(() => {
    const arr: { z: number; major: boolean; half: boolean; x: number }[] = [];
    for (let cm = 0; cm <= benchLengthCm; cm++) {
      arr.push({
        z: cm,
        major: cm % 10 === 0,
        half: cm % 5 === 0 && cm % 10 !== 0,
        x: zToX(cm),
      });
    }
    return arr;
  }, [benchLengthCm]);

  // Precompute millimeter loupe ticks centered around selectedStand.z
  const loupeView = useMemo(() => {
    const centerZ = selectedStand ? selectedStand.z : benchLengthCm / 2;
    const halfSpan = loupeSpanCm / 2;
    const zMin = centerZ - halfSpan;
    const zMax = centerZ + halfSpan;
    const startMm = Math.floor(zMin * 10);
    const endMm = Math.ceil(zMax * 10);
    const ticks: { mm: number; cm: number; frac: number; isCm: boolean; isHalfCm: boolean }[] = [];
    for (let mm = startMm; mm <= endMm; mm++) {
      if (mm < 0 || mm > benchLengthCm * 10) continue;
      const frac = (mm / 10 - zMin) / loupeSpanCm;
      ticks.push({
        mm,
        cm: mm / 10,
        frac,
        isCm: mm % 10 === 0,
        isHalfCm: mm % 5 === 0 && mm % 10 !== 0,
      });
    }
    return { centerZ, zMin, zMax, ticks };
  }, [selectedStand, loupeSpanCm, benchLengthCm]);

  const unmountedStands = stands.filter((s) => !s.mounted);
  const mountedStandsSorted = useMemo(
    () => stands.filter((s) => s.mounted).sort((a, b) => a.z - b.z),
    [stands]
  );

  // Axis reference line in SVG Y (where tipY = 18.0 cm sits)
  const axisY = 104;
  const verticalPxPerCm = 6.2;

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-3 shadow-xl focus:outline-none focus:ring-1 focus:ring-amber-500/40"
    >
      {/* Top Bench Strip: Title + Quick Stand Selector Pills */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-100">
            Twin-Rail Optical Bench ({benchLengthCm} cm)
          </span>
          <span className="text-[10px] font-mono text-zinc-400 hidden md:inline">
            • Drag stands along rails • Shift+Drag / Arrow keys for fine motion
          </span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {stands.map((s) => {
            const isSel = s.id === selectedStand?.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectStand(s.id)}
                className={`px-2 py-1 rounded text-[11px] font-mono font-semibold border transition flex items-center gap-1 ${
                  isSel
                    ? "bg-amber-500 text-black border-amber-400"
                    : s.mounted
                    ? "bg-zinc-950 text-zinc-300 border-zinc-700 hover:bg-zinc-800"
                    : "bg-zinc-950/40 text-zinc-500 border-zinc-800 border-dashed hover:text-zinc-300"
                }`}
              >
                <span>{s.label}</span>
                {!s.mounted && <span className="text-[9px] opacity-75">(Off)</span>}
                {s.locked && <Lock className="w-2.5 h-2.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Elevated-Side Apparatus SVG */}
      <div className="relative rounded-lg bg-[#0d0f13] border border-zinc-800/90 overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${vw} ${vh}`}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerLeave={handleSvgPointerUp}
          onPointerCancel={handleSvgPointerUp}
          className="w-full h-auto block select-none touch-none"
        >
          <defs>
            {/* Polished horizontal stainless rails */}
            <linearGradient id={`rail-metal-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="28%" stopColor="#f8fafc" />
              <stop offset="55%" stopColor="#cbd5e1" />
              <stop offset="85%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>

            {/* Cast-iron / matte black upright stand body */}
            <linearGradient id={`collar-black-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#09090b" />
              <stop offset="35%" stopColor="#27272a" />
              <stop offset="70%" stopColor="#18181b" />
              <stop offset="100%" stopColor="#09090b" />
            </linearGradient>

            {/* Heavy grey cast-iron saddle rider */}
            <linearGradient id={`saddle-grey-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#71717a" />
              <stop offset="45%" stopColor="#52525b" />
              <stop offset="100%" stopColor="#27272a" />
            </linearGradient>

            {/* Chrome vertical rod */}
            <linearGradient id={`rod-chrome-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="40%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>

            {/* Engraved metallic ruler bar */}
            <linearGradient id={`ruler-strip-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#d4d4d8" />
              <stop offset="65%" stopColor="#a1a1aa" />
              <stop offset="100%" stopColor="#71717a" />
            </linearGradient>

            {/* Soft incoming distant-window light wash from left end */}
            <linearGradient id={`window-wash-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle dotted/dark laboratory bench surface backdrop */}
          <rect x="0" y="0" width={vw} height={vh} fill="#101318" />
          <line x1="0" y1="262" x2={vw} y2="262" stroke="#1f2937" strokeWidth="1.5" />
          <rect x="0" y="262" width={vw} height={vh - 262} fill="#0a0c10" />

          {/* Ambient Distant Window Illumination Entering From Left Side (Never reveals focus plane) */}
          {windowLightOn && (
            <g className="pointer-events-none">
              <rect
                x="0"
                y={axisY - 46}
                width="260"
                height="92"
                fill={`url(#window-wash-${uid})`}
              />
              {/* Left Lab Window Sill Indicator */}
              <rect x="0" y={axisY - 48} width="7" height="96" rx="1.5" fill="#fef08a" opacity="0.85" />
              <text
                x="14"
                y="24"
                fill="#fcd34d"
                fontSize="9"
                fontFamily="monospace"
                fontWeight="700"
                opacity="0.85"
              >
                DISTANT WINDOW LIGHT →
              </text>
            </g>
          )}

          {/* Subtle Faint Optical Axis Line Reference Behind Holders (Non-cheating center height visual) */}
          <line
            x1={railLeftX}
            y1={axisY}
            x2={railRightX}
            y2={axisY}
            stroke="rgba(148,163,184,0.12)"
            strokeDasharray="4 6"
            strokeWidth="1"
          />

          {/* Left & Right Arched Metallic End Pedestals Supporting Twin Rails */}
          {[railLeftX - 18, railRightX + 18].map((endX, i) => (
            <g key={`pedestal-${i}`}>
              <path
                d={`M ${endX - 18} 262 Q ${endX - 16} 190 ${endX} 190 Q ${endX + 16} 190 ${endX + 18} 262 Z`}
                fill="#52525b"
                stroke="#27272a"
                strokeWidth="1.5"
              />
              <rect x={endX - 20} y="258" width="40" height="7" rx="2" fill="#27272a" />
              {i === 1 && (
                <rect x={endX - 10} y="206" width="20" height="7" rx="1.5" fill="#991b1b" />
              )}
            </g>
          ))}

          {/* Rear Metallic Guide Rail (Elevated perspective depth) */}
          <rect
            x={railLeftX - 16}
            y="196"
            width={railSpanPx + 32}
            height="10"
            rx="3"
            fill={`url(#rail-metal-${uid})`}
            stroke="#334155"
            strokeWidth="0.8"
          />

          {/* Front Metallic Guide Rail */}
          <rect
            x={railLeftX - 16}
            y="214"
            width={railSpanPx + 32}
            height="12"
            rx="3"
            fill={`url(#rail-metal-${uid})`}
            stroke="#334155"
            strokeWidth="0.9"
          />

          {/* Graduated Scale Strip Mounted Along Front Rail */}
          <rect
            x={railLeftX - 8}
            y="228"
            width={railSpanPx + 16}
            height="22"
            rx="1.5"
            fill={`url(#ruler-strip-${uid})`}
            stroke="#3f3f46"
            strokeWidth="1"
          />
          {mainTicks.map((t) => {
            const len = t.major ? 9.5 : t.half ? 6.5 : 3.2;
            return (
              <g key={`mtick-${t.z}`}>
                <line
                  x1={t.x}
                  y1={228}
                  x2={t.x}
                  y2={228 + len}
                  stroke="#18181b"
                  strokeWidth={t.major ? 1.25 : t.half ? 0.9 : 0.45}
                />
                {t.major && (
                  <text
                    x={t.x}
                    y={246}
                    fill="#09090b"
                    fontSize="8.5"
                    fontFamily="monospace"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {t.z}
                  </text>
                )}
              </g>
            );
          })}

          {/* Sliding Component Stands Mounted on the Twin Rails */}
          {mountedStandsSorted.map((stand) => {
            const sx = zToX(stand.z);
            const isSelected = stand.id === selectedStand?.id;
            const isDragging = stand.id === draggingId;

            // Tip / Optical Center vertical Y coordinate
            const tipScreenY =
              axisY - (stand.tipY - OPTICAL_AXIS_HEIGHT_CM) * verticalPxPerCm;
            const collarTopY = 148;
            const saddleTopY = 192;
            const saddleBottomY = 228;

            return (
              <g
                key={stand.id}
                onPointerDown={(e) => handleStandPointerDown(e, stand)}
                onWheel={(e) => handleStandWheel(e, stand)}
                style={{
                  cursor: stand.locked ? "not-allowed" : isDragging ? "grabbing" : "grab",
                }}
              >
                {/* Invisible generous grab hit-area across stand & upper fixture */}
                <rect
                  x={sx - 20}
                  y="32"
                  width="40"
                  height="215"
                  fill="transparent"
                />

                {/* Subtle Selection Halo Around Base (never highlights targets or alignments) */}
                {isSelected && (
                  <rect
                    x={sx - 19}
                    y="190"
                    width="38"
                    height="41"
                    rx="4"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.6"
                    strokeDasharray="3 2"
                  />
                )}

                {/* Rectangular Sliding Saddle Base Straddling Both Rails */}
                <polygon
                  points={`${sx - 13},193 ${sx + 13},193 ${sx + 17},225 ${sx - 17},225`}
                  fill={`url(#saddle-grey-${uid})`}
                  stroke={isSelected ? "#fbbf24" : "#27272a"}
                  strokeWidth="1.2"
                />
                {/* Machined front saddle skirt & base clamping wing */}
                <rect
                  x={sx - 17}
                  y="218"
                  width="34"
                  height="8"
                  rx="1"
                  fill="#3f3f46"
                  stroke="#18181b"
                  strokeWidth="0.9"
                />
                {/* Locking thumb lever protruding below front rail */}
                <rect
                  x={sx - 6}
                  y="225"
                  width={stand.locked ? "12" : "8"}
                  height="4"
                  rx="1"
                  fill={stand.locked ? "#f59e0b" : "#18181b"}
                  stroke="#09090b"
                  strokeWidth="0.7"
                />

                {/* V-Notch Knife-Edge Scale Index Pointer Pointing Directly at zToX(stand.z) */}
                <polygon
                  points={`${sx - 4},225 ${sx + 4},225 ${sx},232`}
                  fill="#dc2626"
                  stroke="#18181b"
                  strokeWidth="0.6"
                />

                {/* Black Tapered Cylindrical Upright Holder */}
                <polygon
                  points={`${sx - 7},148 ${sx + 7},148 ${sx + 10.5},199 ${sx - 10.5},199`}
                  fill={`url(#collar-black-${uid})`}
                  stroke="#27272a"
                  strokeWidth="0.9"
                />
                <ellipse cx={sx} cy="199" rx="10.5" ry="2.6" fill="#09090b" />
                <ellipse cx={sx} cy="148" rx="7" ry="1.8" fill="#18181b" />

                {/* Knurled Silver Collar Locking Screw on Left of Pedestal */}
                <line x1={sx - 14} y1="156" x2={sx - 7} y2="156" stroke="#94a3b8" strokeWidth="2" />
                <circle
                  cx={sx - 15}
                  cy="156"
                  r="3.6"
                  fill="#e2e8f0"
                  stroke="#334155"
                  strokeWidth="0.9"
                />

                {/* Optical Component or Needle Emerging Above Collar */}
                {stand.kind === "needle" ? (
                  <g>
                    {/* Vertical polished stainless needle shaft rising proportionally to stand.tipY */}
                    <rect
                      x={sx - 2.2}
                      y={tipScreenY + 14}
                      width="4.4"
                      height={Math.max(6, collarTopY - (tipScreenY + 14))}
                      fill={`url(#rod-chrome-${uid})`}
                    />
                    {/* Optional subtle brass identifier ring on Object Needle */}
                    {stand.hasBrassCollar && (
                      <rect
                        x={sx - 3.2}
                        y={collarTopY - 8}
                        width="6.4"
                        height="5"
                        rx="1"
                        fill="#b45309"
                        stroke="#78350f"
                        strokeWidth="0.6"
                      />
                    )}
                    {/* Conical metallic point */}
                    <polygon
                      points={`${sx - 2.2},${tipScreenY + 14} ${sx + 2.2},${tipScreenY + 14} ${sx},${tipScreenY}`}
                      fill={`url(#rod-chrome-${uid})`}
                    />
                  </g>
                ) : stand.kind === "screen" ? (
                  <g>
                    {/* Vertical chrome post supporting paper screen holder */}
                    <rect
                      x={sx - 2.5}
                      y={tipScreenY + 28}
                      width="5"
                      height={Math.max(4, collarTopY - (tipScreenY + 28))}
                      fill={`url(#rod-chrome-${uid})`}
                    />
                    {/* Dark metal clip holding upright paper/notebook screen */}
                    <rect
                      x={sx - 6}
                      y={tipScreenY + 25}
                      width="12"
                      height="6"
                      rx="1"
                      fill="#18181b"
                      stroke="#3f3f46"
                      strokeWidth="0.7"
                    />
                    {/* Tilted/perspective edge of white ruled paper / notebook screen */}
                    <polygon
                      points={`${sx - 4},${tipScreenY - 32} ${sx + 5},${tipScreenY - 29} ${sx + 5},${tipScreenY + 26} ${sx - 4},${tipScreenY + 24}`}
                      fill="#f5f2ea"
                      stroke="#cbd5e1"
                      strokeWidth="0.9"
                    />
                    {/* Faint notebook rulings visible on paper card */}
                    {[-22, -12, -2, 8, 18].map((dy) => (
                      <line
                        key={dy}
                        x1={sx - 2.5}
                        y1={tipScreenY + dy}
                        x2={sx + 3.5}
                        y2={tipScreenY + dy + 1.5}
                        stroke="rgba(59, 130, 246, 0.28)"
                        strokeWidth="0.6"
                      />
                    ))}
                  </g>
                ) : (
                  <g>
                    {/* Center supporting shaft from pedestal up to circular element holder */}
                    <rect
                      x={sx - 2.8}
                      y={tipScreenY + 23}
                      width="5.6"
                      height={Math.max(4, collarTopY - (tipScreenY + 23))}
                      fill={`url(#rod-chrome-${uid})`}
                    />
                    {/* Twin slim vertical steel guide rods */}
                    <line
                      x1={sx - 10}
                      y1={tipScreenY - 30}
                      x2={sx - 10}
                      y2={tipScreenY + 26}
                      stroke="#cbd5e1"
                      strokeWidth="1.5"
                    />
                    <line
                      x1={sx + 10}
                      y1={tipScreenY - 30}
                      x2={sx + 10}
                      y2={tipScreenY + 26}
                      stroke="#cbd5e1"
                      strokeWidth="1.5"
                    />
                    {/* Upper & Lower black clamping jaws with side knurled thumbscrew */}
                    <rect x={sx - 13} y={tipScreenY - 25} width="26" height="4.5" rx="1.2" fill="#18181b" stroke="#3f3f46" strokeWidth="0.6" />
                    <rect x={sx - 13} y={tipScreenY + 20.5} width="26" height="4.5" rx="1.2" fill="#18181b" stroke="#3f3f46" strokeWidth="0.6" />
                    <circle cx={sx + 14.5} cy={tipScreenY - 22.8} r="2.8" fill="#e2e8f0" stroke="#334155" strokeWidth="0.7" />

                    {/* Lens or Mirror Profile Cross-Section Visible Inside Holder */}
                    {stand.role === "convex_lens" && (
                      <path
                        d={`M ${sx} ${tipScreenY - 20} Q ${sx + 8} ${tipScreenY} ${sx} ${tipScreenY + 20} Q ${sx - 8} ${tipScreenY} ${sx} ${tipScreenY - 20} Z`}
                        fill="rgba(186, 230, 253, 0.42)"
                        stroke="#7dd3fc"
                        strokeWidth="1.1"
                      />
                    )}
                    {stand.role === "concave_lens" && (
                      <path
                        d={`M ${sx - 5.5} ${tipScreenY - 20} L ${sx + 5.5} ${tipScreenY - 20} Q ${sx + 1.8} ${tipScreenY} ${sx + 5.5} ${tipScreenY + 20} L ${sx - 5.5} ${tipScreenY + 20} Q ${sx - 1.8} ${tipScreenY} ${sx - 5.5} ${tipScreenY - 20} Z`}
                        fill="rgba(186, 230, 253, 0.36)"
                        stroke="#7dd3fc"
                        strokeWidth="1.1"
                      />
                    )}
                    {stand.role === "concave_mirror" && (
                      <g>
                        {/* Reflective curve facing left (-z) or right (+z), dark brass backing on back */}
                        {(stand.facing ?? "-z") === "-z" ? (
                          <>
                            <path
                              d={`M ${sx + 2} ${tipScreenY - 20} Q ${sx + 6} ${tipScreenY} ${sx + 2} ${tipScreenY + 20} L ${sx + 6.5} ${tipScreenY + 20} L ${sx + 6.5} ${tipScreenY - 20} Z`}
                              fill="#78350f"
                              stroke="#451a03"
                              strokeWidth="0.8"
                            />
                            <path
                              d={`M ${sx - 1} ${tipScreenY - 20} Q ${sx + 5.5} ${tipScreenY} ${sx - 1} ${tipScreenY + 20}`}
                              fill="none"
                              stroke="#f1f5f9"
                              strokeWidth="2.4"
                            />
                          </>
                        ) : (
                          <>
                            <path
                              d={`M ${sx - 2} ${tipScreenY - 20} Q ${sx - 6} ${tipScreenY} ${sx - 2} ${tipScreenY + 20} L ${sx - 6.5} ${tipScreenY + 20} L ${sx - 6.5} ${tipScreenY - 20} Z`}
                              fill="#78350f"
                              stroke="#451a03"
                              strokeWidth="0.8"
                            />
                            <path
                              d={`M ${sx + 1} ${tipScreenY - 20} Q ${sx - 5.5} ${tipScreenY} ${sx + 1} ${tipScreenY + 20}`}
                              fill="none"
                              stroke="#f1f5f9"
                              strokeWidth="2.4"
                            />
                          </>
                        )}
                      </g>
                    )}
                    {stand.role === "convex_mirror" && (
                      <g>
                        {(stand.facing ?? "-z") === "-z" ? (
                          <>
                            <path
                              d={`M ${sx + 1} ${tipScreenY - 20} Q ${sx - 5} ${tipScreenY} ${sx + 1} ${tipScreenY + 20} L ${sx + 5.5} ${tipScreenY + 20} L ${sx + 5.5} ${tipScreenY - 20} Z`}
                              fill="#78350f"
                              stroke="#451a03"
                              strokeWidth="0.8"
                            />
                            <path
                              d={`M ${sx + 1} ${tipScreenY - 20} Q ${sx - 5.5} ${tipScreenY} ${sx + 1} ${tipScreenY + 20}`}
                              fill="none"
                              stroke="#f1f5f9"
                              strokeWidth="2.4"
                            />
                          </>
                        ) : (
                          <>
                            <path
                              d={`M ${sx - 1} ${tipScreenY - 20} Q ${sx + 5} ${tipScreenY} ${sx - 1} ${tipScreenY + 20} L ${sx - 5.5} ${tipScreenY + 20} L ${sx - 5.5} ${tipScreenY - 20} Z`}
                              fill="#78350f"
                              stroke="#451a03"
                              strokeWidth="0.8"
                            />
                            <path
                              d={`M ${sx - 1} ${tipScreenY - 20} Q ${sx + 5.5} ${tipScreenY} ${sx - 1} ${tipScreenY + 20}`}
                              fill="none"
                              stroke="#f1f5f9"
                              strokeWidth="2.4"
                            />
                          </>
                        )}
                      </g>
                    )}
                  </g>
                )}

                {/* Stand Component Tag Printed on Base Front (Non-numeric identifier only) */}
                <text
                  x={sx}
                  y="214"
                  fill={isSelected ? "#fbbf24" : "#e4e4e7"}
                  fontSize="9.5"
                  fontFamily="monospace"
                  fontWeight="800"
                  textAnchor="middle"
                >
                  {stand.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Off-Bench Tray Badge when removable components are lifted off the rails */}
        {unmountedStands.length > 0 && (
          <div className="bg-zinc-950/95 border-t border-zinc-800 px-3 py-1.5 flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono uppercase text-zinc-400">
              Bench Tray (Click to mount on rail):
            </span>
            {unmountedStands.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleToggleMount(u)}
                className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700 text-[11px] font-mono flex items-center gap-1 transition"
              >
                <PackagePlus className="w-3 h-3" />
                <span>Mount {u.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Row: Precision Scale Magnifier Loupe + Selected Stand Mechanical Controls (NO numerical coordinates!) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Scale Loupe Magnifier (True Millimeter Graduations) */}
        <div className="lg:col-span-6 bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-300">
              <Search className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-bold">Scale Reading Loupe — Stand {selectedStand?.label}</span>
              {!selectedStand?.mounted && (
                <span className="text-zinc-500">(Unmounted)</span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono">
              <button
                type="button"
                onClick={() => setLoupeSpanCm(6)}
                className={`px-1.5 py-0.5 rounded border ${
                  loupeSpanCm === 6
                    ? "bg-amber-500 text-black border-amber-400 font-bold"
                    : "bg-zinc-900 text-zinc-400 border-zinc-700"
                }`}
              >
                5×
              </button>
              <button
                type="button"
                onClick={() => setLoupeSpanCm(3)}
                className={`px-1.5 py-0.5 rounded border ${
                  loupeSpanCm === 3
                    ? "bg-amber-500 text-black border-amber-400 font-bold"
                    : "bg-zinc-900 text-zinc-400 border-zinc-700"
                }`}
              >
                10×
              </button>
            </div>
          </div>

          <svg viewBox="0 0 460 66" className="w-full h-16 rounded border border-zinc-700 bg-zinc-200 block">
            {/* Metallic ruler face */}
            <rect x="0" y="0" width="460" height="66" fill="#d4d4d8" />
            <rect x="0" y="0" width="460" height="14" fill="#3f3f46" />

            {/* Index pointer fixed at stand's true z (center of loupe window) */}
            {selectedStand?.mounted && (
              <g>
                <line x1="230" y1="12" x2="230" y2="34" stroke="#dc2626" strokeWidth="1.6" />
                <polygon points="224,10 236,10 230,22" fill="#dc2626" stroke="#18181b" strokeWidth="0.7" />
              </g>
            )}

            {/* True millimeter subdivisions along ruler */}
            {loupeView.ticks.map((t) => {
              const tx = t.frac * 460;
              const tickLen = t.isCm ? 24 : t.isHalfCm ? 17 : 10;
              return (
                <g key={t.mm}>
                  <line
                    x1={tx}
                    y1={20}
                    x2={tx}
                    y2={20 + tickLen}
                    stroke="#09090b"
                    strokeWidth={t.isCm ? 1.8 : t.isHalfCm ? 1.25 : 0.75}
                  />
                  {t.isCm && (
                    <text
                      x={tx}
                      y={57}
                      fill="#09090b"
                      fontSize="12.5"
                      fontFamily="monospace"
                      fontWeight="800"
                      textAnchor="middle"
                    >
                      {Math.round(t.cm)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Mechanical Fine Controls for Selected Stand (No digital readouts) */}
        {selectedStand && (
          <div className="lg:col-span-6 bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between flex-wrap gap-1.5">
              <span className="text-[11px] font-mono font-bold text-amber-300 uppercase">
                Stand Controls: {selectedStand.label}
              </span>

              <div className="flex items-center gap-1.5">
                {selectedStand.kind === "mirror" && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateStand(selectedStand.id, {
                        facing: (selectedStand.facing ?? "-z") === "-z" ? "+z" : "-z",
                      })
                    }
                    className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-[10px] font-mono flex items-center gap-1 transition"
                    title="Rotate mirror holder 180 degrees"
                  >
                    <FlipHorizontal className="w-3 h-3 text-amber-400" />
                    <span>
                      {(selectedStand.facing ?? "-z") === "-z"
                        ? "Reflects ← Left"
                        : "Reflects → Right"}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!selectedStand.mounted}
                  onClick={() =>
                    onUpdateStand(selectedStand.id, { locked: !selectedStand.locked })
                  }
                  className={`px-2 py-1 rounded text-[10px] font-mono flex items-center gap-1 border transition ${
                    selectedStand.locked
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/60"
                      : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-700"
                  } disabled:opacity-40`}
                >
                  {selectedStand.locked ? (
                    <>
                      <Lock className="w-3 h-3" />
                      <span>Locked</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3 h-3" />
                      <span>Unlocked</span>
                    </>
                  )}
                </button>

                {selectedStand.role !== "object" && (
                  <button
                    type="button"
                    onClick={() => handleToggleMount(selectedStand)}
                    className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-[10px] font-mono flex items-center gap-1 transition"
                  >
                    {selectedStand.mounted ? (
                      <>
                        <PackageMinus className="w-3 h-3 text-zinc-400" />
                        <span>Remove</span>
                      </>
                    ) : (
                      <>
                        <PackagePlus className="w-3 h-3 text-amber-400" />
                        <span>Mount</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
              {/* Fine Rail Position Steppers */}
              <div className="flex items-center justify-between gap-1 bg-zinc-900 border border-zinc-800 rounded px-1.5 py-1">
                <span className="text-[10px] font-mono text-zinc-400">Rail:</span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={!selectedStand.mounted || selectedStand.locked}
                    onClick={() => onMoveStandRail(selectedStand.id, selectedStand.z - 0.5)}
                    className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 rounded text-[10px] font-mono text-zinc-200"
                    title="Coarse step left"
                  >
                    «
                  </button>
                  <button
                    type="button"
                    disabled={!selectedStand.mounted || selectedStand.locked}
                    onClick={() => onMoveStandRail(selectedStand.id, selectedStand.z - 0.05)}
                    className="px-1 py-0.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 rounded text-zinc-200"
                    title="Fine screw left"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={!selectedStand.mounted || selectedStand.locked}
                    onClick={() => onMoveStandRail(selectedStand.id, selectedStand.z + 0.05)}
                    className="px-1 py-0.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 rounded text-zinc-200"
                    title="Fine screw right"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={!selectedStand.mounted || selectedStand.locked}
                    onClick={() => onMoveStandRail(selectedStand.id, selectedStand.z + 0.5)}
                    className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 rounded text-[10px] font-mono text-zinc-200"
                    title="Coarse step right"
                  >
                    »
                  </button>
                </div>
              </div>

              {/* Height Collar Screw Slider (No numeric display) */}
              <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded px-2 py-1">
                <ArrowUpDown className="w-3 h-3 text-amber-400 flex-shrink-0" />
                <span className="text-[10px] font-mono text-zinc-400">Ht:</span>
                <input
                  type="range"
                  min={MIN_TIP_Y}
                  max={MAX_TIP_Y}
                  step={0.05}
                  disabled={!selectedStand.mounted}
                  value={selectedStand.tipY}
                  onChange={(e) =>
                    onUpdateStand(selectedStand.id, { tipY: parseFloat(e.target.value) })
                  }
                  aria-label="Stand Height Adjustment"
                  className="w-full accent-amber-500 h-1.5 cursor-pointer disabled:opacity-40"
                />
              </div>

              {/* Lateral Alignment Screw Slider (No numeric display) */}
              <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded px-2 py-1">
                <ArrowLeftRight className="w-3 h-3 text-amber-400 flex-shrink-0" />
                <span className="text-[10px] font-mono text-zinc-400">Lat:</span>
                <input
                  type="range"
                  min={-1.8}
                  max={1.8}
                  step={0.04}
                  disabled={!selectedStand.mounted}
                  value={selectedStand.x}
                  onChange={(e) =>
                    onUpdateStand(selectedStand.id, { x: parseFloat(e.target.value) })
                  }
                  aria-label="Lateral Alignment Screw"
                  className="w-full accent-amber-500 h-1.5 cursor-pointer disabled:opacity-40"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
