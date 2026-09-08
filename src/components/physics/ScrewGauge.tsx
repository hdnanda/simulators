"use client";

import React, { useState } from "react";
import { ZoomIn, ZoomOut, RotateCw } from "lucide-react";

interface ScrewGaugeProps {
  wireDiameterMm: number; // e.g. 0.44 mm
  zeroErrorMm: number; // e.g. +0.02 mm or -0.01 mm or 0.00 mm
}

export default function ScrewGauge({
  wireDiameterMm = 0.44,
  zeroErrorMm = 0.02,
}: ScrewGaugeProps) {
  // Mode: Wire clamped vs Anvils closed (Zero error check)
  const [mode, setMode] = useState<"wire" | "anvilsClosed">("wire");
  const [zoomed, setZoomed] = useState(false);

  // Mechanical observed position
  const observedReadingMm = mode === "wire" ? Math.max(0, wireDiameterMm + zeroErrorMm) : Math.max(0, zeroErrorMm);

  // Pitch = 1.0 mm, 100 circular divisions => LC = 0.01 mm
  const pitchMm = 1.0;
  const circularDivisions = 100;
  const leastCountMm = 0.01;

  // Main scale reading (MSR) is integer mm
  const msrMm = Math.floor(observedReadingMm / pitchMm);
  // Circular scale reading (CSR)
  const csr = Math.round((observedReadingMm - msrMm * pitchMm) / leastCountMm) % circularDivisions;

  // Visual layout
  const svgWidth = 460;
  const svgHeight = 160;

  const gapWidth = mode === "wire" ? Math.min(Math.max(observedReadingMm * 26, 6), 36) : 0;
  const thimbleOffset = mode === "wire" ? Math.min(observedReadingMm * 18, 30) : 0;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-xl w-full select-none">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-300">
            Micrometer Screw Gauge (Pitch: 1.0 mm • 100 Div • LC: 0.01 mm)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode(mode === "wire" ? "anvilsClosed" : "wire")}
            className={`no-comp-drag px-3 py-1 text-xs font-mono rounded transition flex items-center gap-1.5 ${
              mode === "anvilsClosed"
                ? "bg-amber-600 text-black font-semibold"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{mode === "anvilsClosed" ? "Release to Test Wire" : "Close Anvils (Check Zero Error)"}</span>
          </button>

          <button
            type="button"
            onClick={() => setZoomed(!zoomed)}
            className="no-comp-drag p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
            title="Toggle Scale Magnifier"
          >
            {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Realistic Physical Micrometer SVG Graphic (Zero text values) */}
      <div
        className={`relative bg-zinc-950 border border-zinc-800 rounded-lg p-3 flex flex-col items-center justify-center overflow-x-auto shadow-inner transition-transform duration-200 ${
          zoomed ? "scale-110 my-4" : ""
        }`}
      >
        <svg width={svgWidth} height={svgHeight} className="overflow-visible">
          <defs>
            <linearGradient id="sg-metal" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="40%" stopColor="#94a3b8" />
              <stop offset="60%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>

            <linearGradient id="sg-thimble" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="30%" stopColor="#475569" />
              <stop offset="70%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

            <linearGradient id="sg-uframe" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#18181b" />
              <stop offset="50%" stopColor="#27272a" />
              <stop offset="100%" stopColor="#09090b" />
            </linearGradient>

            <pattern id="sg-knurl" width="4" height="4" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="4" y2="4" stroke="#64748b" strokeWidth="0.7" />
              <line x1="0" y1="4" x2="4" y2="0" stroke="#64748b" strokeWidth="0.7" />
            </pattern>
          </defs>

          {/* Heavy Cast U-Frame */}
          <path
            d="M 30 75 C 30 135 120 150 160 150 C 200 150 220 130 220 75 L 205 75 C 205 115 185 135 160 135 C 130 135 45 125 45 75 Z"
            fill="url(#sg-uframe)"
            stroke="#52525b"
            strokeWidth="1.5"
          />
          <text
            x="130"
            y="130"
            fill="#a1a1aa"
            fontSize="9"
            fontFamily="monospace"
            textAnchor="middle"
          >
            0–25mm / 0.01mm
          </text>

          {/* Left Anvil Stud */}
          <rect x="55" y="65" width="16" height="20" fill="url(#sg-metal)" rx="1" />
          <rect x="71" y="68" width="4" height="14" fill="#cbd5e1" />

          {/* Clamped Test Wire */}
          {mode === "wire" && (
            <g>
              <rect
                x="75"
                y="55"
                width={gapWidth}
                height="40"
                fill="#f59e0b"
                stroke="#b45309"
                strokeWidth="0.8"
                opacity="0.9"
              />
              <line x1="75" y1="75" x2={75 + gapWidth} y2="75" stroke="#78350f" strokeWidth="1" strokeDasharray="1 1" />
              <text x={75 + gapWidth / 2} y="50" fill="#fbbf24" fontSize="8" fontFamily="monospace" textAnchor="middle">
                WIRE
              </text>
            </g>
          )}

          {/* Moving Spindle */}
          <rect
            x={75 + gapWidth}
            y="67"
            width={120 - gapWidth}
            height="16"
            fill="url(#sg-metal)"
            stroke="#334155"
            strokeWidth="0.5"
          />

          {/* Main Sleeve (Barrel with Linear Millimeter Scale) */}
          <rect
            x="195"
            y="63"
            width="80"
            height="24"
            fill="url(#sg-metal)"
            stroke="#1e293b"
            strokeWidth="1"
          />

          {/* Sleeve Reference Datum Line */}
          <line x1="195" y1="75" x2={225 + thimbleOffset} y2="75" stroke="#0f172a" strokeWidth="1.2" />

          {/* Millimeter Graduations on Barrel */}
          {[0, 1, 2, 3, 4, 5].map((mm) => {
            const tx = 200 + mm * 8;
            if (tx > 220 + thimbleOffset) return null; // hidden under thimble
            return (
              <g key={mm}>
                <line x1={tx} y1="69" x2={tx} y2="75" stroke="#0f172a" strokeWidth="1" />
                <text x={tx} y="67" fill="#0f172a" fontSize="7" fontFamily="monospace" textAnchor="middle">
                  {mm}
                </text>
                <line x1={tx + 4} y1="75" x2={tx + 4} y2="80" stroke="#0f172a" strokeWidth="0.8" />
              </g>
            );
          })}

          {/* Circular Thimble Bevel */}
          <polygon
            points={`${220 + thimbleOffset},60 ${228 + thimbleOffset},63 ${228 + thimbleOffset},87 ${220 + thimbleOffset},90`}
            fill="#64748b"
            stroke="#1e293b"
            strokeWidth="0.8"
          />
          {/* Main Thimble Body */}
          <rect
            x={228 + thimbleOffset}
            y="60"
            width="65"
            height="30"
            fill="url(#sg-thimble)"
            stroke="#0f172a"
            strokeWidth="1"
            rx="2"
          />

          {/* 100 Circular Scale Divisions on Bevel (read against horizontal datum line y = 75) */}
          {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((delta) => {
            const divNumber = (csr + delta + 100) % 100;
            const yPos = 75 - delta * 3.1;
            if (yPos < 61 || yPos > 89) return null;

            const isFifth = divNumber % 5 === 0;
            const lineLen = isFifth ? 7 : 4;
            const lineX = 222 + thimbleOffset;

            return (
              <g key={delta}>
                <line
                  x1={lineX}
                  y1={yPos}
                  x2={lineX + lineLen}
                  y2={yPos}
                  stroke={delta === 0 ? "#ef4444" : "#f1f5f9"}
                  strokeWidth={delta === 0 ? 1.5 : isFifth ? 1.1 : 0.7}
                />
                {isFifth && (
                  <text
                    x={lineX + lineLen + 2}
                    y={yPos + 2.5}
                    fill={delta === 0 ? "#f87171" : "#e2e8f0"}
                    fontSize="6.5"
                    fontFamily="monospace"
                    fontWeight={delta === 0 ? "bold" : "normal"}
                  >
                    {divNumber}
                  </text>
                )}
              </g>
            );
          })}

          {/* Ratchet Knob */}
          <rect
            x={295 + thimbleOffset}
            y="66"
            width="28"
            height="18"
            fill="url(#sg-knurl)"
            stroke="#334155"
            strokeWidth="1"
            rx="1"
          />
          <circle cx={323 + thimbleOffset} cy="75" r="4" fill="#64748b" />

          {/* Pointer Datum Line on Left of Thimble */}
          <polygon
            points={`${212 + thimbleOffset},75 ${206 + thimbleOffset},71 ${206 + thimbleOffset},79`}
            fill="#ef4444"
          />
        </svg>

        <div className="text-[10px] font-mono text-zinc-500 mt-2">
          Inspect sleeve graduation against thimble edge and horizontal datum line.
        </div>
      </div>
    </div>
  );
}
