"use client";

import React from "react";
import AnalogMeter from "./AnalogMeter";
import { PenTool } from "lucide-react";

interface MeterBridgeProps {
  knownR: number; // Resistance box R in Right Gap
  unknownX: number; // Unknown resistance in Left Gap
  jockeyPos: number; // current jockey position in cm (0 to 100)
  onJockeyPosChange: (pos: number) => void;
  leftGapLabel?: string;
  rightGapLabel?: string;
  galvanometerZeroError?: number;
}

export default function MeterBridgeInteractive({
  knownR,
  unknownX,
  jockeyPos,
  onJockeyPosChange,
  leftGapLabel = "Gap 1 (Unknown)",
  rightGapLabel = "Gap 2 (Resistance Box)",
  galvanometerZeroError = 0,
}: MeterBridgeProps) {
  // True balance length (cm): X / R = l / (100 - l) => l0 = 100 * X / (X + R)
  const trueBalanceLength = (100 * unknownX) / (unknownX + knownR);

  // Galvanometer deflection:
  // Smooth continuous needle deflection hunting for null point
  // Delta = jockeyPos - trueBalanceLength
  // Sensitivity: ~4.2 divisions per cm of off-balance, saturating at +/-30 divisions
  let deflectionDivisions = 0;
  if (knownR > 0) {
    const delta = jockeyPos - trueBalanceLength;
    const rawDeflection = delta * 4.2;
    deflectionDivisions = Math.max(-30, Math.min(30, rawDeflection));
  }

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onJockeyPosChange(parseFloat(e.target.value));
  };

  const handleScaleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
    onJockeyPosChange(parseFloat(pct.toFixed(1)));
  };

  const nudge = (amount: number) => {
    onJockeyPosChange(Math.max(0, Math.min(100, parseFloat((jockeyPos + amount).toFixed(1)))));
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-xl w-full select-none">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <span className="text-xs font-mono font-bold uppercase tracking-wide text-zinc-200">
          Meter Bridge Apparatus (100.0 cm Wire on Meter Ruler)
        </span>
        <span className="text-[10px] font-mono text-zinc-500">
          Click or drag anywhere along the scale to position the jockey probe
        </span>
      </div>

      {/* Visual Meter Bridge Apparatus */}
      <div className="relative bg-[#1a140f] border-2 border-[#3d2716] rounded-xl p-4 shadow-2xl overflow-x-auto">
        <div className="w-[640px] mx-auto">
          {/* Top Brass Strips & Gaps */}
          <div className="flex items-center justify-between relative h-16 px-6">
            {/* Left L-strip */}
            <div className="w-16 h-8 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 rounded-sm border border-amber-300 shadow flex items-center justify-center">
              <div className="w-3.5 h-3.5 rounded-full bg-amber-800 border border-amber-200" title="Terminal A" />
            </div>

            {/* Left Gap Component */}
            <div className="flex-1 mx-4 flex flex-col items-center justify-center bg-zinc-900/90 border border-amber-500/30 rounded px-3 py-1 shadow">
              <span className="text-[10px] font-mono uppercase text-amber-300 font-bold">
                {leftGapLabel}
              </span>
              <div className="w-24 h-1.5 bg-gradient-to-r from-amber-700 via-amber-400 to-amber-700 rounded-full my-1 border border-amber-500/50" />
            </div>

            {/* Central Brass T-strip with Galvanometer terminal */}
            <div className="w-20 h-10 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 rounded-sm border border-amber-300 shadow flex flex-col items-center justify-center relative">
              <div className="w-3.5 h-3.5 rounded-full bg-amber-800 border border-amber-200 mb-0.5" title="Galvanometer Terminal D" />
              <span className="text-[8px] font-mono font-bold text-amber-950">GALV (D)</span>
            </div>

            {/* Right Gap Component */}
            <div className="flex-1 mx-4 flex flex-col items-center justify-center bg-zinc-900/90 border border-amber-500/30 rounded px-3 py-1 shadow">
              <span className="text-[10px] font-mono uppercase text-amber-300 font-bold">
                {rightGapLabel}
              </span>
              <div className="w-24 h-1.5 bg-gradient-to-r from-zinc-600 via-zinc-400 to-zinc-600 rounded-full my-1" />
            </div>

            {/* Right L-strip */}
            <div className="w-16 h-8 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 rounded-sm border border-amber-300 shadow flex items-center justify-center">
              <div className="w-3.5 h-3.5 rounded-full bg-amber-800 border border-amber-200" title="Terminal B" />
            </div>
          </div>

          {/* Wooden Meter Scale (0 to 100 cm) & Stretched Resistance Wire */}
          <div
            onClick={handleScaleClick}
            className="relative mt-4 bg-[#e8d8b8] text-black rounded px-4 py-3 border border-[#b89f72] shadow-inner cursor-crosshair"
            title="Click or drag on the scale"
          >
            {/* 1-Meter Resistance Wire */}
            <div className="relative h-6 flex items-center">
              <div className="w-full h-1 bg-gradient-to-r from-zinc-600 via-zinc-400 to-zinc-600 rounded-full shadow" />

              {/* Flexible Red Lead from Terminal D to Jockey */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                <path
                  d={`M 320 -18 Q ${(320 + (jockeyPos / 100) * 600) / 2} -4 ${(jockeyPos / 100) * 600} 3`}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1.6"
                  strokeDasharray="3 2"
                  opacity="0.85"
                />
              </svg>

              {/* Brass Pencil Jockey Contact (Directly pressed on wire) */}
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none transition-all duration-75"
                style={{ left: `${jockeyPos}%` }}
              >
                <div className="w-2.5 h-2.5 rounded-full bg-red-600 border border-white/80 shadow-sm" />
                <div className="w-4 h-9 bg-gradient-to-r from-amber-600 via-amber-300 to-amber-700 rounded-t-sm border border-amber-900 shadow-md flex flex-col items-center justify-between py-1">
                  <div className="w-3 h-0.5 bg-amber-950/60" />
                  <div className="w-3 h-0.5 bg-amber-950/60" />
                  <div className="w-3 h-0.5 bg-amber-950/60" />
                  <span className="text-[7px] font-mono font-bold text-amber-950">J</span>
                </div>
                <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[8px] border-t-amber-800" />
                <div className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-ping opacity-75" />
              </div>
            </div>

            {/* Engraved Centimeter Ruler Graduations */}
            <div className="mt-2 flex justify-between border-t border-[#8c734b] pt-1 text-[9px] font-mono font-semibold text-[#4a3b22]">
              {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((cm) => (
                <div key={cm} className="flex flex-col items-center">
                  <div className="w-[1px] h-2 bg-[#8c734b]" />
                  <span>{cm}</span>
                </div>
              ))}
            </div>

            {/* Slider track */}
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={jockeyPos}
              onChange={handleSliderChange}
              className="w-full mt-2 accent-amber-600 cursor-pointer"
            />
          </div>

          {/* Jockey Position Control & Fine-Tune Steppers (Student reads mm scale) */}
          <div className="mt-3 flex items-center justify-between bg-zinc-950/80 p-2.5 rounded-lg border border-zinc-800 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-zinc-400 flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5 text-amber-400" />
                Jockey Position:
              </span>
              <span className="font-mono text-xs text-white font-bold px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700">
                {jockeyPos.toFixed(1)} cm
              </span>
              <span className="text-xs font-mono text-zinc-500">
                (Remaining: {(100 - jockeyPos).toFixed(1)} cm)
              </span>
            </div>

            {/* Nudge Buttons */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-mono text-zinc-500 mr-1">Fine Stepper:</span>
              <button
                type="button"
                onClick={() => nudge(-1.0)}
                className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded font-mono text-xs"
              >
                -1.0
              </button>
              <button
                type="button"
                onClick={() => nudge(-0.1)}
                className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded font-mono text-xs"
              >
                -0.1
              </button>
              <button
                type="button"
                onClick={() => nudge(0.1)}
                className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded font-mono text-xs"
              >
                +0.1
              </button>
              <button
                type="button"
                onClick={() => nudge(1.0)}
                className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded font-mono text-xs"
              >
                +1.0
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Center-Zero Galvanometer Dial (Zero text value) */}
      <div className="mt-4 flex flex-col items-center">
        <AnalogMeter
          title="Moving Coil Galvanometer (30 - 0 - 30)"
          symbol="G"
          min={-30}
          max={30}
          leastCount={1}
          unit="div"
          trueValue={deflectionDivisions}
          zeroError={galvanometerZeroError}
          isCenterZero={true}
          majorStep={10}
          minorStepCount={5}
        />
      </div>
    </div>
  );
}
