"use client";

import React, { useId, useRef, useState } from "react";
import { PrismSightingResult } from "@/lib/prismEngine";
import { ArrowLeftRight, Compass, Eye, RotateCcw, ZoomIn } from "lucide-react";

interface PrismSightingViewProps {
  sighting: PrismSightingResult;
  eyeLateralOffsetCm: number;
  onEyeLateralOffsetChange: (nextCm: number) => void;
  sightAngleDeg: number;
  onSightAngleChange: (nextDeg: number) => void;
  prismMounted: boolean;
  compact?: boolean;
}

const MAX_EYE_SHIFT_CM = 2.5;
const PIN_HEIGHT_CM = 3.4;
const PRISM_HEIGHT_CM = 3.8;
const EYE_HEIGHT_CM = 1.9; // Observer eye level ~halfway up pins & prism face

export default function PrismSightingView({
  sighting,
  eyeLateralOffsetCm,
  onEyeLateralOffsetChange,
  sightAngleDeg,
  onSightAngleChange,
  prismMounted,
  compact = false,
}: PrismSightingViewProps) {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState<1 | 2 | 3.5>(2);
  const dragRef = useRef<{ startX: number; startOffset: number } | null>(null);

  const vw = 760;
  const vh = compact ? 270 : 320;
  const cx = vw / 2;
  const cy = vh * 0.56;
  const pxPerSlope = 520 * zoom;

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startOffset: eyeLateralOffsetCm };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const dxPx = e.clientX - dragRef.current.startX;
    const deltaCm = (dxPx / rect.width) * (MAX_EYE_SHIFT_CM * 2.1);
    const next = Math.max(
      -MAX_EYE_SHIFT_CM,
      Math.min(MAX_EYE_SHIFT_CM, dragRef.current.startOffset + deltaCm)
    );
    onEyeLateralOffsetChange(Number(next.toFixed(3)));
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  // Project vertical coordinate `yCm` (paper=0, upward=+) at depth `dCm`
  const projectY = (yCm: number, dCm: number) =>
    cy - ((yCm - EYE_HEIGHT_CM) / Math.max(1.0, dCm)) * pxPerSlope;

  // Compute screen polygon of visible glass prism block if mounted & in front of eye
  const prismSpan = sighting.prismVisibleSpan;
  const frontVerts = prismSpan?.verticesScreen.filter((v) => v.isFront) ?? [];
  const hasVisiblePrism = prismMounted && prismSpan && frontVerts.length >= 2;

  let prismPolygonPoints = "";
  let prismClipRect: { minX: number; maxX: number; topY: number; bottomY: number } | null = null;
  const cornerLines: { x: number; yTop: number; yBot: number }[] = [];

  if (hasVisiblePrism && prismSpan) {
    const leftVert = frontVerts.reduce((a, b) => (a.xSlope < b.xSlope ? a : b));
    const rightVert = frontVerts.reduce((a, b) => (a.xSlope > b.xSlope ? a : b));
    const minDepth = Math.min(...frontVerts.map((v) => v.depthCm));

    // Order silhouette vertices by horizontal slope to draw crisp 3D glass prism body
    const topPts = [...frontVerts]
      .sort((a, b) => a.xSlope - b.xSlope)
      .map((v) => `${cx + v.xSlope * pxPerSlope},${projectY(PRISM_HEIGHT_CM, v.depthCm)}`);
    const botPts = [...frontVerts]
      .sort((a, b) => b.xSlope - a.xSlope)
      .map((v) => `${cx + v.xSlope * pxPerSlope},${projectY(0, v.depthCm)}`);

    prismPolygonPoints = [...topPts, ...botPts].join(" ");
    prismClipRect = {
      minX: cx + leftVert.xSlope * pxPerSlope,
      maxX: cx + rightVert.xSlope * pxPerSlope,
      topY: projectY(PRISM_HEIGHT_CM, minDepth) - 20,
      bottomY: projectY(0, minDepth) + 20,
    };

    frontVerts.forEach((v) => {
      cornerLines.push({
        x: cx + v.xSlope * pxPerSlope,
        yTop: projectY(PRISM_HEIGHT_CM, v.depthCm),
        yBot: projectY(0, v.depthCm),
      });
    });
  }

  const renderPinShaft = (item: PrismSightingResult["sightedPins"][number], idx: number) => {
    const d = Math.max(1.2, item.opticalPathCm);
    const sx = cx + item.apparentSlopeX * pxPerSlope;
    const yPaper = projectY(0, d);
    const yHead = projectY(item.pin.shaftHeightCm ?? PIN_HEIGHT_CM, d);
    const shaftHalfW = Math.max(1.1, Math.min(5.0, (0.045 / d) * pxPerSlope));
    const headR = Math.max(2.2, shaftHalfW * 2.2);
    const isRefracted = item.mode === "refracted";

    return (
      <g
        key={`${item.pin.id}-${item.mode}-${idx}`}
        opacity={isRefracted ? 0.84 : 1}
        filter={isRefracted ? `url(#refr-soft-${uid})` : undefined}
      >
        {/* Subtle pinhole mark at paper base */}
        <ellipse
          cx={sx}
          cy={yPaper}
          rx={shaftHalfW * 1.9}
          ry={Math.max(1, shaftHalfW * 0.7)}
          fill="rgba(15,23,42,0.45)"
        />
        {/* Metallic vertical shaft */}
        <rect
          x={sx - shaftHalfW}
          y={yHead + headR * 0.6}
          width={shaftHalfW * 2}
          height={Math.max(6, yPaper - (yHead + headR * 0.6))}
          fill={isRefracted ? `url(#pin-refr-${uid})` : `url(#pin-metal-${uid})`}
        />
        {/* Cosmetic pin head */}
        <circle
          cx={sx}
          cy={yHead}
          r={headR}
          fill={item.pin.color}
          stroke="#0f172a"
          strokeWidth="0.7"
        />
        {/* Subtle non-intrusive pin identifier above head */}
        <text
          x={sx}
          y={yHead - headR - 5}
          fill={isRefracted ? "#1e3a8a" : "#0f172a"}
          fontSize="10"
          fontFamily="monospace"
          fontWeight="700"
          textAnchor="middle"
        >
          {item.pin.label}
        </text>
      </g>
    );
  };

  const refractedPins = sighting.sightedPins.filter((p) => p.mode === "refracted");
  const directPins = sighting.sightedPins.filter((p) => p.mode === "direct");

  const prismMinDepth =
    frontVerts.length > 0 ? Math.min(...frontVerts.map((v) => v.depthCm)) : Infinity;
  const directBehindPrism = directPins.filter((p) => p.opticalPathCm >= prismMinDepth);
  const directInFrontOfPrism = directPins.filter((p) => p.opticalPathCm < prismMinDepth);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2.5 shadow-xl">
      {/* Header Controls */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-100">
            Eye-Level Optical Sighting Viewport
          </span>
          <span className="text-[10px] font-mono text-zinc-400 hidden md:inline">
            • Drag viewport left/right to align emergent & refracted pin shafts
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center bg-zinc-950 p-0.5 rounded-lg border border-zinc-800 text-[11px] font-mono">
            <ZoomIn className="w-3.5 h-3.5 text-zinc-500 mx-1.5" />
            {([1, 2, 3.5] as const).map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom(z)}
                className={`px-2 py-0.5 rounded transition ${
                  zoom === z
                    ? "bg-amber-500 text-black font-bold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {z}×
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onEyeLateralOffsetChange(0)}
            className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded border border-zinc-700 text-[11px] font-mono flex items-center gap-1 transition"
            title="Re-center observer eye"
          >
            <RotateCcw className="w-3 h-3 text-amber-400" />
            <span>Center Eye</span>
          </button>
        </div>
      </div>

      {/* Sighting Viewport SVG */}
      <div className="relative rounded-lg overflow-hidden border border-zinc-700/80 bg-[#1a1d24]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${vw} ${vh}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-auto block cursor-ew-resize select-none touch-none"
        >
          <defs>
            {/* Dim background wall above drawing board horizon */}
            <linearGradient id={`bg-wall-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>

            {/* White drawing sheet plane */}
            <linearGradient id={`paper-plane-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#f8fafc" />
            </linearGradient>

            {/* Translucent glass block gradient */}
            <linearGradient id={`glass-block-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.45" />
              <stop offset="45%" stopColor="#bae6fd" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.40" />
            </linearGradient>

            {/* Physical metallic pin cylinder */}
            <linearGradient id={`pin-metal-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="35%" stopColor="#f8fafc" />
              <stop offset="70%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>

            {/* Slightly cool-tinted refracted pin image seen through crown/flint glass */}
            <linearGradient id={`pin-refr-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="40%" stopColor="#cbd5e1" />
              <stop offset="75%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

            <filter id={`refr-soft-${uid}`} x="-20%" y="-10%" width="140%" height="120%">
              <feGaussianBlur stdDeviation="0.45" />
            </filter>

            {prismPolygonPoints && (
              <clipPath id={`prism-face-clip-${uid}`}>
                <polygon points={prismPolygonPoints} />
              </clipPath>
            )}
          </defs>

          {/* Upper lab backdrop & white drawing paper lower half */}
          <rect x="0" y="0" width={vw} height={cy} fill={`url(#bg-wall-${uid})`} />
          <rect x="0" y={cy} width={vw} height={vh - cy} fill={`url(#paper-plane-${uid})`} />
          <line x1="0" y1={cy} x2={vw} y2={cy} stroke="#94a3b8" strokeWidth="1" />

          {/* Direct pins physically further away than prism (e.g. off to side behind prism plane) */}
          {directBehindPrism.map(renderPinShaft)}

          {/* Glass Prism Vertical Crystal Block */}
          {hasVisiblePrism && prismPolygonPoints && (
            <g>
              {/* Soft contact shadow on white paper */}
              <polygon
                points={prismPolygonPoints}
                fill="rgba(15, 23, 42, 0.14)"
                transform="translate(4, 3)"
              />
              {/* Translucent crystal glass prism body */}
              <polygon
                points={prismPolygonPoints}
                fill={`url(#glass-block-${uid})`}
                stroke="#38bdf8"
                strokeWidth="1.2"
                strokeOpacity="0.65"
              />

              {/* Refracted apparent incident-side pins seen strictly inside glass prism face */}
              {prismClipRect && (
                <g clipPath={`url(#prism-face-clip-${uid})`}>
                  {refractedPins.map(renderPinShaft)}
                </g>
              )}

              {/* Crisp vertical beveled prism edges */}
              {cornerLines.map((cl, idx) => (
                <line
                  key={`bevel-${idx}`}
                  x1={cl.x}
                  y1={cl.yTop}
                  x2={cl.x}
                  y2={cl.yBot}
                  stroke="rgba(224, 242, 254, 0.85)"
                  strokeWidth="1.4"
                />
              ))}
            </g>
          )}

          {/* Direct emergent-side pins standing on white paper between eye and prism */}
          {directInFrontOfPrism.map(renderPinShaft)}
        </svg>

        <div className="pointer-events-none absolute top-2 left-2.5 px-2 py-0.5 rounded bg-black/65 border border-zinc-700/80 text-[10px] font-mono text-zinc-300">
          Eye Sightline • {zoom}× Inspection
        </div>
      </div>

      {/* Physical Viewing Direction & Lateral Eye Shift Controls (No angle readouts or hints!) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-1 items-center">
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1 whitespace-nowrap">
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
            <span>Eye Lateral Shift</span>
          </span>
          <input
            type="range"
            min={-MAX_EYE_SHIFT_CM}
            max={MAX_EYE_SHIFT_CM}
            step={0.04}
            value={eyeLateralOffsetCm}
            onChange={(e) => onEyeLateralOffsetChange(parseFloat(e.target.value))}
            aria-label="Observer Lateral Eye Position"
            className="flex-1 accent-amber-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1 whitespace-nowrap">
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <span>Look Direction</span>
          </span>
          <input
            type="range"
            min={-180}
            max={180}
            step={0.5}
            value={sightAngleDeg}
            onChange={(e) => onSightAngleChange(parseFloat(e.target.value))}
            aria-label="Observer Sighting Direction"
            className="flex-1 accent-amber-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
          />
        </div>
      </div>
    </div>
  );
}
