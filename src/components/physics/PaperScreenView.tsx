"use client";

import React, { useId } from "react";
import { DistantWindowScreenProjection } from "@/lib/opticsEngine";
import { FileText, Sun } from "lucide-react";

interface PaperScreenViewProps {
  projection: DistantWindowScreenProjection;
  compact?: boolean;
}

export default function PaperScreenView({
  projection,
  compact = false,
}: PaperScreenViewProps) {
  const uid = useId().replace(/:/g, "");

  const vw = 760;
  const vh = compact ? 300 : 370;
  const cx = vw / 2;
  const cy = vh / 2;
  const pxPerCm = compact ? 22 : 27;

  // Vertical paper/notebook sheet (11 cm wide x 12 cm tall)
  const paperW = 11 * pxPerCm;
  const paperH = 11.4 * pxPerCm;
  const paperX = cx - paperW / 2;
  const paperY = cy - paperH / 2 - 4;

  const spotX = cx + projection.spotCenterXCm * pxPerCm;
  const spotY = cy - 4 - projection.spotCenterYCm * pxPerCm;

  // Continuous circle-of-confusion optical blur radius in SVG pixels
  const blurStdDev = projection.hasRealFocus
    ? Math.min(44, Math.max(0.25, projection.blurRadiusCm * 20))
    : Math.min(48, Math.max(14, projection.beamRadiusCm * 10));

  const imgHalfH = Math.max(14, Math.abs(projection.windowImageHeightCm) * pxPerCm * 1.45);
  const imgHalfW = imgHalfH * 0.82;
  const beamRadiusPx = Math.max(imgHalfH, projection.beamRadiusCm * pxPerCm);
  const signY = projection.windowImageHeightCm < 0 ? -1 : 1; // < 0 means inverted image

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2.5 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-100">
            Paper / Notebook Screen Surface (Stand S)
          </span>
          <span className="text-[10px] font-mono text-zinc-400 hidden sm:inline">
            • Slide stand S along the rail to observe focus sharpness by eye
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">
          <Sun className={`w-3.5 h-3.5 ${projection.windowOn ? "text-amber-400" : "text-zinc-600"}`} />
          <span>{projection.windowOn ? "Distant Window Light: ON" : "Window Light: OFF"}</span>
        </div>
      </div>

      {/* Live Physical Paper Surface Inspection Viewport */}
      <div className="relative rounded-lg overflow-hidden border border-zinc-700/80 bg-[#121418]">
        <svg viewBox={`0 0 ${vw} ${vh}`} className="w-full h-auto block select-none">
          <defs>
            <linearGradient id={`lab-wall-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e2229" />
              <stop offset="100%" stopColor="#0f1115" />
            </linearGradient>

            {/* Realistic white notebook sheet shading */}
            <linearGradient id={`paper-sheet-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={projection.windowOn ? "#d6d1c4" : "#c8c3b8"} />
              <stop offset="100%" stopColor={projection.windowOn ? "#cbc5b7" : "#bcb7ab"} />
            </linearGradient>

            <clipPath id={`paper-clip-${uid}`}>
              <rect x={paperX} y={paperY} width={paperW} height={paperH} rx="2" />
            </clipPath>

            {/* Optical circle-of-confusion blur filter driven strictly by opticsEngine */}
            <filter id={`spot-blur-${uid}`} x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation={blurStdDev} />
            </filter>

            <filter id={`halo-blur-${uid}`} x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation={Math.max(8, blurStdDev * 0.85)} />
            </filter>

            <radialGradient id={`bokeh-patch-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffef5" stopOpacity={Math.min(0.95, projection.relativeIntensity * 1.1)} />
              <stop offset="65%" stopColor="#e0f2fe" stopOpacity={projection.relativeIntensity * 0.65} />
              <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Dim laboratory room backdrop */}
          <rect x="0" y="0" width={vw} height={vh} fill={`url(#lab-wall-${uid})`} />

          {/* Lower chrome stand stem & black jaw clip holding paper card */}
          <rect x={cx - 4.5} y={paperY + paperH} width="9" height={vh - (paperY + paperH)} fill="#94a3b8" />
          <rect x={cx - 26} y={paperY + paperH - 5} width="52" height="12" rx="2" fill="#18181b" stroke="#3f3f46" strokeWidth="1" />

          {/* Shadow behind paper card */}
          <rect x={paperX + 5} y={paperY + 5} width={paperW} height={paperH} rx="2" fill="rgba(0,0,0,0.45)" />

          {/* Cream-white ruled notebook card surface */}
          <rect
            x={paperX}
            y={paperY}
            width={paperW}
            height={paperH}
            rx="2"
            fill={`url(#paper-sheet-${uid})`}
            stroke="#94a3b8"
            strokeWidth="1"
          />

          {/* Faint ruled notebook lines & margin */}
          <g clipPath={`url(#paper-clip-${uid})`} opacity="0.45">
            <line
              x1={paperX + 34}
              y1={paperY}
              x2={paperX + 34}
              y2={paperY + paperH}
              stroke="#fda4af"
              strokeWidth="1"
            />
            {Array.from({ length: 14 }, (_, i) => {
              const ly = paperY + 24 + i * 20;
              return (
                <line
                  key={i}
                  x1={paperX}
                  y1={ly}
                  x2={paperX + paperW}
                  y2={ly}
                  stroke="#93c5fd"
                  strokeWidth="0.65"
                />
              );
            })}
          </g>

          {/* Optical Projection Falling onto the Paper Surface */}
          {projection.screenMounted && projection.windowOn && projection.lit && (
            <g clipPath={`url(#paper-clip-${uid})`}>
              {/* Diffuse light patch proportional to beam circle-of-confusion radius */}
              <circle
                cx={spotX}
                cy={spotY}
                r={beamRadiusPx}
                fill={`url(#bokeh-patch-${uid})`}
                filter={`url(#halo-blur-${uid})`}
              />

              {/* Real Focused / Near-Focus Distant Window Silhouette (Inverts when windowImageHeightCm < 0) */}
              {projection.hasRealFocus && (
                <g
                  transform={`translate(${spotX}, ${spotY}) scale(1, ${signY})`}
                  filter={`url(#spot-blur-${uid})`}
                  opacity={Math.max(0.18, Math.min(0.98, projection.relativeIntensity * 1.15))}
                >
                  {/* Dark outer window frame recess */}
                  <rect
                    x={-imgHalfW - 4}
                    y={-imgHalfH - 4}
                    width={(imgHalfW + 4) * 2}
                    height={(imgHalfH + 4) * 2}
                    rx="1.5"
                    fill="#334155"
                    opacity="0.72"
                  />
                  {/* Upper sunlit sky panes */}
                  <rect
                    x={-imgHalfW}
                    y={-imgHalfH}
                    width={imgHalfW * 2}
                    height={imgHalfH * 1.25}
                    fill="#f8fafc"
                  />
                  {/* Warm sunlit lower courtyard / sill */}
                  <rect
                    x={-imgHalfW}
                    y={imgHalfH * 0.25}
                    width={imgHalfW * 2}
                    height={imgHalfH * 0.75}
                    fill="#bae6fd"
                  />
                  {/* Distant outdoor tree/building horizon silhouette (makes inversion immediately unmistakable!) */}
                  <path
                    d={`M ${-imgHalfW} ${imgHalfH} L ${-imgHalfW} ${imgHalfH * 0.35} Q ${-imgHalfW * 0.45} ${imgHalfH * 0.05} ${0} ${imgHalfH * 0.38} Q ${imgHalfW * 0.55} ${imgHalfH * 0.1} ${imgHalfW} ${imgHalfH * 0.42} L ${imgHalfW} ${imgHalfH} Z`}
                    fill="#15803d"
                    opacity="0.75"
                  />
                  {/* Window vertical & horizontal mullions (4-pane casement crossbars) */}
                  <rect x={-2.2} y={-imgHalfH} width="4.4" height={imgHalfH * 2} fill="#1e293b" />
                  <rect x={-imgHalfW} y={-2.2} width={imgHalfW * 2} height="4.4" fill="#1e293b" />
                </g>
              )}
            </g>
          )}
        </svg>

        {!projection.screenMounted && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-mono text-zinc-300 p-4 text-center">
            Mount Stand S (Paper Screen) from the bench tray to view projected distant-window light on its surface.
          </div>
        )}
      </div>
    </div>
  );
}
