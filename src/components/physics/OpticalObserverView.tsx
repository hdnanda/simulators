"use client";

import React, { useId, useRef, useState } from "react";
import {
  ObserverProjection,
  ProjectedPoint,
  ViewingSide,
} from "@/lib/opticsEngine";
import { Eye, ZoomIn, ArrowLeftRight, RotateCcw } from "lucide-react";

interface OpticalObserverViewProps {
  projection: ObserverProjection;
  viewingSide: ViewingSide;
  onViewingSideChange: (side: ViewingSide) => void;
  eyeHorizontalOffsetCm: number;
  onEyeHorizontalOffsetChange: (offsetCm: number) => void;
  compact?: boolean;
}

const MAX_EYE_OFFSET_CM = 3.5;

export default function OpticalObserverView({
  projection,
  viewingSide,
  onViewingSideChange,
  eyeHorizontalOffsetCm,
  onEyeHorizontalOffsetChange,
  compact = false,
}: OpticalObserverViewProps) {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoomFactor, setZoomFactor] = useState<1 | 2 | 3.5>(2);
  const dragStartRef = useRef<{ clientX: number; startOffset: number } | null>(null);

  const vw = 760;
  const vh = compact ? 300 : 370;
  const cx = vw / 2;
  const cy = vh / 2;
  const pxPerSlope = 3600 * zoomFactor;

  const toScreen = (p: ProjectedPoint) => ({
    x: cx + p.sx * pxPerSlope,
    y: cy - p.sy * pxPerSlope, // +sy is upward
  });

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      clientX: e.clientX,
      startOffset: eyeHorizontalOffsetCm,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragStartRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    // Dragging pointer right inside viewport shifts observer eye right (+cm)
    const dxPx = e.clientX - dragStartRef.current.clientX;
    const deltaCm = (dxPx / rect.width) * (MAX_EYE_OFFSET_CM * 2.1);
    const next = Math.max(
      -MAX_EYE_OFFSET_CM,
      Math.min(MAX_EYE_OFFSET_CM, dragStartRef.current.startOffset + deltaCm)
    );
    onEyeHorizontalOffsetChange(Number(next.toFixed(3)));
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
  };

  const aperture = projection.apertureScreen;
  const apScreen = aperture
    ? {
        x: cx + aperture.cx * pxPerSlope,
        y: cy - aperture.cy * pxPerSlope,
        r: Math.max(18, aperture.rx * pxPerSlope),
      }
    : null;

  // Determine whether optical face is opaque mirror backing from this side
  const isLookingAtMirrorBack =
    aperture?.element.kind === "mirror" &&
    ((viewingSide === "right" && (aperture.element.facing ?? "-z") !== "+z") ||
      (viewingSide === "left" && (aperture.element.facing ?? "-z") !== "-z"));

  // Compute physical needle SVG polygon (thin steel cylinder tapering to sharp conical point)
  const renderPhysicalNeedle = (
    item: ObserverProjection["projectedNeedles"][number],
    idx: number
  ) => {
    const tip = toScreen(item.tip);
    const base = toScreen(item.base);
    const dx = tip.x - base.x;
    const dy = tip.y - base.y;
    const shaftLen = Math.hypot(dx, dy);
    if (shaftLen < 2) return null;

    // Realistic thin 1.1 mm needle half-width projected by perspective
    const shaftHalfW = Math.max(1.2, Math.min(7.5, (0.058 / Math.max(item.tip.depthCm, 10)) * pxPerSlope));
    const taperHeight = Math.min(shaftLen * 0.42, shaftHalfW * 13);
    const collarY = base.y;
    const taperStartY = tip.y + taperHeight;
    const floorY = vh + 40;

    return (
      <g key={`phys-needle-${item.stand.id}-${idx}`}>
        {/* Dark support pillar below needle collar */}
        <rect
          x={base.x - shaftHalfW * 2.2}
          y={collarY}
          width={shaftHalfW * 4.4}
          height={Math.max(20, floorY - collarY)}
          fill="#111216"
          stroke="#27272a"
          strokeWidth="0.8"
        />
        {/* Subtle brass or steel identifier band near collar */}
        <rect
          x={base.x - shaftHalfW * 1.6}
          y={collarY - Math.max(4, shaftHalfW * 1.4)}
          width={shaftHalfW * 3.2}
          height={Math.max(4, shaftHalfW * 1.4)}
          rx="1"
          fill={item.stand.hasBrassCollar ? "#b45309" : "#52525b"}
        />
        {/* Cylindrical metallic stem */}
        <rect
          x={tip.x - shaftHalfW}
          y={taperStartY}
          width={shaftHalfW * 2}
          height={Math.max(0, collarY - taperStartY)}
          fill={`url(#steel-grad-${uid})`}
        />
        {/* Sharp conical needle point tapering smoothly to tip (x, y) */}
        <polygon
          points={`${tip.x - shaftHalfW},${taperStartY} ${tip.x + shaftHalfW},${taperStartY} ${tip.x},${tip.y}`}
          fill={`url(#steel-grad-${uid})`}
        />
        {/* Crisp tip edge highlight */}
        <line
          x1={tip.x - shaftHalfW * 0.4}
          y1={taperStartY}
          x2={tip.x}
          y2={tip.y}
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="0.6"
        />
        {/* Subtle engraved upright label far below tip on pillar */}
        {collarY < vh - 12 && (
          <text
            x={base.x}
            y={Math.min(vh - 10, collarY + 18)}
            fill="#a1a1aa"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
            textAnchor="middle"
          >
            {item.stand.label}
          </text>
        )}
      </g>
    );
  };

  // Render formed optical image needle inside aperture clip
  const renderOpticalImage = () => {
    const imgProj = projection.projectedImage;
    const imgState = projection.imageState;
    if (!apScreen || !imgProj || !imgState.valid) return null;

    if (!imgProj.isFocusedInFrontOfEye) {
      // Unfocused light / image near focus or behind eye -> diffuse blurred optical glow across aperture
      return (
        <g clipPath={`url(#ap-clip-${uid})`} filter={`url(#blur-heavy-${uid})`}>
          <rect
            x={apScreen.x - apScreen.r * 0.35}
            y={apScreen.y - apScreen.r}
            width={apScreen.r * 0.7}
            height={apScreen.r * 2}
            fill="rgba(226, 232, 240, 0.25)"
          />
        </g>
      );
    }

    const tip = toScreen(imgProj.tip);
    const base = toScreen(imgProj.base);

    // Direction from base to tip in screen Y (+y is down in SVG)
    const dirY = tip.y >= base.y ? 1 : -1;
    const totalLen = Math.max(12, Math.abs(tip.y - base.y));
    const magScale = Math.min(4.0, Math.max(0.28, Math.abs(imgState.magnification)));
    const rawHalfW = (0.056 / Math.max(imgProj.tip.depthCm, 10)) * pxPerSlope * magScale;
    const halfW = Math.max(1.1, Math.min(12.0, rawHalfW));
    const taperLen = Math.min(totalLen * 0.42, halfW * 13);
    const taperStartY = tip.y - dirY * taperLen;

    // Extend optical stem naturally beyond the aperture frame so it gets clipped cleanly by the circular lens/mirror rim
    const farEndY = base.y - dirY * 220;

    return (
      <g
        clipPath={`url(#ap-clip-${uid})`}
        filter={imgProj.blurAmount > 0.7 ? `url(#blur-med-${uid})` : `url(#blur-soft-${uid})`}
        opacity={imgState.isVirtual ? 0.72 : 0.88}
      >
        {/* Optical stem of imaged needle */}
        <rect
          x={tip.x - halfW}
          y={Math.min(taperStartY, farEndY)}
          width={halfW * 2}
          height={Math.abs(taperStartY - farEndY)}
          fill={`url(#opt-img-grad-${uid})`}
        />
        {/* Crisp conical optical image tip */}
        <polygon
          points={`${tip.x - halfW},${taperStartY} ${tip.x + halfW},${taperStartY} ${tip.x},${tip.y}`}
          fill={`url(#opt-img-grad-${uid})`}
        />
        {/* Delicate glint along optical tip edge */}
        <line
          x1={tip.x - halfW * 0.35}
          y1={taperStartY}
          x2={tip.x}
          y2={tip.y}
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="0.65"
        />
      </g>
    );
  };

  // Determine which physical needles lie behind vs in front of the primary optical aperture
  const apDepth = aperture?.depthCm ?? Infinity;
  const needlesBehindAperture = projection.projectedNeedles.filter((n) => n.tip.depthCm >= apDepth);
  const needlesInFrontOfAperture = projection.projectedNeedles.filter((n) => n.tip.depthCm < apDepth);

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2.5 shadow-xl">
      {/* Header & Controls Bar */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-100">
            Observer Eye View
          </span>
          <span className="text-[10px] font-mono text-zinc-400 hidden sm:inline">
            • Drag viewport horizontally to test parallax
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Bench Viewing End Switcher */}
          <div className="flex items-center bg-zinc-950 p-0.5 rounded-lg border border-zinc-800 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => onViewingSideChange("left")}
              className={`px-2 py-1 rounded transition flex items-center gap-1 ${
                viewingSide === "left"
                  ? "bg-amber-500 text-black font-bold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
              title="Look from 0 cm end toward 150 cm"
            >
              <span>From Left End →</span>
            </button>
            <button
              type="button"
              onClick={() => onViewingSideChange("right")}
              className={`px-2 py-1 rounded transition flex items-center gap-1 ${
                viewingSide === "right"
                  ? "bg-amber-500 text-black font-bold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
              title="Look from 150 cm end toward 0 cm"
            >
              <span>← From Right End</span>
            </button>
          </div>

          {/* Magnifier Zoom */}
          <div className="flex items-center bg-zinc-950 p-0.5 rounded-lg border border-zinc-800 text-[11px] font-mono">
            <ZoomIn className="w-3.5 h-3.5 text-zinc-500 mx-1.5" />
            {([1, 2, 3.5] as const).map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoomFactor(z)}
                className={`px-2 py-1 rounded transition ${
                  zoomFactor === z
                    ? "bg-zinc-800 text-amber-300 font-bold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {z}×
              </button>
            ))}
          </div>

          {/* Center Eye Quick Button */}
          <button
            type="button"
            onClick={() => onEyeHorizontalOffsetChange(0)}
            className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded border border-zinc-700 text-[11px] font-mono flex items-center gap-1 transition"
            title="Re-center observer eye on optical axis"
          >
            <RotateCcw className="w-3 h-3 text-amber-400" />
            <span>Center Eye</span>
          </button>
        </div>
      </div>

      {/* Main Perspective Viewport SVG */}
      <div className="relative rounded-lg overflow-hidden border border-zinc-700/80 bg-[#121418]">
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
            {/* Realistic out-of-focus lab wall & table horizon */}
            <linearGradient id={`room-bg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#272c35" />
              <stop offset="56%" stopColor="#1e232b" />
              <stop offset="58%" stopColor="#14171c" />
              <stop offset="100%" stopColor="#0c0e12" />
            </linearGradient>

            {/* Clear glass lens gradient inside circular aperture */}
            <radialGradient id={`glass-ap-${uid}`} cx="42%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#cbd5e1" stopOpacity="0.34" />
              <stop offset="70%" stopColor="#94a3b8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#475569" stopOpacity="0.46" />
            </radialGradient>

            {/* Silvered mirror front surface gradient */}
            <radialGradient id={`mirror-ap-${uid}`} cx="40%" cy="36%" r="68%">
              <stop offset="0%" stopColor="#f1f5f9" stopOpacity="0.88" />
              <stop offset="65%" stopColor="#cbd5e1" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#64748b" stopOpacity="0.82" />
            </radialGradient>

            {/* Machined physical stainless-steel needle cylinder */}
            <linearGradient id={`steel-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="32%" stopColor="#f8fafc" />
              <stop offset="62%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>

            {/* Optical image needle shading (slightly softer contrast aerial/mirror steel) */}
            <linearGradient id={`opt-img-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="38%" stopColor="#e2e8f0" />
              <stop offset="72%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>

            {/* Optical aperture blur filters */}
            <filter id={`blur-soft-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="0.45" />
            </filter>
            <filter id={`blur-med-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="1.4" />
            </filter>
            <filter id={`blur-heavy-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="7.5" />
            </filter>

            {apScreen && (
              <clipPath id={`ap-clip-${uid}`}>
                <circle cx={apScreen.x} cy={apScreen.y} r={Math.max(1, apScreen.r - 2)} />
              </clipPath>
            )}
          </defs>

          {/* Out-of-focus lab background */}
          <rect x="0" y="0" width={vw} height={vh} fill={`url(#room-bg-${uid})`} />

          {/* Subtle horizon & twin bench rails converging softly in background */}
          <line
            x1={cx - eyeHorizontalOffsetCm * 8 - 110}
            y1={vh}
            x2={cx}
            y2={cy + 34 * zoomFactor * 0.4}
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="3"
          />
          <line
            x1={cx - eyeHorizontalOffsetCm * 8 + 110}
            y1={vh}
            x2={cx}
            y2={cy + 34 * zoomFactor * 0.4}
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="3"
          />

          {/* 1. Physical stands/needles BEHIND the primary optical element (only outside mirror/opaque area) */}
          {needlesBehindAperture.map(renderPhysicalNeedle)}

          {/* 2. Optical Element Frame & Aperture Disk (Convex/Concave Lens or Mirror) */}
          {apScreen && aperture && (
            <g>
              {/* Holder supporting post & dual clamp jaws */}
              <rect
                x={apScreen.x - 5}
                y={apScreen.y + apScreen.r}
                width="10"
                height={vh - (apScreen.y + apScreen.r)}
                fill="#18181b"
                stroke="#27272a"
                strokeWidth="1"
              />
              {/* Left & right thin vertical guide rods on optical holder */}
              <line
                x1={apScreen.x - apScreen.r - 6}
                y1={apScreen.y - apScreen.r - 26}
                x2={apScreen.x - apScreen.r - 6}
                y2={apScreen.y + apScreen.r + 12}
                stroke="#94a3b8"
                strokeWidth="2.4"
              />
              <line
                x1={apScreen.x + apScreen.r + 6}
                y1={apScreen.y - apScreen.r - 26}
                x2={apScreen.x + apScreen.r + 6}
                y2={apScreen.y + apScreen.r + 12}
                stroke="#94a3b8"
                strokeWidth="2.4"
              />
              {/* Top & bottom clamping bars */}
              <rect
                x={apScreen.x - apScreen.r - 10}
                y={apScreen.y - apScreen.r - 7}
                width={(apScreen.r + 10) * 2}
                height="6"
                rx="2"
                fill="#111216"
                stroke="#3f3f46"
                strokeWidth="0.8"
              />
              <rect
                x={apScreen.x - apScreen.r - 10}
                y={apScreen.y + apScreen.r + 1}
                width={(apScreen.r + 10) * 2}
                height="6"
                rx="2"
                fill="#111216"
                stroke="#3f3f46"
                strokeWidth="0.8"
              />

              {/* Circular glass / mirror disk surface */}
              <circle
                cx={apScreen.x}
                cy={apScreen.y}
                r={apScreen.r}
                fill={
                  isLookingAtMirrorBack
                    ? "#27272a"
                    : aperture.element.kind === "mirror"
                    ? `url(#mirror-ap-${uid})`
                    : `url(#glass-ap-${uid})`
                }
                stroke="#1f2937"
                strokeWidth="4"
              />

              {/* Subtle curved specular glass/mirror highlight */}
              {!isLookingAtMirrorBack && (
                <path
                  d={`M ${apScreen.x - apScreen.r * 0.62} ${apScreen.y - apScreen.r * 0.45} A ${
                    apScreen.r * 0.78
                  } ${apScreen.r * 0.78} 0 0 1 ${apScreen.x + apScreen.r * 0.3} ${
                    apScreen.y - apScreen.r * 0.7
                  }`}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              )}

              {/* Subtle center cross-reference dot on holder rim edges only (never blocks needle tip) */}
              <line
                x1={apScreen.x - apScreen.r}
                y1={apScreen.y}
                x2={apScreen.x - apScreen.r + 6}
                y2={apScreen.y}
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="1"
              />
              <line
                x1={apScreen.x + apScreen.r - 6}
                y1={apScreen.y}
                x2={apScreen.x + apScreen.r}
                y2={apScreen.y}
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="1"
              />
            </g>
          )}

          {/* 3. Optically Formed Image (clipped within circular glass / mirror aperture) */}
          {!isLookingAtMirrorBack && renderOpticalImage()}

          {/* Outer metallic rim overlay for clean aperture boundary */}
          {apScreen && (
            <circle
              cx={apScreen.x}
              cy={apScreen.y}
              r={apScreen.r}
              fill="none"
              stroke="#0f172a"
              strokeWidth="3.5"
            />
          )}

          {/* 4. Physical Reference Needle(s) Standing Between Aperture and Observer Eye */}
          {needlesInFrontOfAperture.map(renderPhysicalNeedle)}
        </svg>

        {/* Minimal Mechanical Corner Tag */}
        <div className="pointer-events-none absolute top-2 left-2.5 px-2 py-0.5 rounded bg-black/60 border border-zinc-700/70 text-[10px] font-mono text-zinc-300">
          {viewingSide === "right" ? "Right End Sightline (←)" : "Left End Sightline (→)"} • {zoomFactor}×
        </div>
      </div>

      {/* Physical Lateral Eye-Position Track (Zero numerical parallax/error hints) */}
      <div className="flex items-center gap-3 px-1">
        <span className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1 whitespace-nowrap">
          <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
          <span>Eye Shift (L ↔ R)</span>
        </span>
        <input
          type="range"
          min={-MAX_EYE_OFFSET_CM}
          max={MAX_EYE_OFFSET_CM}
          step={0.05}
          value={eyeHorizontalOffsetCm}
          onChange={(e) => onEyeHorizontalOffsetChange(parseFloat(e.target.value))}
          aria-label="Observer Lateral Eye Position"
          className="flex-1 accent-amber-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
        />
      </div>
    </div>
  );
}
