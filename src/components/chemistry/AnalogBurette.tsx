"use client";

import React, { useState, useEffect, useRef } from "react";
import { Droplet, Play, Square, ZoomIn, RotateCcw } from "lucide-react";

interface AnalogBuretteProps {
  currentDispensedVolume: number; // 0.0 to 50.0 mL
  onDispenseDrop: (amount: number) => void;
  onRefill: () => void;
  disabled?: boolean;
}

export default function AnalogBurette({
  currentDispensedVolume,
  onDispenseDrop,
  onRefill,
  disabled = false,
}: AnalogBuretteProps) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [stopcockAngle, setStopcockAngle] = useState(0); // 0 = closed (horizontal), 90 = open (vertical)
  const [zoomTargetVolume, setZoomTargetVolume] = useState<number>(currentDispensedVolume);
  const streamTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync zoom target with current volume when dispensed
  useEffect(() => {
    setZoomTargetVolume(currentDispensedVolume);
  }, [currentDispensedVolume]);

  // Handle continuous stream flow
  useEffect(() => {
    if (isStreaming && !disabled && currentDispensedVolume < 50.0) {
      setStopcockAngle(90);
      streamTimerRef.current = setInterval(() => {
        onDispenseDrop(0.1); // stream rate: 0.1 mL per 120ms
      }, 120);
    } else {
      setStopcockAngle(0);
      if (streamTimerRef.current) {
        clearInterval(streamTimerRef.current);
        streamTimerRef.current = null;
      }
      setIsStreaming(false);
    }

    return () => {
      if (streamTimerRef.current) {
        clearInterval(streamTimerRef.current);
      }
    };
  }, [isStreaming, disabled, currentDispensedVolume, onDispenseDrop]);

  const handleSingleDrop = () => {
    if (disabled || currentDispensedVolume >= 50.0) return;
    setStopcockAngle(45);
    setTimeout(() => setStopcockAngle(0), 200);
    onDispenseDrop(0.05); // standard dropwise volume: 0.05 mL
  };

  const toggleStream = () => {
    if (disabled || currentDispensedVolume >= 50.0) return;
    setIsStreaming((prev) => !prev);
  };

  // Visible scale range in the zoom magnifier viewport
  // Shows roughly 2.5 mL above and 2.5 mL below the current meniscus
  const zoomCenter = zoomTargetVolume;
  const zoomMin = Math.max(0, zoomCenter - 2.5);
  const zoomMax = Math.min(50, zoomCenter + 2.5);

  return (
    <div className="flex flex-col lg:flex-row items-center lg:items-start gap-4 bg-zinc-950 p-4 rounded-2xl border border-zinc-800 shadow-2xl">
      {/* ── RETORT STAND & FULL BURETTE COLUMN ───────────────────────── */}
      <div className="relative flex flex-col items-center select-none">
        <svg width="140" height="460" viewBox="0 0 140 460" className="overflow-visible">
          <defs>
            {/* Dark purple KMnO4 gradient */}
            <linearGradient id="kmno4Liquid" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#581c87" />
              <stop offset="40%" stopColor="#7e22ce" />
              <stop offset="80%" stopColor="#6b21a8" />
              <stop offset="100%" stopColor="#3b0764" />
            </linearGradient>

            {/* Burette glass shine */}
            <linearGradient id="buretteGlass" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
              <stop offset="15%" stopColor="#94a3b8" stopOpacity="0.1" />
              <stop offset="85%" stopColor="#94a3b8" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.5" />
            </linearGradient>

            {/* Iron Retort Stand */}
            <linearGradient id="ironStand" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="50%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>

          {/* Retort Stand Base & Rod */}
          <polygon points="10,455 130,455 120,445 20,445" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="25" y="10" width="8" height="435" fill="url(#ironStand)" stroke="#0f172a" strokeWidth="1" />

          {/* Retort Stand Clamps holding the burette */}
          <g transform="translate(29, 90)">
            <rect x="0" y="-5" width="45" height="10" fill="#475569" stroke="#1e293b" strokeWidth="1" />
            <circle cx="45" cy="0" r="7" fill="#64748b" stroke="#1e293b" strokeWidth="1" />
          </g>
          <g transform="translate(29, 280)">
            <rect x="0" y="-5" width="45" height="10" fill="#475569" stroke="#1e293b" strokeWidth="1" />
            <circle cx="45" cy="0" r="7" fill="#64748b" stroke="#1e293b" strokeWidth="1" />
          </g>

          {/* White Contrast Tile mounted behind the burette tube for reading */}
          <rect
            x="64"
            y="25"
            width="32"
            height="330"
            rx="3"
            fill="#ffffff"
            fillOpacity="0.95"
            stroke="#cbd5e1"
            strokeWidth="1"
          />

          {/* ── Glass Burette Tube (Vertical 50 mL Column) ──────────── */}
          <g transform="translate(72, 25)">
            {/* Tube background */}
            <rect x="0" y="0" width="16" height="330" fill="#f8fafc" />

            {/* Potassium Permanganate Liquid Column */}
            {/* 0 mL dispensed = full column (liquid from top to bottom) */}
            {/* 50 mL dispensed = empty column */}
            {(() => {
              const liquidTopY = (currentDispensedVolume / 50.0) * 320;
              const liquidHeight = Math.max(0, 320 - liquidTopY);
              return (
                liquidHeight > 0 && (
                  <rect
                    x="1"
                    y={liquidTopY}
                    width="14"
                    height={liquidHeight}
                    fill="url(#kmno4Liquid)"
                  />
                )
              );
            })()}

            {/* Analog Graduation Scale Ticks on Burette Body */}
            {Array.from({ length: 51 }, (_, i) => {
              const y = (i / 50) * 320;
              const isMajor = i % 10 === 0;
              const isMedium = i % 5 === 0 && !isMajor;
              const tickLength = isMajor ? 7 : isMedium ? 4.5 : 2.5;

              return (
                <g key={i}>
                  <line
                    x1="1"
                    y1={y}
                    x2={1 + tickLength}
                    y2={y}
                    stroke="#0f172a"
                    strokeWidth={isMajor ? "1" : "0.6"}
                  />
                  {isMajor && (
                    <text
                      x="10"
                      y={y + 3}
                      fontSize="6.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                      fill="#09090b"
                    >
                      {i}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Outer Glass Tube Shell */}
            <rect
              x="0"
              y="0"
              width="16"
              height="330"
              fill="url(#buretteGlass)"
              stroke="#64748b"
              strokeWidth="1.2"
            />

            {/* Burette Funnel Top */}
            <polygon points="-4,-6 20,-6 16,0 0,0" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />

            {/* ── Lower Taper, Stopcock, and Jet Tip ──────────────────── */}
            <g transform="translate(0, 330)">
              {/* Glass Taper */}
              <polygon points="0,0 16,0 11,20 5,20" fill="url(#buretteGlass)" stroke="#64748b" strokeWidth="1" />

              {/* Stopcock Housing */}
              <rect x="2" y="20" width="12" height="18" rx="2" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />

              {/* Stopcock Handle / Key (rotates based on state) */}
              <g transform={`translate(8, 29) rotate(${stopcockAngle})`}>
                <rect x="-16" y="-3.5" width="32" height="7" rx="2" fill="#0284c7" stroke="#0369a1" strokeWidth="1" />
                <circle cx="0" cy="0" r="4.5" fill="#38bdf8" />
              </g>

              {/* Delivery Jet Tip */}
              <polygon points="5,38 11,38 9,65 7,65" fill="url(#buretteGlass)" stroke="#64748b" strokeWidth="1" />

              {/* Droplet emerging when active */}
              {(isStreaming || stopcockAngle > 0) && (
                <path
                  d="M 8,66 C 6,70 5,74 8,76 C 11,74 10,70 8,66 Z"
                  fill="#7e22ce"
                  className="animate-bounce"
                />
              )}
            </g>
          </g>
        </svg>

        <div className="text-[10px] font-mono text-zinc-400 mt-1">
          50 mL Class-A Burette
        </div>
      </div>

      {/* ── RIGHT PANEL: INTERACTIVE ANALOG MENISCUS MAGNIFIER & CONTROLS ── */}
      <div className="flex-1 flex flex-col space-y-4 max-w-md w-full">
        {/* Analog Meniscus Zoom Lens (Simulating Lab Magnifying Loupe) */}
        <div className="bg-zinc-900 border-2 border-amber-500/40 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <ZoomIn className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider">
                Meniscus Magnifier Lens
              </span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-amber-300 border border-zinc-700">
              LEAST COUNT: 0.1 mL
            </span>
          </div>

          <p className="text-[11px] font-mono text-zinc-400 mb-3 leading-relaxed">
            Read the <span className="text-zinc-200 font-bold">upper meniscus</span> against the millimeter marks. No digital display provided — observe and note down the reading manually.
          </p>

          {/* Magnified Scale SVG */}
          <div className="relative w-full h-52 bg-white rounded-xl border-4 border-zinc-700 overflow-hidden flex items-center justify-center select-none shadow-inner">
            <svg width="340" height="200" viewBox="0 0 340 200" className="overflow-visible">
              <defs>
                <linearGradient id="magnifiedKmno4" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#3b0764" stopOpacity="0.98" />
                </linearGradient>

                <linearGradient id="meniscusCurvature" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2e1065" />
                  <stop offset="25%" stopColor="#6b21a8" />
                  <stop offset="50%" stopColor="#7e22ce" />
                  <stop offset="75%" stopColor="#6b21a8" />
                  <stop offset="100%" stopColor="#2e1065" />
                </linearGradient>
              </defs>

              {/* White background glass wall */}
              <rect x="0" y="0" width="340" height="200" fill="#f8fafc" />

              {/* Graduations spanning from (zoomMin) to (zoomMax) */}
              {(() => {
                // Pixel height is 200px for (zoomMax - zoomMin) mL
                const range = Math.max(1, zoomMax - zoomMin);
                const pxPerMl = 200 / range;

                // Meniscus Y position
                const meniscusY = (currentDispensedVolume - zoomMin) * pxPerMl;

                // Generate 0.1 mL graduation ticks in visible range
                const startTick = Math.floor(zoomMin * 10);
                const endTick = Math.ceil(zoomMax * 10);

                const ticks = [];
                for (let t = startTick; t <= endTick; t++) {
                  const vol = t / 10;
                  const y = (vol - zoomMin) * pxPerMl;
                  const isInteger = t % 10 === 0;
                  const isHalf = t % 5 === 0 && !isInteger;

                  ticks.push(
                    <g key={t}>
                      {/* Left tick mark */}
                      <line
                        x1="20"
                        y1={y}
                        x2={isInteger ? "75" : isHalf ? "55" : "38"}
                        y2={y}
                        stroke="#0f172a"
                        strokeWidth={isInteger ? "2.2" : isHalf ? "1.5" : "1"}
                      />

                      {/* Numeric Label for whole mL */}
                      {isInteger && (
                        <text
                          x="95"
                          y={y + 6}
                          fontFamily="monospace"
                          fontSize="18"
                          fontWeight="bold"
                          fill="#09090b"
                        >
                          {vol.toFixed(0)}
                        </text>
                      )}
                    </g>
                  );
                }

                return (
                  <g>
                    {/* Liquid fill below meniscus level */}
                    {meniscusY < 200 && (
                      <g>
                        <rect
                          x="0"
                          y={Math.max(0, meniscusY)}
                          width="340"
                          height={Math.max(0, 200 - meniscusY)}
                          fill="url(#magnifiedKmno4)"
                        />

                        {/* Curved Upper Meniscus Border */}
                        <path
                          d={`
                            M 0,${meniscusY}
                            Q 170,${meniscusY + 8} 340,${meniscusY}
                            L 340,${meniscusY + 4}
                            Q 170,${meniscusY + 12} 0,${meniscusY + 4}
                            Z
                          `}
                          fill="url(#meniscusCurvature)"
                        />
                      </g>
                    )}

                    {/* Scale Ticks rendered over liquid */}
                    {ticks}

                    {/* Eye level horizontal alignment guide wire */}
                    <line
                      x1="0"
                      y1={meniscusY}
                      x2="340"
                      y2={meniscusY}
                      stroke="#dc2626"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                      strokeOpacity="0.75"
                    />
                  </g>
                );
              })()}
            </svg>
          </div>

          {/* Slider to adjust magnifying loupe position along burette */}
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-[10px] font-mono text-zinc-400">
              <span>Scroll Magnifier along Burette:</span>
              <button
                type="button"
                onClick={() => setZoomTargetVolume(currentDispensedVolume)}
                className="text-amber-400 hover:underline"
              >
                Jump to Meniscus
              </button>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              step="0.5"
              value={zoomTargetVolume}
              onChange={(e) => setZoomTargetVolume(parseFloat(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        {/* ── STOPCOCK CONTROLS (Fine Dropwise vs Stream) ─────────────── */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 space-y-3">
          <div className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center justify-between">
            <span>Burette Stopcock Flow Control</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                isStreaming
                  ? "bg-rose-950 text-rose-300 border border-rose-800 animate-pulse"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {isStreaming ? "STREAM OPEN" : "CLOSED"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Fine Dropwise Addition Button */}
            <button
              type="button"
              onClick={handleSingleDrop}
              disabled={disabled || isStreaming || currentDispensedVolume >= 50.0}
              className="py-2.5 px-3 bg-zinc-800 hover:bg-zinc-700 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-zinc-100 rounded-lg text-xs font-mono font-semibold transition border border-zinc-700 flex items-center justify-center gap-2 shadow-sm"
              title="Click to release a single drop (~0.05 mL)"
            >
              <Droplet className="w-4 h-4 text-purple-400" />
              <span>Add 1 Drop</span>
            </button>

            {/* Coarse Steady Stream Toggle */}
            <button
              type="button"
              onClick={toggleStream}
              disabled={disabled || currentDispensedVolume >= 50.0}
              className={`py-2.5 px-3 active:scale-95 disabled:opacity-40 disabled:pointer-events-none rounded-lg text-xs font-mono font-semibold transition border flex items-center justify-center gap-2 shadow-sm ${
                isStreaming
                  ? "bg-rose-600 hover:bg-rose-500 text-white border-rose-500"
                  : "bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border-zinc-700"
              }`}
              title="Toggle continuous steady stream flow"
            >
              {isStreaming ? (
                <>
                  <Square className="w-4 h-4 fill-current text-white" />
                  <span>Stop Stream</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 text-emerald-400" />
                  <span>Steady Stream</span>
                </>
              )}
            </button>
          </div>

          {/* Refill Burette Option */}
          <div className="pt-2 border-t border-zinc-800 flex justify-between items-center">
            <span className="text-[10px] font-mono text-zinc-500">
              Need fresh KMnO₄ to the zero mark?
            </span>
            <button
              type="button"
              onClick={onRefill}
              disabled={disabled || isStreaming}
              className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-mono rounded border border-zinc-700 flex items-center gap-1.5 transition active:scale-95"
            >
              <RotateCcw className="w-3 h-3 text-amber-400" />
              <span>Refill to 0.0 mL</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
