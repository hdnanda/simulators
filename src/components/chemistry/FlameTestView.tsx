"use client";

import React, { useState } from "react";
import { Flame, Sparkles, Eye, RotateCcw } from "lucide-react";
import { SaltDefinition } from "./chemistryData";

interface FlameTestViewProps {
  salt: SaltDefinition;
  onClose?: () => void;
}

export default function FlameTestView({ salt, onClose }: FlameTestViewProps) {
  const [wireState, setWireState] = useState<"clean" | "coated" | "in_flame">("clean");
  const [useCobaltGlass, setUseCobaltGlass] = useState(false);
  const [airHoleOpen, setAirHoleOpen] = useState(true); // true = non-luminous blue flame

  const handleCleanLoop = () => {
    setWireState("clean");
  };

  const handleDipInSalt = () => {
    setWireState("coated");
  };

  const handleHoldInFlame = () => {
    setWireState("in_flame");
  };

  // Determine active flame visual color
  const isFlaring = wireState === "in_flame";
  const flameDirectColor = salt.flameTest.hasFlameTest ? salt.flameTest.colorDirect : "#3b82f6";
  const flameCobaltColor = salt.flameTest.colorCobalt !== "transparent" ? salt.flameTest.colorCobalt : "#1e1b4b";

  // Base flame color when wire not in flame
  const normalFlameColor = airHoleOpen ? "#38bdf8" : "#f59e0b";

  const activeColor = isFlaring
    ? useCobaltGlass
      ? flameCobaltColor
      : flameDirectColor
    : normalFlameColor;

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 shadow-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-mono font-bold text-zinc-100 uppercase tracking-wide">
              Flame Test Apparatus (Nichrome Wire Loop)
            </h3>
            <p className="text-[10px] font-mono text-zinc-400">
              Manual preliminary test for characteristic metal flame coloration
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-mono px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg border border-zinc-700"
          >
            Done
          </button>
        )}
      </div>

      {/* Main Visual Arena: Bunsen Burner & Loop */}
      <div className="relative w-full h-80 bg-zinc-950 rounded-xl border border-zinc-800/80 overflow-hidden flex items-center justify-center">
        {/* Cobalt Blue Glass Overlay Filter (if active) */}
        {useCobaltGlass && (
          <div className="absolute inset-0 bg-blue-950/70 backdrop-blur-[0.5px] border-4 border-indigo-900/60 z-20 pointer-events-none flex flex-col justify-between p-3">
            <div className="text-[10px] font-mono uppercase font-bold text-cyan-300 bg-indigo-950/90 border border-cyan-500/40 px-2 py-1 rounded w-fit">
              Viewing Through Cobalt Blue Glass Filter
            </div>
            <div className="text-[9px] font-mono text-indigo-300/80 text-right">
              Filters sodium golden-yellow emission lines
            </div>
          </div>
        )}

        <svg width="360" height="300" viewBox="0 0 360 300" className="overflow-visible select-none">
          <defs>
            {/* Dynamic flame gradient */}
            <radialGradient id="flameOuterGrad" cx="50%" cy="80%" r="60%">
              <stop offset="0%" stopColor={activeColor} stopOpacity="0.9" />
              <stop offset="50%" stopColor={activeColor} stopOpacity="0.55" />
              <stop offset="100%" stopColor={activeColor} stopOpacity="0" />
            </radialGradient>

            <linearGradient id="flameInnerGrad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.9" />
              <stop offset="70%" stopColor={isFlaring ? activeColor : "#60a5fa"} stopOpacity="0.8" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.7" />
            </linearGradient>

            <linearGradient id="metalBarrel" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="40%" stopColor="#94a3b8" />
              <stop offset="70%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>

            <linearGradient id="castIronBase" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="50%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>

          {/* ── Bunsen Burner Apparatus ───────────────────────────────── */}
          <g transform="translate(140, 150)">
            {/* Cast Iron Heavy Base */}
            <polygon points="-50,120 50,120 38,105 -38,105" fill="url(#castIronBase)" stroke="#09090b" strokeWidth="1.5" />
            <rect x="-42" y="120" width="84" height="12" rx="3" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />

            {/* Gas Inlet Tubing */}
            <path d="M 28,110 Q 75,115 110,135" fill="none" stroke="#dc2626" strokeWidth="7" strokeLinecap="round" />

            {/* Brass Collar & Air Hole */}
            <rect x="-10" y="80" width="20" height="25" fill="#d97706" stroke="#b45309" strokeWidth="1" rx="1" />
            <circle
              cx="0"
              cy="92"
              r="4.5"
              fill={airHoleOpen ? "#09090b" : "#b45309"}
              stroke="#78350f"
              strokeWidth="1"
            />

            {/* Metal Barrel Column */}
            <rect x="-8" y="10" width="16" height="72" fill="url(#metalBarrel)" stroke="#334155" strokeWidth="1" />

            {/* ── Bunsen Flame SVG Shapes ──────────────────────────────── */}
            <g transform="translate(0, 10)">
              {/* Outer Luminous / Characteristic Flame Flare */}
              <path
                d={
                  isFlaring
                    ? "M -22,0 C -35,-45 -18,-95 0,-130 C 18,-95 35,-45 22,0 Z"
                    : airHoleOpen
                    ? "M -14,0 C -18,-35 -10,-65 0,-85 C 10,-65 18,-35 14,0 Z"
                    : "M -18,0 C -25,-40 -12,-80 0,-110 C 12,-80 25,-40 18,0 Z"
                }
                fill="url(#flameOuterGrad)"
                className={isFlaring ? "animate-pulse" : ""}
              />

              {/* Inner Hot Cone */}
              <path
                d="M -7,0 C -10,-20 -5,-35 0,-50 C 5,-35 10,-20 7,0 Z"
                fill="url(#flameInnerGrad)"
                opacity="0.85"
              />

              {/* Flame tip flicker animation */}
              {isFlaring && (
                <g fill={activeColor} opacity="0.8">
                  <circle cx="-3" cy="-105" r="2.5">
                    <animate attributeName="cy" values="-105;-125;-105" dur="0.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.8;0;0.8" dur="0.4s" repeatCount="indefinite" />
                  </circle>
                  <circle cx="4" cy="-95" r="2">
                    <animate attributeName="cy" values="-95;-115;-95" dur="0.3s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.7;0;0.7" dur="0.3s" repeatCount="indefinite" />
                  </circle>
                </g>
              )}
            </g>
          </g>

          {/* ── Nichrome Wire Loop Assembly ───────────────────────────── */}
          <g
            transform={
              wireState === "in_flame"
                ? "translate(140, 105)" // loop positioned directly in hottest zone of flame
                : wireState === "coated"
                ? "translate(70, 180)" // loop held aside coated with sample
                : "translate(40, 210)" // loop resting clean
            }
            className="transition-transform duration-500 ease-out"
          >
            {/* Glass Handle */}
            <rect x="-140" y="-4" width="95" height="8" rx="3" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" fillOpacity="0.75" />
            <line x1="-135" y1="-1" x2="-50" y2="-1" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.8" />

            {/* Nichrome Wire Stem */}
            <line x1="-45" y1="0" x2="-8" y2="0" stroke="#e2e8f0" strokeWidth="1.6" />

            {/* Loop Tip */}
            <circle
              cx="0"
              cy="0"
              r="7"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="2"
            />

            {/* Sample coating bead inside loop */}
            {wireState === "coated" && (
              <circle
                cx="0"
                cy="0"
                r="5.5"
                fill={salt.appearance.color}
                fillOpacity="0.95"
                stroke="#d97706"
                strokeWidth="0.5"
              />
            )}

            {/* Glowing bead when in flame */}
            {wireState === "in_flame" && (
              <circle
                cx="0"
                cy="0"
                r="5.5"
                fill="#ea580c"
                fillOpacity="0.9"
                className="animate-pulse"
              />
            )}
          </g>
        </svg>
      </div>

      {/* Controls & Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Step-by-Step Tool Interactions */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 space-y-2">
          <div className="text-[11px] font-mono text-zinc-400 font-bold uppercase tracking-wider">
            Nichrome Wire Loop Actions
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleCleanLoop}
              className={`py-2 px-2 text-center rounded-lg border text-xs font-mono transition flex flex-col items-center gap-1 ${
                wireState === "clean"
                  ? "bg-amber-500/10 border-amber-500 text-amber-300 font-bold"
                  : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>1. Clean Loop (HCl)</span>
            </button>

            <button
              type="button"
              onClick={handleDipInSalt}
              className={`py-2 px-2 text-center rounded-lg border text-xs font-mono transition flex flex-col items-center gap-1 ${
                wireState === "coated"
                  ? "bg-amber-500/10 border-amber-500 text-amber-300 font-bold"
                  : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>2. Dip in Salt Paste</span>
            </button>

            <button
              type="button"
              onClick={handleHoldInFlame}
              disabled={wireState === "clean"}
              className={`py-2 px-2 text-center rounded-lg border text-xs font-mono transition flex flex-col items-center gap-1 ${
                wireState === "in_flame"
                  ? "bg-rose-500/20 border-rose-500 text-rose-300 font-bold"
                  : wireState === "clean"
                  ? "bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed"
                  : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>3. Hold in Flame</span>
            </button>
          </div>
        </div>

        {/* Burner & Optical Filter Controls */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 space-y-2">
          <div className="text-[11px] font-mono text-zinc-400 font-bold uppercase tracking-wider">
            Optical & Burner Controls
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUseCobaltGlass((prev) => !prev)}
              className={`flex-1 py-2 px-3 rounded-lg border text-xs font-mono font-medium transition flex items-center justify-center gap-2 ${
                useCobaltGlass
                  ? "bg-blue-600 border-blue-400 text-white shadow-lg"
                  : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{useCobaltGlass ? "Remove Cobalt Glass" : "Hold Cobalt Blue Glass"}</span>
            </button>

            <button
              type="button"
              onClick={() => setAirHoleOpen((prev) => !prev)}
              className={`px-3 py-2 rounded-lg border text-xs font-mono transition ${
                airHoleOpen
                  ? "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
                  : "bg-amber-900/40 border-amber-600 text-amber-200"
              }`}
            >
              Collar: {airHoleOpen ? "Open (Non-luminous)" : "Closed (Luminous)"}
            </button>
          </div>
        </div>
      </div>

      {/* Observation Note (Objective Observable Description only, never identifying the ion) */}
      {wireState === "in_flame" && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs font-mono text-zinc-300 flex items-start gap-2">
          <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 flex-shrink-0 animate-ping" />
          <div>
            <span className="text-amber-400 font-bold">Observable Flame Behavior: </span>
            <span>
              {useCobaltGlass ? salt.flameTest.colorCobalt !== "transparent" ? `Through cobalt glass: flame color appears ${salt.flameTest.colorCobalt}.` : "Through cobalt glass: light is completely absorbed / no coloration transmitted." : salt.flameTest.description}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
