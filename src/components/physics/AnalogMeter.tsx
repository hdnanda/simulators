"use client";

import React, { useId, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";

interface AnalogMeterProps {
  title: string;
  symbol: "V" | "A" | "mA" | "μA" | "G";
  min: number;
  max: number;
  leastCount: number;
  unit: string;
  trueValue: number;
  zeroError?: number; // Mechanical zero offset on the scale
  isCenterZero?: boolean;
  majorStep?: number;
  minorStepCount?: number;
  compact?: boolean;
  onZoomChange?: (zoomed: boolean) => void;
}

function AnalogMeter({
  title,
  symbol,
  min = 0,
  max = 3.0,
  leastCount = 0.01,
  unit = "V",
  trueValue = 0,
  zeroError = 0,
  isCenterZero = false,
  majorStep = 0.5,
  minorStepCount = 5,
  compact = false,
  onZoomChange,
}: AnalogMeterProps) {
  // Zoom state for looking closely at the needle and divisions
  const [zoomed, setZoomed] = useState(false);
  const svgUid = useId().replace(/:/g, "");

  // Physical needle reading includes mechanical zero error
  const rawDisplayed = trueValue + zeroError;
  const displayedValue = Math.min(Math.max(rawDisplayed, min), max);

  // Scale geometry: arc spans from -55deg to +55deg (110 degrees total)
  const spanDeg = 110;
  const startAngle = -spanDeg / 2;

  const valueRange = max - min || 1;
  const fraction = (displayedValue - min) / valueRange;
  let needleAngle = startAngle + fraction * spanDeg;
  // Physical mechanical end-stop behavior when polarity is reversed or over-range
  if (rawDisplayed < min - 1e-6) {
    needleAngle = startAngle - 2.5;
  } else if (rawDisplayed > max + 1e-6) {
    needleAngle = startAngle + spanDeg + 2.5;
  }

  const width = compact ? 220 : 300;
  const height = compact ? 150 : 200;
  const cx = width / 2;
  const cy = compact ? 130 : 175;
  const radius = compact ? 95 : 135;
  const mirrorRadius = radius - 14;

  // Generate tick marks (memoized to prevent heavy loop on every frame)
  const ticks = React.useMemo(() => {
    const list: {
      val: number;
      isMajor: boolean;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      labelX: number;
      labelY: number;
      labelText: string;
    }[] = [];

    const totalSteps = Math.round(valueRange / (majorStep / minorStepCount));
    const stepValue = majorStep / minorStepCount;

    for (let i = 0; i <= totalSteps; i++) {
      const val = min + i * stepValue;
      if (val > max + 0.0001) break;

      const tickFraction = (val - min) / valueRange;
      const tickAngle = startAngle + tickFraction * spanDeg;
      const rad = (tickAngle - 90) * (Math.PI / 180);

      const isMajor =
        Math.abs(Math.round(val / majorStep) * majorStep - val) < 1e-6;
      const tickLen = isMajor ? 13 : 7;

      const x1 = cx + (radius - tickLen) * Math.cos(rad);
      const y1 = cy + (radius - tickLen) * Math.sin(rad);
      const x2 = cx + radius * Math.cos(rad);
      const y2 = cy + radius * Math.sin(rad);

      const labelR = radius - tickLen - 14;
      const labelX = cx + labelR * Math.cos(rad);
      const labelY = cy + labelR * Math.sin(rad);

      let labelText = "";
      if (isMajor) {
        if (isCenterZero) {
          labelText = Math.abs(Math.round(val)).toString();
        } else {
          labelText = Number(val.toFixed(2)).toString();
        }
      }

      list.push({
        val,
        isMajor,
        x1,
        y1,
        x2,
        y2,
        labelX,
        labelY,
        labelText,
      });
    }
    return list;
  }, [valueRange, majorStep, minorStepCount, min, max, startAngle, spanDeg, cx, cy, radius, isCenterZero]);

  return (
    <div className="flex flex-col items-center bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 shadow-xl max-w-full">
      {/* Top Header: Title, Emblem, and Magnifier Toggle (NO text values) */}
      <div className="w-full flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold tracking-wide uppercase text-zinc-300">
            {title}
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
            1 div = {leastCount} {unit}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !zoomed;
            setZoomed(next);
            onZoomChange?.(next);
          }}
          className="text-zinc-400 hover:text-white p-1 rounded hover:bg-zinc-800 transition no-comp-drag"
          title={zoomed ? "Reset View" : "Magnify Dial Scale"}
        >
          {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
        </button>
      </div>

      {/* Analog Dial Face (pure physical representation) */}
      <div
        className={`relative bg-zinc-950 border border-zinc-800 rounded-lg p-2 flex flex-col items-center shadow-inner select-none transition-transform duration-200 ${
          zoomed ? "scale-150 z-50 my-8 shadow-[0_0_40px_rgba(0,0,0,0.95)] border-amber-500/60" : "overflow-hidden"
        }`}
      >
        <svg width={width} height={height} className="overflow-visible">
          <defs>
            {/* Mirror strip reflection */}
            <linearGradient id={`mirror-${svgUid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.3" />
              <stop offset="50%" stopColor="#e2e8f0" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#64748b" stopOpacity="0.2" />
            </linearGradient>

            {/* Dial face gradient */}
            <radialGradient id={`dial-${svgUid}`} cx="50%" cy="85%" r="90%">
              <stop offset="0%" stopColor="#27272a" />
              <stop offset="75%" stopColor="#18181b" />
              <stop offset="100%" stopColor="#09090b" />
            </radialGradient>
          </defs>

          {/* Bakelite Bezel Outer Frame */}
          <rect
            x="3"
            y="3"
            width={width - 6}
            height={height - 6}
            rx="8"
            fill={`url(#dial-${svgUid})`}
            stroke="#3f3f46"
            strokeWidth="1.5"
          />

          {/* Parallax Anti-Error Mirror Strip */}
          <path
            d={`M ${cx - mirrorRadius * 0.82} ${cy - mirrorRadius * 0.56} A ${mirrorRadius} ${mirrorRadius} 0 0 1 ${cx + mirrorRadius * 0.82} ${cy - mirrorRadius * 0.56}`}
            fill="none"
            stroke={`url(#mirror-${svgUid})`}
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Scale Outer Arc */}
          <path
            d={`M ${cx - radius * 0.82} ${cy - radius * 0.56} A ${radius} ${radius} 0 0 1 ${cx + radius * 0.82} ${cy - radius * 0.56}`}
            fill="none"
            stroke="#a1a1aa"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Graduations & Division Numbers */}
          {ticks.map((t, idx) => (
            <g key={idx}>
              <line
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.isMajor ? "#f4f4f5" : "#71717a"}
                strokeWidth={t.isMajor ? 1.6 : 0.8}
              />
              {t.labelText && (
                <text
                  x={t.labelX}
                  y={t.labelY}
                  fill="#f4f4f5"
                  fontSize={compact ? "9" : "11"}
                  fontFamily="monospace"
                  fontWeight="600"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {t.labelText}
                </text>
              )}
            </g>
          ))}

          {/* Center Instrument Symbol Stamp (Ⓐ, Ⓥ, or Ⓖ) */}
          <circle cx={cx} cy={cy - 50} r="16" fill="#18181b" stroke="#52525b" strokeWidth="1" />
          <text
            x={cx}
            y={cy - 50}
            fill="#f59e0b"
            fontSize="15"
            fontFamily="monospace"
            fontWeight="bold"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {symbol}
          </text>

          {/* Moving Pointer Needle (Smooth Physical Response) */}
          <g
            style={{
              transform: `rotate(${needleAngle}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              transition: "transform 0.12s ease-out",
            }}
          >
            {/* Needle Shadow */}
            <line
              x1={cx + 1.5}
              y1={cy + 1.5}
              x2={cx + 1.5}
              y2={cy - radius + 5}
              stroke="rgba(0,0,0,0.6)"
              strokeWidth="2"
            />
            {/* Fine Red Needle Body */}
            <line
              x1={cx}
              y1={cy + 12}
              x2={cx}
              y2={cy - radius + 5}
              stroke="#ef4444"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Needle Knife-Edge Tip */}
            <polygon
              points={`${cx - 1.2},${cy - radius + 8} ${cx + 1.2},${cy - radius + 8} ${cx},${cy - radius + 1}`}
              fill="#ef4444"
            />
            {/* Counterweight Tail */}
            <circle cx={cx} cy={cy + 8} r="2.8" fill="#ef4444" />
          </g>

          {/* Center Pivot Hub (Brass Cap) */}
          <circle cx={cx} cy={cy} r="7.5" fill="#18181b" stroke="#71717a" strokeWidth="2" />
          <circle cx={cx} cy={cy} r="4" fill="#f59e0b" />
          <circle cx={cx} cy={cy} r="1.5" fill="#451a03" />

          {/* Zero Adjustment Screw Head at Bottom */}
          <circle cx={cx} cy={cy + 18} r="4" fill="#27272a" stroke="#52525b" strokeWidth="0.8" />
          <line x1={cx - 3} y1={cy + 18} x2={cx + 3} y2={cy + 18} stroke="#71717a" strokeWidth="1" />
        </svg>

        {/* Realistic Binding Posts beneath meter */}
        <div className="w-full flex items-center justify-between px-6 pt-1 text-[10px] font-mono text-zinc-500">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 border border-red-400" />
            <span>(+) Terminal</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span>(-) Terminal</span>
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-900 border border-zinc-600" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default React.memo(AnalogMeter);
