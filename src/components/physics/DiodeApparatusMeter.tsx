"use client";

import React, { useId, useMemo } from "react";

export interface DualScaleSpec {
  symbol: "mA" | "V";
  majorSegments: number;
  minorPerMajor: number;
  outerLabels: string[];
  innerLabels: string[];
  innerMajorSegments?: number;
  innerMinorPerMajor?: number;
}

export const METER_SCALE_CONFIG: Record<"ammeter" | "voltmeter", DualScaleSpec> = {
  ammeter: {
    symbol: "mA",
    majorSegments: 5,
    minorPerMajor: 10, // 50 minor divisions -> 0.2 mA/div on 10 mA, 0.02 mA/div on 1 mA
    outerLabels: ["0", "2", "4", "6", "8", "10"],
    innerLabels: ["0", ".2", ".4", ".6", ".8", "1"],
  },
  voltmeter: {
    symbol: "V",
    majorSegments: 4,
    minorPerMajor: 10, // 40 minor divisions on outer 2 V scale -> 0.05 V/div
    outerLabels: ["0", ".5", "1", "1.5", "2"],
    innerMajorSegments: 6,
    innerMinorPerMajor: 5, // 30 minor divisions on inner 30 V scale -> 1 V/div
    innerLabels: ["0", "5", "10", "15", "20", "25", "30"],
  },
};

interface DiodeApparatusMeterProps {
  kind: "ammeter" | "voltmeter";
  measuredSI: number; // Amps or Volts (signed)
  fullScaleSI: number; // 0.010 / 0.001 for ammeter; 2.0 / 30.0 for voltmeter
  selectedRangeLabel: string; // e.g. "10 mA", "1 mA", "2 V", "30 V"
  zeroErrorFraction?: number; // Mechanical zero offset as fraction of full-scale arc (e.g. +/- 0.01)
  diameter?: number; // Rendered SVG square size when not responsive
  responsive?: boolean;
  onClick?: () => void;
  isSelected?: boolean;
  enlarged?: boolean;
}

export default function DiodeApparatusMeter({
  kind,
  measuredSI,
  fullScaleSI,
  selectedRangeLabel,
  zeroErrorFraction = 0,
  diameter = 210,
  responsive = false,
  onClick,
  isSelected = false,
  enlarged = false,
}: DiodeApparatusMeterProps) {
  const uid = useId().replace(/:/g, "");
  const spec = METER_SCALE_CONFIG[kind];

  // Raw deflection fraction relative to active full scale + consistent mechanical zero offset
  const rawFraction = (measuredSI / (fullScaleSI || 1)) + zeroErrorFraction;
  const clampedFraction = Math.min(Math.max(rawFraction, 0), 1);

  // Arc geometry matching classic round Bakelite MO-65 upper window meter (-48 deg to +48 deg)
  const spanDeg = 96;
  const startAngle = -spanDeg / 2;
  let needleAngle = startAngle + clampedFraction * spanDeg;

  // Mechanical stop pins when negative/reversed or over-range
  if (rawFraction < -0.002) {
    needleAngle = startAngle - 3.0;
  } else if (rawFraction > 1.002) {
    needleAngle = startAngle + spanDeg + 3.0;
  }

  // Normalized 220x220 viewBox coordinate space so panel and enlarged views share identical tick geometry
  const hasSplitInnerScale = Boolean(spec.innerMajorSegments && spec.innerMinorPerMajor);
  const vb = 220;
  const cx = 110;
  const cy = 122;
  const outerBezelR = 104;
  const faceR = 90;
  const scaleR = hasSplitInnerScale ? 73 : 76;
  const mirrorR = hasSplitInnerScale ? 51 : 61;

  const { ticks, innerTicks } = useMemo(() => {
    const outerTotal = spec.majorSegments * spec.minorPerMajor;
    const outerArr: {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      isMajor: boolean;
      isHalf: boolean;
      outerLabel?: string;
      innerLabel?: string;
      ox: number;
      oy: number;
      ix: number;
      iy: number;
    }[] = [];

    for (let i = 0; i <= outerTotal; i++) {
      const f = i / outerTotal;
      const deg = startAngle + f * spanDeg;
      const rad = ((deg - 90) * Math.PI) / 180;
      const isMajor = i % spec.minorPerMajor === 0;
      const isHalf = !isMajor && i % (spec.minorPerMajor / 2) === 0;
      const len = hasSplitInnerScale
        ? isMajor
          ? 7.5
          : isHalf
          ? 5.5
          : 3.5
        : isMajor
        ? 10
        : isHalf
        ? 7
        : 4.5;

      const x1 = hasSplitInnerScale ? cx + scaleR * Math.cos(rad) : cx + (scaleR - len) * Math.cos(rad);
      const y1 = hasSplitInnerScale ? cy + scaleR * Math.sin(rad) : cy + (scaleR - len) * Math.sin(rad);
      const x2 = hasSplitInnerScale ? cx + (scaleR + len) * Math.cos(rad) : cx + scaleR * Math.cos(rad);
      const y2 = hasSplitInnerScale ? cy + (scaleR + len) * Math.sin(rad) : cy + scaleR * Math.sin(rad);

      const outerIdx = isMajor ? i / spec.minorPerMajor : -1;
      const outerLabel = outerIdx >= 0 ? spec.outerLabels[outerIdx] : undefined;
      const innerLabel = !hasSplitInnerScale && outerIdx >= 0 ? spec.innerLabels[outerIdx] : undefined;

      const ox = cx + (scaleR + (hasSplitInnerScale ? 13 : 8.5)) * Math.cos(rad);
      const oy = cy + (scaleR + (hasSplitInnerScale ? 13 : 8.5)) * Math.sin(rad);
      const ix = cx + (scaleR - 18) * Math.cos(rad);
      const iy = cy + (scaleR - 18) * Math.sin(rad);

      outerArr.push({
        x1,
        y1,
        x2,
        y2,
        isMajor,
        isHalf,
        outerLabel,
        innerLabel,
        ox,
        oy,
        ix,
        iy,
      });
    }

    const innerArr: {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      isMajor: boolean;
      innerLabel?: string;
      ix: number;
      iy: number;
    }[] = [];

    if (hasSplitInnerScale && spec.innerMajorSegments && spec.innerMinorPerMajor) {
      const innerTotal = spec.innerMajorSegments * spec.innerMinorPerMajor;
      for (let i = 0; i <= innerTotal; i++) {
        const f = i / innerTotal;
        const deg = startAngle + f * spanDeg;
        const rad = ((deg - 90) * Math.PI) / 180;
        const isMajor = i % spec.innerMinorPerMajor === 0;
        const len = isMajor ? 7.5 : 4;

        const x1 = cx + (scaleR - len) * Math.cos(rad);
        const y1 = cy + (scaleR - len) * Math.sin(rad);
        const x2 = cx + scaleR * Math.cos(rad);
        const y2 = cy + scaleR * Math.sin(rad);

        const innerIdx = isMajor ? i / spec.innerMinorPerMajor : -1;
        const innerLabel = innerIdx >= 0 ? spec.innerLabels[innerIdx] : undefined;

        const ix = cx + (scaleR - 14.5) * Math.cos(rad);
        const iy = cy + (scaleR - 14.5) * Math.sin(rad);

        innerArr.push({
          x1,
          y1,
          x2,
          y2,
          isMajor,
          innerLabel,
          ix,
          iy,
        });
      }
    }

    return { ticks: outerArr, innerTicks: innerArr };
  }, [spec, startAngle, spanDeg, hasSplitInnerScale, scaleR]);

  // Precompute semi-circular upper window clip path and lower black housing shroud path
  const shroudTopY = cy - 6;

  return (
    <div
      onClick={onClick}
      className={`relative select-none flex flex-col items-center ${
        responsive ? "w-full" : ""
      } ${onClick ? "cursor-pointer group" : ""}`}
      title={onClick ? `Click to inspect enlarged ${spec.symbol} meter dial` : undefined}
    >
      <svg
        width={responsive ? undefined : diameter}
        height={responsive ? undefined : diameter}
        viewBox={`0 0 ${vb} ${vb}`}
        className={`overflow-visible transition-transform duration-150 ${
          responsive ? "w-full h-auto block" : ""
        } ${onClick ? "group-hover:scale-[1.02]" : ""}`}
      >
        <defs>
          <radialGradient id={`bezel-${uid}`} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#32343a" />
            <stop offset="60%" stopColor="#16171a" />
            <stop offset="100%" stopColor="#09090b" />
          </radialGradient>

          <linearGradient id={`cream-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#e2e5ea" />
          </linearGradient>

          <linearGradient id={`mirror-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.45" />
          </linearGradient>

          <clipPath id={`dial-clip-${uid}`}>
            <circle cx={cx} cy={cy - 12} r={faceR} />
          </clipPath>
        </defs>

        {/* Subtle circular drop shadow */}
        <circle cx={cx + 2} cy={cy - 10} r={outerBezelR} fill="rgba(0,0,0,0.38)" />

        {/* Square/round Bakelite mounting flange ears with 4 corner screws matching photo */}
        {[
          { x: cx - 76, y: cy - 12 - 76 },
          { x: cx + 76, y: cy - 12 - 76 },
          { x: cx - 76, y: cy - 12 + 76 },
          { x: cx + 76, y: cy - 12 + 76 },
        ].map((sc, i) => (
          <g key={i}>
            <circle cx={sc.x} cy={sc.y} r="9" fill="#18191d" stroke="#09090b" strokeWidth="1.2" />
            <circle cx={sc.x} cy={sc.y} r="4.2" fill="#9ca3af" stroke="#374151" strokeWidth="0.8" />
            <line
              x1={sc.x - 2.6}
              y1={sc.y - 1.5}
              x2={sc.x + 2.6}
              y2={sc.y + 1.5}
              stroke="#1f2937"
              strokeWidth="1"
            />
          </g>
        ))}

        {/* Main Black Circular Housing */}
        <circle
          cx={cx}
          cy={cy - 12}
          r={outerBezelR - 2}
          fill={`url(#bezel-${uid})`}
          stroke={isSelected ? "#f59e0b" : "#27272a"}
          strokeWidth={isSelected ? 2.5 : 2}
        />

        {/* Inner Bezel Rim */}
        <circle
          cx={cx}
          cy={cy - 12}
          r={faceR + 3}
          fill="#09090b"
          stroke="#3f3f46"
          strokeWidth="1.2"
        />

        {/* Off-white/Cream Meter Face + Black Lower Cover inside Clip */}
        <g clipPath={`url(#dial-clip-${uid})`}>
          <rect
            x={cx - faceR}
            y={cy - 12 - faceR}
            width={faceR * 2}
            height={faceR * 2}
            fill={`url(#cream-${uid})`}
          />

          {/* Anti-parallax curved mirror arc */}
          <path
            d={`M ${cx - mirrorR * Math.sin((spanDeg * Math.PI) / 360)} ${
              cy - mirrorR * Math.cos((spanDeg * Math.PI) / 360)
            } A ${mirrorR} ${mirrorR} 0 0 1 ${
              cx + mirrorR * Math.sin((spanDeg * Math.PI) / 360)
            } ${cy - mirrorR * Math.cos((spanDeg * Math.PI) / 360)}`}
            fill="none"
            stroke={`url(#mirror-${uid})`}
            strokeWidth="5.5"
            strokeLinecap="round"
          />

          {/* Main printed scale arc */}
          <path
            d={`M ${cx - scaleR * Math.sin((spanDeg * Math.PI) / 360)} ${
              cy - scaleR * Math.cos((spanDeg * Math.PI) / 360)
            } A ${scaleR} ${scaleR} 0 0 1 ${
              cx + scaleR * Math.sin((spanDeg * Math.PI) / 360)
            } ${cy - scaleR * Math.cos((spanDeg * Math.PI) / 360)}`}
            fill="none"
            stroke="#111827"
            strokeWidth="1.3"
          />

          {/* Fine Dual-Scale Graduations & Engraved Numbers */}
          {ticks.map((t, idx) => (
            <g key={`o-${idx}`}>
              <line
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke="#111827"
                strokeWidth={t.isMajor ? 1.5 : t.isHalf ? 1.1 : 0.65}
              />
              {t.outerLabel && (
                <text
                  x={t.ox}
                  y={t.oy}
                  fill="#111827"
                  fontSize={hasSplitInnerScale ? "8" : "8.5"}
                  fontFamily="sans-serif"
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {t.outerLabel}
                </text>
              )}
              {t.innerLabel && (
                <text
                  x={t.ix}
                  y={t.iy}
                  fill="#374151"
                  fontSize="7"
                  fontFamily="sans-serif"
                  fontWeight="600"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {t.innerLabel}
                </text>
              )}
            </g>
          ))}
          {innerTicks.map((t, idx) => (
            <g key={`i-${idx}`}>
              <line
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke="#374151"
                strokeWidth={t.isMajor ? 1.35 : 0.65}
              />
              {t.innerLabel && (
                <text
                  x={t.ix}
                  y={t.iy}
                  fill="#374151"
                  fontSize="6.8"
                  fontFamily="sans-serif"
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {t.innerLabel}
                </text>
              )}
            </g>
          ))}

          {/* Printed Center Meter Unit Stamp (mA or V) */}
          <text
            x={cx}
            y={cy - 26}
            fill="#111827"
            fontSize="16"
            fontFamily="sans-serif"
            fontWeight="700"
            textAnchor="middle"
          >
            {spec.symbol}
          </text>

          {/* Printed Accuracy Class Mark below unit (subtle hardware detail) */}
          <text
            x={cx - 46}
            y={cy - 13}
            fill="#4b5563"
            fontSize="5"
            fontFamily="sans-serif"
            textAnchor="middle"
          >
            CLASS 1.5
          </text>

          {/* Moving Pointer Needle */}
          <g
            style={{
              transform: `rotate(${needleAngle}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              transition: "transform 130ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <line
              x1={cx + 1.2}
              y1={cy + 2}
              x2={cx + 1.2}
              y2={cy - scaleR + 1}
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="1.8"
            />
            <line
              x1={cx}
              y1={cy}
              x2={cx}
              y2={cy - scaleR + 1}
              stroke="#111827"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <polygon
              points={`${cx - 1.5},${cy - scaleR + 7} ${cx + 1.5},${cy - scaleR + 7} ${cx},${cy - scaleR}`}
              fill="#dc2626"
            />
          </g>

          {/* Lower Black Bakelite Shroud Covering Pivot Mechanism (Matches Photo) */}
          <rect
            x={cx - faceR - 4}
            y={shroudTopY}
            width={faceR * 2 + 8}
            height={faceR + 20}
            fill="#0d0e11"
            stroke="#27272a"
            strokeWidth="1"
          />

          {/* Center Brass/Black Zero-Adjust Screw Head on Lower Shroud */}
          <circle
            cx={cx}
            cy={shroudTopY + 26}
            r="6.5"
            fill="#1f2024"
            stroke="#3f3f46"
            strokeWidth="1"
          />
          <line
            x1={cx - 4}
            y1={shroudTopY + 26}
            x2={cx + 4}
            y2={shroudTopY + 26}
            stroke="#71717a"
            strokeWidth="1.2"
          />
        </g>

        {/* Glass reflection highlight sheen */}
        <path
          d={`M ${cx - 64} ${cy - 76} A 78 78 0 0 1 ${cx + 58} ${cy - 78}`}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>

      {enlarged && (
        <div className="mt-2 px-3 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] font-mono text-zinc-200 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          <span>Active Selector Range:</span>
          <span className="font-bold text-amber-300">{selectedRangeLabel}</span>
          <span className="text-zinc-500">•</span>
          <span className="text-zinc-400">
            {kind === "ammeter"
              ? selectedRangeLabel === "1 mA"
                ? "0.02 mA / div"
                : "0.2 mA / div"
              : selectedRangeLabel === "2 V"
              ? "0.05 V / div"
              : "1 V / div"}
          </span>
        </div>
      )}
    </div>
  );
}
