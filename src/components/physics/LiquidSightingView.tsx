"use client";

import React, { useId, useRef, useState } from "react";
import { LiquidSightingProjection } from "@/lib/liquidLensEngine";
import { ArrowLeftRight, Eye, RotateCcw, ZoomIn } from "lucide-react";

interface LiquidSightingViewProps {
  projection: LiquidSightingProjection;
  mirrorMounted: boolean;
  lensMounted: boolean;
  standMounted: boolean;
  liquidFillFraction: number;
  eyeShiftZCm: number;
  onEyeShiftZChange: (zCm: number) => void;
  eyeShiftXCm: number;
  onEyeShiftXChange: (xCm: number) => void;
  compact?: boolean;
}

const MAX_SHIFT_Z = 3.0;
const MAX_SHIFT_X = 2.5;

export default function LiquidSightingView({
  projection,
  mirrorMounted,
  lensMounted,
  standMounted,
  liquidFillFraction,
  eyeShiftZCm,
  onEyeShiftZChange,
  eyeShiftXCm,
  onEyeShiftXChange,
  compact = false,
}: LiquidSightingViewProps) {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState<1 | 2 | 3.5>(2);
  const dragRef = useRef<{
    startClientX: number;
    startClientY: number;
    startXCm: number;
    startZCm: number;
  } | null>(null);

  const vw = 760;
  const vh = compact ? 270 : 320;
  const cx = vw / 2;
  const cy = vh / 2;
  const pxPerSlope = 1400 * zoom;

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startXCm: eyeShiftXCm,
      startZCm: eyeShiftZCm,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPx = e.clientX - dragRef.current.startClientX;
    const dyPx = e.clientY - dragRef.current.startClientY;

    const nextX = Math.max(
      -MAX_SHIFT_X,
      Math.min(MAX_SHIFT_X, dragRef.current.startXCm + (dxPx / rect.width) * (MAX_SHIFT_X * 2.1))
    );
    const nextZ = Math.max(
      -MAX_SHIFT_Z,
      Math.min(MAX_SHIFT_Z, dragRef.current.startZCm + (dyPx / rect.height) * (MAX_SHIFT_Z * 2.1))
    );
    onEyeShiftXChange(Number(nextX.toFixed(3)));
    onEyeShiftZChange(Number(nextZ.toFixed(3)));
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

  const ap = projection.lensApertureScreen;
  const apScreen = ap
    ? {
        x: cx + ap.cx * pxPerSlope,
        y: cy + ap.cy * pxPerSlope,
        r: Math.max(24, ap.rx * pxPerSlope),
      }
    : null;

  const renderHorizontalNeedle = (
    needle: NonNullable<LiquidSightingProjection["physicalNeedle"]>,
    opts: { isImage: boolean; blur?: number; isVirtual?: boolean }
  ) => {
    const x1 = cx + needle.shaftEndScreenX * pxPerSlope;
    const y1 = cy + needle.shaftEndScreenY * pxPerSlope;
    const x2 = cx + needle.tipScreenX * pxPerSlope;
    const y2 = cy + needle.tipScreenY * pxPerSlope;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) return null;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    const halfW = Math.max(1.2, Math.min(7.5, (0.048 / Math.max(needle.depthCm, 8)) * pxPerSlope));
    const taperLen = Math.min(len * 0.45, halfW * 13);
    const shoulderX = x2 - ux * taperLen;
    const shoulderY = y2 - uy * taperLen;

    const polyPoints = [
      `${x1 + nx * halfW},${y1 + ny * halfW}`,
      `${shoulderX + nx * halfW},${shoulderY + ny * halfW}`,
      `${x2},${y2}`,
      `${shoulderX - nx * halfW},${shoulderY - ny * halfW}`,
      `${x1 - nx * halfW},${y1 - ny * halfW}`,
    ].join(" ");

    const blurFilter =
      opts.isImage && opts.blur && opts.blur > 2.5
        ? `url(#img-blur-heavy-${uid})`
        : opts.isImage
        ? `url(#img-blur-soft-${uid})`
        : undefined;

    return (
      <g
        filter={blurFilter}
        opacity={opts.isImage ? (opts.isVirtual ? 0.65 : 0.86) : 1}
      >
        {/* Soft needle shadow on dark mirror/table background when physical */}
        {!opts.isImage && (
          <polygon
            points={polyPoints}
            fill="rgba(0,0,0,0.32)"
            transform="translate(2, 4)"
          />
        )}
        <polygon
          points={polyPoints}
          fill={opts.isImage ? `url(#img-steel-${uid})` : `url(#phys-steel-${uid})`}
          stroke={opts.isImage ? "rgba(15,23,42,0.5)" : "#0f172a"}
          strokeWidth="0.6"
        />
        {/* Fine centerline specular highlight */}
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="0.6"
        />
      </g>
    );
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2.5 shadow-xl">
      {/* Header Controls */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-100">
            Overhead Optical Sighting Viewport
          </span>
          <span className="text-[10px] font-mono text-zinc-400 hidden sm:inline">
            • Drag viewport or shift eye perpendicular to needle to check parallax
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
            onClick={() => {
              onEyeShiftZChange(0);
              onEyeShiftXChange(0);
            }}
            className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded border border-zinc-700 text-[11px] font-mono flex items-center gap-1 transition"
          >
            <RotateCcw className="w-3 h-3 text-amber-400" />
            <span>Center Eye</span>
          </button>
        </div>
      </div>

      {/* Viewport Canvas */}
      <div className="relative rounded-lg overflow-hidden border border-zinc-700/80 bg-[#14171d]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${vw} ${vh}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-auto block cursor-move select-none touch-none"
        >
          <defs>
            <radialGradient id={`bench-bg-${uid}`} cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#1e242d" />
              <stop offset="100%" stopColor="#0b0d11" />
            </radialGradient>

            {/* Silvered plane mirror top reflection */}
            <radialGradient id={`mirror-face-${uid}`} cx="42%" cy="38%" r="68%">
              <stop offset="0%" stopColor="#f1f5f9" stopOpacity="0.92" />
              <stop offset="65%" stopColor="#cbd5e1" stopOpacity="0.80" />
              <stop offset="100%" stopColor="#64748b" stopOpacity="0.90" />
            </radialGradient>

            {/* Biconvex glass lens resting over mirror */}
            <radialGradient id={`lens-face-${uid}`} cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.52" />
              <stop offset="70%" stopColor="#bae6fd" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.46" />
            </radialGradient>

            {/* Physical metallic needle */}
            <linearGradient id={`phys-steel-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="35%" stopColor="#f8fafc" />
              <stop offset="70%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>

            {/* Reflected optical image needle */}
            <linearGradient id={`img-steel-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="40%" stopColor="#e2e8f0" />
              <stop offset="75%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

            <filter id={`img-blur-soft-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="0.45" />
            </filter>
            <filter id={`img-blur-heavy-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5.0" />
            </filter>

            {apScreen && (
              <clipPath id={`lens-ap-clip-${uid}`}>
                <circle cx={apScreen.x} cy={apScreen.y} r={Math.max(4, apScreen.r - 2)} />
              </clipPath>
            )}
          </defs>

          {/* Bench table backdrop */}
          <rect x="0" y="0" width={vw} height={vh} fill={`url(#bench-bg-${uid})`} />

          {/* Circular Plane Mirror & Resting Convex Lens */}
          {mirrorMounted && apScreen && (
            <g>
              {/* Outer mirror rim & mirror face */}
              <circle
                cx={apScreen.x}
                cy={apScreen.y}
                r={apScreen.r * 1.18}
                fill="#18181b"
                stroke="#3f3f46"
                strokeWidth="2"
              />
              <circle
                cx={apScreen.x}
                cy={apScreen.y}
                r={apScreen.r * 1.12}
                fill={`url(#mirror-face-${uid})`}
                stroke="#475569"
                strokeWidth="1.2"
              />

              {/* Liquid meniscus ring beneath lens when liquid added */}
              {lensMounted && liquidFillFraction > 0 && (
                <circle
                  cx={apScreen.x}
                  cy={apScreen.y}
                  r={apScreen.r * Math.min(1.06, 0.45 + liquidFillFraction * 0.6)}
                  fill="rgba(56, 189, 248, 0.24)"
                  stroke="rgba(125, 211, 252, 0.55)"
                  strokeWidth="1.2"
                />
              )}

              {/* Convex Glass Lens Disk */}
              {lensMounted && (
                <circle
                  cx={apScreen.x}
                  cy={apScreen.y}
                  r={apScreen.r}
                  fill={`url(#lens-face-${uid})`}
                  stroke="#7dd3fc"
                  strokeWidth="1.5"
                />
              )}
            </g>
          )}

          {/* Reflected Image of Horizontal Needle */}
          {mirrorMounted && apScreen && (
            <g clipPath={`url(#lens-ap-clip-${uid})`}>
              {projection.imageResult.reason === "near_collimated" ? (
                <circle
                  cx={apScreen.x}
                  cy={apScreen.y}
                  r={apScreen.r * 0.72}
                  fill="rgba(226, 232, 240, 0.26)"
                  filter={`url(#img-blur-heavy-${uid})`}
                />
              ) : (
                projection.reflectedImageNeedle &&
                renderHorizontalNeedle(projection.reflectedImageNeedle, {
                  isImage: true,
                  blur: projection.reflectedImageNeedle.blurAmount,
                  isVirtual: projection.reflectedImageNeedle.isVirtual,
                })
              )}
            </g>
          )}

          {/* Physical Horizontal Optical Needle Above Apparatus */}
          {standMounted &&
            projection.physicalNeedle &&
            renderHorizontalNeedle(projection.physicalNeedle, { isImage: false })}
        </svg>

        <div className="pointer-events-none absolute top-2 left-2.5 px-2 py-0.5 rounded bg-black/65 border border-zinc-700/80 text-[10px] font-mono text-zinc-300">
          Overhead Angled Sightline • {zoom}×
        </div>
      </div>

      {/* Side-to-Side Head Shift Controls for Parallax Inspection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 px-1 items-center">
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1 whitespace-nowrap">
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
            <span>Eye Shift (⊥ Needle)</span>
          </span>
          <input
            type="range"
            min={-MAX_SHIFT_Z}
            max={MAX_SHIFT_Z}
            step={0.04}
            value={eyeShiftZCm}
            onChange={(e) => onEyeShiftZChange(parseFloat(e.target.value))}
            aria-label="Observer Eye Shift Perpendicular to Needle"
            className="flex-1 accent-amber-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1 whitespace-nowrap">
            <ArrowLeftRight className="w-3.5 h-3.5 text-zinc-400" />
            <span>Eye Shift (∥ Tip Gap)</span>
          </span>
          <input
            type="range"
            min={-MAX_SHIFT_X}
            max={MAX_SHIFT_X}
            step={0.04}
            value={eyeShiftXCm}
            onChange={(e) => onEyeShiftXChange(parseFloat(e.target.value))}
            aria-label="Observer Eye Shift Along Needle"
            className="flex-1 accent-amber-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
          />
        </div>
      </div>
    </div>
  );
}
