"use client";

import React, { useId, useRef, useState } from "react";
import { LiquidSightingProjection } from "@/lib/liquidLensEngine";
import {
  ArrowLeftRight,
  Crosshair,
  Eye,
  Move,
  RotateCcw,
  ZoomIn,
} from "lucide-react";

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
const MAX_PAN_SLOPE = 0.09;

export interface ViewportCameraFrame {
  vw: number;
  vh: number;
  cx: number;
  cy: number;
  pxPerSlope: number;
  camSlopeX: number;
  camSlopeY: number;
}

export function computeSightingViewportFrame(params: {
  projection: LiquidSightingProjection;
  eyeShiftZCm: number;
  zoom: 1 | 2 | 3.5;
  panSlope: { x: number; y: number };
  compact?: boolean;
}): ViewportCameraFrame {
  const vw = 760;
  const vh = params.compact ? 270 : 320;
  const baseSlopeScale = params.compact ? 860 : 980;
  const pxPerSlope = baseSlopeScale * params.zoom;

  const ap = params.projection.lensApertureScreen;
  const originSlopeX = ap ? ap.cx : 0;
  const originSlopeY = ap ? ap.cy : -(params.eyeShiftZCm + 2.5) / 56.0;

  return {
    vw,
    vh,
    cx: vw / 2,
    cy: vh / 2,
    pxPerSlope,
    camSlopeX: originSlopeX - params.panSlope.x,
    camSlopeY: originSlopeY - params.panSlope.y,
  };
}

export function mapSlopeToViewport(
  sx: number,
  sy: number,
  frame: ViewportCameraFrame
): { x: number; y: number } {
  return {
    x: frame.cx + (sx - frame.camSlopeX) * frame.pxPerSlope,
    y: frame.cy + (sy - frame.camSlopeY) * frame.pxPerSlope,
  };
}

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
  const [dragMode, setDragMode] = useState<"eye" | "pan">("eye");
  const [panSlope, setPanSlope] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const dragRef = useRef<{
    mode: "eye" | "pan";
    startClientX: number;
    startClientY: number;
    startXCm: number;
    startZCm: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const frame = computeSightingViewportFrame({
    projection,
    eyeShiftZCm,
    zoom,
    panSlope,
    compact,
  });
  const { vw, vh, pxPerSlope } = frame;

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const activeMode: "eye" | "pan" =
      e.shiftKey || e.button === 1 ? "pan" : dragMode;
    dragRef.current = {
      mode: activeMode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startXCm: eyeShiftXCm,
      startZCm: eyeShiftZCm,
      startPanX: panSlope.x,
      startPanY: panSlope.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPx = e.clientX - dragRef.current.startClientX;
    const dyPx = e.clientY - dragRef.current.startClientY;

    if (dragRef.current.mode === "pan") {
      const dxSvg = dxPx * (vw / rect.width);
      const dySvg = dyPx * (vh / rect.height);
      const nextPanX = Math.max(
        -MAX_PAN_SLOPE,
        Math.min(MAX_PAN_SLOPE, dragRef.current.startPanX + dxSvg / pxPerSlope)
      );
      const nextPanY = Math.max(
        -MAX_PAN_SLOPE,
        Math.min(MAX_PAN_SLOPE, dragRef.current.startPanY + dySvg / pxPerSlope)
      );
      setPanSlope({ x: nextPanX, y: nextPanY });
      return;
    }

    const nextX = Math.max(
      -MAX_SHIFT_X,
      Math.min(
        MAX_SHIFT_X,
        dragRef.current.startXCm + (dxPx / rect.width) * (MAX_SHIFT_X * 2.1)
      )
    );
    const nextZ = Math.max(
      -MAX_SHIFT_Z,
      Math.min(
        MAX_SHIFT_Z,
        dragRef.current.startZCm + (dyPx / rect.height) * (MAX_SHIFT_Z * 2.1)
      )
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
        ...mapSlopeToViewport(ap.cx, ap.cy, frame),
        r: Math.max(24, ap.rx * pxPerSlope),
      }
    : null;

  const isPanned = Math.abs(panSlope.x) > 1e-5 || Math.abs(panSlope.y) > 1e-5;

  const renderHorizontalNeedle = (
    needle: NonNullable<LiquidSightingProjection["physicalNeedle"]>,
    opts: { isImage: boolean; blur?: number; isVirtual?: boolean }
  ) => {
    const tailPt = mapSlopeToViewport(needle.shaftEndScreenX, needle.shaftEndScreenY, frame);
    const tipPt = mapSlopeToViewport(needle.tipScreenX, needle.tipScreenY, frame);
    const x1 = tailPt.x;
    const y1 = tailPt.y;
    const x2 = tipPt.x;
    const y2 = tipPt.y;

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
    <div className="w-full min-w-0 overflow-hidden bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2.5 shadow-xl">
      {/* Header Controls */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-zinc-800 pb-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <Eye className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-100 truncate">
            Overhead Optical Sighting Viewport
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Drag Mode: Physical Observer Shift vs Independent Camera Pan */}
          <div
            className="flex items-center bg-zinc-950 p-0.5 rounded-lg border border-zinc-800 text-[10px] font-mono"
            role="group"
            aria-label="Viewport Drag Mode"
          >
            <button
              type="button"
              onClick={() => setDragMode("eye")}
              className={`px-2 py-0.5 rounded flex items-center gap-1 transition ${
                dragMode === "eye"
                  ? "bg-amber-500 text-black font-bold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
              title="Drag canvas to shift physical eye position (parallax)"
            >
              <Eye className="w-3 h-3" />
              <span>Move Eye</span>
            </button>
            <button
              type="button"
              onClick={() => setDragMode("pan")}
              className={`px-2 py-0.5 rounded flex items-center gap-1 transition ${
                dragMode === "pan"
                  ? "bg-amber-500 text-black font-bold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
              title="Drag canvas (or Shift+Drag) to pan camera framing without shifting eye"
            >
              <Move className="w-3 h-3" />
              <span>Pan View</span>
            </button>
          </div>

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

          {isPanned && (
            <button
              type="button"
              onClick={() => setPanSlope({ x: 0, y: 0 })}
              className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded border border-zinc-700 text-[10px] font-mono flex items-center gap-1 transition"
              title="Re-center camera framing around lens without changing observer eye position"
            >
              <Crosshair className="w-3 h-3 text-amber-400" />
              <span>Center Frame</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onEyeShiftZChange(0);
              onEyeShiftXChange(0);
              setPanSlope({ x: 0, y: 0 });
            }}
            className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded border border-zinc-700 text-[11px] font-mono flex items-center gap-1 transition"
          >
            <RotateCcw className="w-3 h-3 text-amber-400" />
            <span>Center Eye</span>
          </button>
        </div>
      </div>

      {/* Viewport Canvas */}
      <div className="relative rounded-lg overflow-hidden border border-zinc-700/80 bg-[#14171d] w-full">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${vw} ${vh}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full h-auto block select-none touch-none ${
            dragMode === "pan" ? "cursor-grab active:cursor-grabbing" : "cursor-move"
          }`}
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
          Overhead Angled Sightline • {zoom}× • {dragMode === "pan" ? "Pan Mode" : "Shift+Drag to Pan"}
        </div>
      </div>

      {/* Side-to-Side Physical Observer Position Controls (Parallax Inspection) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full min-w-0">
        <div className="min-w-0 flex flex-col gap-1.5 bg-zinc-950/70 border border-zinc-800/80 rounded-lg px-2.5 py-2">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1.5 min-w-0">
              <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">Eye Shift (⊥ Needle)</span>
            </span>
          </div>
          <input
            type="range"
            min={-MAX_SHIFT_Z}
            max={MAX_SHIFT_Z}
            step={0.04}
            value={eyeShiftZCm}
            onChange={(e) => onEyeShiftZChange(parseFloat(e.target.value))}
            aria-label="Observer Eye Shift Perpendicular to Needle"
            className="w-full min-w-0 accent-amber-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
          />
        </div>

        <div className="min-w-0 flex flex-col gap-1.5 bg-zinc-950/70 border border-zinc-800/80 rounded-lg px-2.5 py-2">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[10px] font-mono text-zinc-400 uppercase flex items-center gap-1.5 min-w-0">
              <ArrowLeftRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="truncate">Eye Shift (∥ Tip Gap)</span>
            </span>
          </div>
          <input
            type="range"
            min={-MAX_SHIFT_X}
            max={MAX_SHIFT_X}
            step={0.04}
            value={eyeShiftXCm}
            onChange={(e) => onEyeShiftXChange(parseFloat(e.target.value))}
            aria-label="Observer Eye Shift Along Needle"
            className="w-full min-w-0 accent-amber-500 cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
          />
        </div>
      </div>
    </div>
  );
}
