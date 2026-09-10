"use client";

import React from "react";

export interface ChemicalTestTubeProps {
  fillPercentage?: number; // 0 to 100
  liquidColor?: string; // hex or rgba
  liquidOpacity?: number; // 0 to 1
  precipitateColor?: string;
  precipitateType?: "curdy" | "gelatinous" | "heavy" | "crystalline" | "flocculent" | "fine" | "dense" | "powder" | "milky";
  hasSilverMirror?: boolean;
  hasBrownRing?: boolean;
  hasEffervescence?: boolean;
  bubbleRate?: number; // 1 to 10
  hasVapor?: boolean;
  isHeating?: boolean;
  hasDrySolid?: boolean;
  drySolidColor?: string;
  litmusPaper?: {
    type: "blue" | "red";
    dipped: boolean;
    resultColor: "blue" | "red";
  };
  tubeLabel?: string;
  isSelected?: boolean;
  isShaking?: boolean;
  hasSeparateLayer?: boolean;
  layerType?: "ester_droplets" | "insoluble_globule" | "azo_dye";
  hasFoulOdor?: boolean;
  onClick?: () => void;
}

export default function ChemicalTestTube({
  fillPercentage = 0,
  liquidColor = "rgba(224, 242, 254, 0.2)",
  liquidOpacity = 0.3,
  precipitateColor,
  precipitateType = "heavy",
  hasSilverMirror = false,
  hasBrownRing = false,
  hasEffervescence = false,
  bubbleRate = 5,
  hasVapor = false,
  isHeating = false,
  hasDrySolid = false,
  drySolidColor = "#ffffff",
  litmusPaper,
  tubeLabel,
  isSelected = false,
  isShaking = false,
  hasSeparateLayer = false,
  layerType,
  hasFoulOdor = false,
  onClick,
}: ChemicalTestTubeProps) {
  // Tube geometry in SVG
  const tubeWidth = 54;
  const tubeHeight = 210;
  const rimHeight = 8;
  const rimWidth = 62;
  const cornerRadius = 24;

  // Liquid height calculations
  // Max liquid height is ~140px inside tube
  const liquidMaxHeight = 145;
  const currentLiquidHeight = (Math.min(fillPercentage, 95) / 100) * liquidMaxHeight;
  const liquidTopY = tubeHeight - currentLiquidHeight - 12;

  // Generate bubble elements
  const bubbles = React.useMemo(() => {
    if (!hasEffervescence || currentLiquidHeight <= 10) return [];
    const count = Math.min(bubbleRate * 3, 20);
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      cx: 14 + (i * 7) % (tubeWidth - 28),
      cy: tubeHeight - 20 - ((i * 19) % (currentLiquidHeight - 15)),
      r: 1.5 + (i % 3) * 0.8,
      delay: (i * 0.15) % 1.2,
      duration: 0.8 + (i % 4) * 0.3,
    }));
  }, [hasEffervescence, currentLiquidHeight, bubbleRate, tubeWidth, tubeHeight]);

  return (
    <div
      onClick={onClick}
      className={`relative inline-flex flex-col items-center select-none cursor-pointer transition-transform ${
        isSelected ? "scale-105" : "hover:scale-[1.02]"
      }`}
      style={isShaking ? { animation: "tubeShake 0.12s ease-in-out infinite" } : undefined}
    >
      <svg
        width={rimWidth + 10}
        height={tubeHeight + 30}
        viewBox={`0 0 ${rimWidth + 10} ${tubeHeight + 30}`}
        className="overflow-visible filter drop-shadow-xl"
      >
        <defs>
          <style>{`
            @keyframes tubeShake {
              0%, 100% { transform: translateX(0) rotate(0deg); }
              25% { transform: translateX(-4px) rotate(-2.5deg); }
              75% { transform: translateX(4px) rotate(2.5deg); }
            }
          `}</style>
          {/* Glass edge gradients */}
          <linearGradient id="glassWallGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
            <stop offset="12%" stopColor="#94a3b8" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.05" />
            <stop offset="88%" stopColor="#94a3b8" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.6" />
          </linearGradient>

          {/* Liquid meniscus top curve gradient */}
          <linearGradient id="meniscusGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
            <stop offset="100%" stopColor={liquidColor} stopOpacity={liquidOpacity * 0.9} />
          </linearGradient>

          {/* Silver mirror metallic reflection */}
          <linearGradient id="silverMirror" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.95" />
            <stop offset="25%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="45%" stopColor="#64748b" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#cbd5e1" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#475569" stopOpacity="0.9" />
          </linearGradient>

          {/* Heat glow */}
          <radialGradient id="heatGlow" cx="50%" cy="90%" r="50%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.6" />
            <stop offset="70%" stopColor="#ef4444" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </radialGradient>

          {/* Tube internal clip path */}
          <clipPath id="tubeInnerClip">
            <path
              d={`
                M 9 12
                L 9 ${tubeHeight - cornerRadius}
                A ${cornerRadius} ${cornerRadius} 0 0 0 ${tubeWidth + 1} ${tubeHeight - cornerRadius}
                L ${tubeWidth + 1} 12
                Z
              `}
            />
          </clipPath>
        </defs>

        {/* Heating burner glow beneath bottom of tube */}
        {isHeating && (
          <ellipse
            cx={(rimWidth + 10) / 2}
            cy={tubeHeight + 5}
            rx={28}
            ry={14}
            fill="url(#heatGlow)"
            className="animate-pulse"
          />
        )}

        {/* Selection Aura */}
        {isSelected && (
          <rect
            x={4}
            y={2}
            width={rimWidth + 2}
            height={tubeHeight + 10}
            rx={14}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2"
            strokeDasharray="4 4"
            className="animate-pulse"
          />
        )}

        {/* Tube Group (centered) */}
        <g transform={`translate(${((rimWidth + 10) - tubeWidth) / 2}, 10)`}>
          {/* Background backdrop shadow */}
          <path
            d={`
              M 2 8
              L 2 ${tubeHeight - cornerRadius}
              A ${cornerRadius} ${cornerRadius} 0 0 0 ${tubeWidth - 2} ${tubeHeight - cornerRadius}
              L ${tubeWidth - 2} 8
              Z
            `}
            fill="#09090b"
            fillOpacity="0.5"
          />

          {/* Inside Liquid Content (Clipped) */}
          <g clipPath="url(#tubeInnerClip)">
            {/* Dry Solid powder / crystals at tube bottom */}
            {hasDrySolid && (
              <g>
                <path
                  d={`
                    M 3 ${tubeHeight - 32}
                    Q ${tubeWidth / 4} ${tubeHeight - 38} ${tubeWidth / 2} ${tubeHeight - 34}
                    Q ${(tubeWidth * 3) / 4} ${tubeHeight - 40} ${tubeWidth - 3} ${tubeHeight - 32}
                    L ${tubeWidth - 3} ${tubeHeight - 12}
                    A ${cornerRadius} ${cornerRadius} 0 0 1 3 ${tubeHeight - 12}
                    Z
                  `}
                  fill={drySolidColor}
                  fillOpacity="0.95"
                />
                {/* Granular speckles */}
                <circle cx={tubeWidth / 2 - 8} cy={tubeHeight - 24} r="1.5" fill="#000" fillOpacity="0.15" />
                <circle cx={tubeWidth / 2 + 6} cy={tubeHeight - 20} r="1.2" fill="#fff" fillOpacity="0.5" />
                <circle cx={tubeWidth / 2 - 2} cy={tubeHeight - 16} r="1.8" fill="#000" fillOpacity="0.1" />
              </g>
            )}

            {/* Liquid Volume Body */}
            {currentLiquidHeight > 0 && (
              <g>
                {/* Main liquid fill */}
                <rect
                  x="0"
                  y={liquidTopY}
                  width={tubeWidth}
                  height={tubeHeight - liquidTopY}
                  fill={liquidColor}
                  fillOpacity={liquidOpacity}
                />

                {/* Curved Meniscus surface line */}
                <ellipse
                  cx={tubeWidth / 2}
                  cy={liquidTopY + 2}
                  rx={tubeWidth / 2 - 2}
                  ry={3.5}
                  fill="url(#meniscusGrad)"
                  stroke={liquidColor}
                  strokeWidth="0.8"
                  strokeOpacity="0.8"
                />

                {/* Separate Layer / Floating Droplets / Insoluble Globules */}
                {hasSeparateLayer && currentLiquidHeight >= 15 && (
                  <g>
                    {layerType === "ester_droplets" && (
                      <g>
                        {/* Floating oily ester globules */}
                        <ellipse cx={tubeWidth / 2 - 10} cy={liquidTopY + 3} rx={7} ry={2.5} fill="#fef08a" fillOpacity="0.85" stroke="#ca8a04" strokeWidth="0.6" />
                        <ellipse cx={tubeWidth / 2 + 8} cy={liquidTopY + 2.5} rx={6} ry={2.2} fill="#fef08a" fillOpacity="0.8" stroke="#ca8a04" strokeWidth="0.6" />
                        <circle cx={tubeWidth / 2 - 12} cy={liquidTopY + 2} r={1.2} fill="#ffffff" fillOpacity="0.9" />
                        <circle cx={tubeWidth / 2 + 6} cy={liquidTopY + 1.8} r={1} fill="#ffffff" fillOpacity="0.9" />
                      </g>
                    )}
                    {layerType === "insoluble_globule" && (
                      <g>
                        {/* Undissolved oily globule resting in liquid */}
                        <ellipse cx={tubeWidth / 2} cy={tubeHeight - 32} rx={12} ry={9} fill="#fef08a" fillOpacity="0.85" stroke="#eab308" strokeWidth="1" />
                        <ellipse cx={tubeWidth / 2 - 3} cy={tubeHeight - 35} rx={4} ry={2.5} fill="#ffffff" fillOpacity="0.8" />
                      </g>
                    )}
                  </g>
                )}

                {/* Brown Ring Test Layer (if formed at junction) */}
                {hasBrownRing && currentLiquidHeight >= 35 && (
                  <g>
                    <rect
                      x="2"
                      y={liquidTopY + currentLiquidHeight * 0.55}
                      width={tubeWidth - 4}
                      height={9}
                      fill="#78350f"
                      fillOpacity="0.95"
                    />
                    <line
                      x1="2"
                      y1={liquidTopY + currentLiquidHeight * 0.55 + 4.5}
                      x2={tubeWidth - 2}
                      y2={liquidTopY + currentLiquidHeight * 0.55 + 4.5}
                      stroke="#451a03"
                      strokeWidth="2.5"
                    />
                  </g>
                )}

                {/* Precipitate at bottom */}
                {precipitateColor && (
                  <g>
                    {precipitateType === "curdy" && (
                      <path
                        d={`
                          M 4 ${tubeHeight - 34}
                          C 12 ${tubeHeight - 40}, 16 ${tubeHeight - 28}, 24 ${tubeHeight - 36}
                          C 32 ${tubeHeight - 42}, 40 ${tubeHeight - 28}, ${tubeWidth - 4} ${tubeHeight - 34}
                          L ${tubeWidth - 4} ${tubeHeight - 12}
                          A ${cornerRadius} ${cornerRadius} 0 0 1 4 ${tubeHeight - 12}
                          Z
                        `}
                        fill={precipitateColor}
                        fillOpacity="0.95"
                      />
                    )}

                    {precipitateType === "gelatinous" && (
                      <path
                        d={`
                          M 4 ${tubeHeight - 42}
                          Q ${tubeWidth / 3} ${tubeHeight - 50} ${tubeWidth / 2} ${tubeHeight - 44}
                          Q ${(tubeWidth * 2) / 3} ${tubeHeight - 40} ${tubeWidth - 4} ${tubeHeight - 46}
                          L ${tubeWidth - 4} ${tubeHeight - 12}
                          A ${cornerRadius} ${cornerRadius} 0 0 1 4 ${tubeHeight - 12}
                          Z
                        `}
                        fill={precipitateColor}
                        fillOpacity="0.65"
                      />
                    )}

                    {(precipitateType === "heavy" || precipitateType === "dense" || precipitateType === "fine") && (
                      <path
                        d={`
                          M 4 ${tubeHeight - 28}
                          L ${tubeWidth - 4} ${tubeHeight - 28}
                          L ${tubeWidth - 4} ${tubeHeight - 12}
                          A ${cornerRadius} ${cornerRadius} 0 0 1 4 ${tubeHeight - 12}
                          Z
                        `}
                        fill={precipitateColor}
                        fillOpacity="0.95"
                      />
                    )}

                    {precipitateType === "crystalline" && (
                      <g>
                        <path
                          d={`
                            M 4 ${tubeHeight - 30}
                            L 14 ${tubeHeight - 36} L 22 ${tubeHeight - 31}
                            L 32 ${tubeHeight - 37} L 42 ${tubeHeight - 32}
                            L ${tubeWidth - 4} ${tubeHeight - 35}
                            L ${tubeWidth - 4} ${tubeHeight - 12}
                            A ${cornerRadius} ${cornerRadius} 0 0 1 4 ${tubeHeight - 12}
                            Z
                          `}
                          fill={precipitateColor}
                          fillOpacity="0.95"
                        />
                        {/* Shimmer flecks for golden rain / spangles / crystals */}
                        <polygon points="12,185 14,182 16,185 14,188" fill="#fef08a" fillOpacity="0.9">
                          <animate attributeName="opacity" values="0.4;1;0.4" dur="0.8s" repeatCount="indefinite" />
                        </polygon>
                        <polygon points="28,188 30,185 32,188 30,191" fill="#fef08a" fillOpacity="0.95">
                          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="1s" repeatCount="indefinite" />
                        </polygon>
                        <polygon points="38,183 40,180 42,183 40,186" fill="#fef08a" fillOpacity="0.9">
                          <animate attributeName="opacity" values="0.3;1;0.3" dur="0.9s" repeatCount="indefinite" />
                        </polygon>
                        <circle cx="20" cy="180" r="1.2" fill="#ffffff" fillOpacity="0.9">
                          <animate attributeName="opacity" values="0.2;1;0.2" dur="0.6s" repeatCount="indefinite" />
                        </circle>
                        <circle cx="34" cy="178" r="1.2" fill="#ffffff" fillOpacity="0.9">
                          <animate attributeName="opacity" values="1;0.2;1" dur="0.7s" repeatCount="indefinite" />
                        </circle>
                      </g>
                    )}
                  </g>
                )}

                {/* Animated Effervescence Bubbles */}
                {hasEffervescence && (
                  <g>
                    {bubbles.map((b) => (
                      <circle
                        key={b.id}
                        cx={b.cx}
                        cy={b.cy}
                        r={b.r}
                        fill="#ffffff"
                        fillOpacity="0.75"
                        stroke="rgba(255,255,255,0.9)"
                        strokeWidth="0.5"
                      >
                        <animate
                          attributeName="cy"
                          values={`${b.cy};${liquidTopY + 2}`}
                          dur={`${b.duration}s`}
                          begin={`${b.delay}s`}
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          values="0.8;1;0"
                          dur={`${b.duration}s`}
                          begin={`${b.delay}s`}
                          repeatCount="indefinite"
                        />
                      </circle>
                    ))}
                  </g>
                )}

                {/* Dipped Litmus Paper Strip */}
                {litmusPaper && (
                  <g transform={`translate(${tubeWidth / 2 - 4}, ${liquidTopY - 25})`}>
                    {/* Upper dry portion of paper */}
                    <rect
                      x="0"
                      y="0"
                      width="8"
                      height="25"
                      fill={litmusPaper.type === "blue" ? "#3b82f6" : "#ef4444"}
                      stroke="#1e293b"
                      strokeWidth="0.5"
                    />
                    {/* Lower submerged portion of paper */}
                    <rect
                      x="0"
                      y="25"
                      width="8"
                      height="30"
                      fill={litmusPaper.resultColor === "red" ? "#dc2626" : "#2563eb"}
                      stroke="#1e293b"
                      strokeWidth="0.5"
                    />
                  </g>
                )}
              </g>
            )}

            {/* Silver Mirror Coat (Tollens' reaction deposit along inside glass) */}
            {hasSilverMirror && (
              <g>
                {/* Left wall silver deposit */}
                <path
                  d={`
                    M 2 45
                    L 14 45
                    L 14 ${tubeHeight - cornerRadius}
                    A ${cornerRadius} ${cornerRadius} 0 0 1 ${tubeWidth - 2} ${tubeHeight - 8}
                    L ${tubeWidth - 2} ${tubeHeight - cornerRadius}
                    A ${cornerRadius} ${cornerRadius} 0 0 1 2 ${tubeHeight - cornerRadius}
                    Z
                  `}
                  fill="url(#silverMirror)"
                />
                {/* Right wall silver deposit */}
                <path
                  d={`
                    M ${tubeWidth - 14} 45
                    L ${tubeWidth - 2} 45
                    L ${tubeWidth - 2} ${tubeHeight - cornerRadius}
                    L ${tubeWidth - 14} ${tubeHeight - cornerRadius}
                    Z
                  `}
                  fill="url(#silverMirror)"
                />
                {/* Mirror high-shine streaks */}
                <line x1="6" y1="55" x2="6" y2={tubeHeight - 35} stroke="#ffffff" strokeWidth="2.5" strokeOpacity="0.9" />
                <line x1="10" y1="65" x2="10" y2={tubeHeight - 45} stroke="#cbd5e1" strokeWidth="1" strokeOpacity="0.7" />
              </g>
            )}

            {/* Condensation droplets on upper tube neck (when heating) */}
            {isHeating && (
              <g fill="#ffffff" fillOpacity="0.5">
                <circle cx="8" cy="35" r="1.5" />
                <circle cx="12" cy="45" r="1.2" />
                <circle cx="7" cy="55" r="2" />
                <circle cx={tubeWidth - 8} cy="40" r="1.8" />
                <circle cx={tubeWidth - 12} cy="52" r="1.3" />
                <circle cx={tubeWidth - 7} cy="62" r="1.6" />
              </g>
            )}
          </g>

          {/* Test Tube Glass Outer Shell */}
          <path
            d={`
              M 1 8
              L 1 ${tubeHeight - cornerRadius}
              A ${cornerRadius} ${cornerRadius} 0 0 0 ${tubeWidth - 1} ${tubeHeight - cornerRadius}
              L ${tubeWidth - 1} 8
            `}
            fill="url(#glassWallGrad)"
            stroke="#94a3b8"
            strokeWidth="1.4"
            strokeOpacity="0.7"
          />

          {/* Tube Rim at Top */}
          <ellipse
            cx={tubeWidth / 2}
            cy="8"
            rx={(tubeWidth - 2) / 2}
            ry="4.5"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="1.8"
            strokeOpacity="0.8"
          />
          <path
            d={`
              M -3 8
              Q ${tubeWidth / 2} 12 ${tubeWidth + 3} 8
              Q ${tubeWidth / 2} 4 -3 8
            `}
            fill="#e2e8f0"
            fillOpacity="0.4"
            stroke="#94a3b8"
            strokeWidth="1"
          />

          {/* Left Vertical Specular Highlight */}
          <line
            x1="5"
            y1="16"
            x2="5"
            y2={tubeHeight - 25}
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeOpacity="0.45"
            strokeLinecap="round"
          />

          {/* Faint Rising Vapor Wisps (e.g. vinegar smell from acetate) */}
          {hasVapor && (
            <g transform={`translate(${tubeWidth / 2}, 0)`}>
              <path
                d="M -5,4 Q -12,-12 -4,-24 Q 4,-36 0,-48"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <animate attributeName="opacity" values="0.1;0.65;0" dur="1.8s" repeatCount="indefinite" />
                <animate attributeName="transform" values="translate(0, 0); translate(-2, -8)" dur="1.8s" repeatCount="indefinite" />
              </path>
              <path
                d="M 4,4 Q 10,-10 2,-22 Q -6,-34 -2,-45"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="1.4"
                strokeLinecap="round"
              >
                <animate attributeName="opacity" values="0.2;0.7;0" dur="2.2s" begin="0.4s" repeatCount="indefinite" />
                <animate attributeName="transform" values="translate(0, 0); translate(2, -8)" dur="2.2s" begin="0.4s" repeatCount="indefinite" />
              </path>
            </g>
          )}

          {/* Foul Isocyanide Odor Wisps & Stench Cue */}
          {hasFoulOdor && (
            <g transform={`translate(${tubeWidth / 2}, 0)`}>
              <path
                d="M -6,2 Q -15,-12 -5,-26 Q 5,-40 -2,-52"
                fill="none"
                stroke="#84cc16"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray="4 3"
              >
                <animate attributeName="opacity" values="0.2;0.9;0" dur="1.5s" repeatCount="indefinite" />
                <animate attributeName="transform" values="translate(0, 0); translate(-3, -10)" dur="1.5s" repeatCount="indefinite" />
              </path>
              <path
                d="M 6,2 Q 14,-10 3,-24 Q -7,-38 -1,-50"
                fill="none"
                stroke="#a855f7"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="3 3"
              >
                <animate attributeName="opacity" values="0.3;1;0" dur="1.8s" begin="0.3s" repeatCount="indefinite" />
                <animate attributeName="transform" values="translate(0, 0); translate(3, -10)" dur="1.8s" begin="0.3s" repeatCount="indefinite" />
              </path>
              <text x="-6" y="-38" fontSize="12" fill="#facc15">⚠️</text>
            </g>
          )}
        </g>
      </svg>

      {/* Tube Label */}
      {tubeLabel && (
        <div className="mt-1 text-center">
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded ${
              isSelected
                ? "bg-amber-500 text-black font-bold shadow-sm"
                : "bg-zinc-800 text-zinc-300 border border-zinc-700"
            }`}
          >
            {tubeLabel}
          </span>
        </div>
      )}
    </div>
  );
}
