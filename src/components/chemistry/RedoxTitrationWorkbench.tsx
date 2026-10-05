"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  generateTitrationSession,
  computeTitrationColor,
  TitrationSession,
} from "./chemistryData";
import AnalogBurette from "./AnalogBurette";
import ChemistryNotebookTable from "./ChemistryNotebookTable";
import EquationCheckCard from "./EquationCheckCard";
import {
  FlaskConical,
  Flame,
  Droplet,
  RotateCcw,
  RefreshCw,
  Thermometer,
  Eye,
  Pipette,
} from "lucide-react";

interface RedoxTitrationWorkbenchProps {
  sessionSeed: number;
  onResetSession: () => void;
}

export default function RedoxTitrationWorkbench({
  sessionSeed,
  onResetSession,
}: RedoxTitrationWorkbenchProps) {
  // Generate session state based on seed
  const initialSession = useMemo(() => generateTitrationSession(sessionSeed), [sessionSeed]);

  const [session, setSession] = useState<TitrationSession>(initialSession);
  const [dispensedInCurrentTrial, setDispensedInCurrentTrial] = useState<number>(0.0);
  const [initialBuretteReading, setInitialBuretteReading] = useState<number>(0.0);
  const [isSwirling, setIsSwirling] = useState<boolean>(false);
  const [isHeatingFlask, setIsHeatingFlask] = useState<boolean>(false);
  const [trialCount, setTrialCount] = useState<number>(1);

  // Sync when session seed changes
  useEffect(() => {
    setSession(generateTitrationSession(sessionSeed));
    setDispensedInCurrentTrial(0.0);
    setInitialBuretteReading(0.0);
    setIsSwirling(false);
    setIsHeatingFlask(false);
    setTrialCount(1);
  }, [sessionSeed]);

  // Heating timer effect for flask warming
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isHeatingFlask) {
      timer = setInterval(() => {
        setSession((prev) => ({
          ...prev,
          heatedTemp: Math.min(prev.heatedTemp + 5, 85),
        }));
      }, 600);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isHeatingFlask]);

  // Swirling decay
  useEffect(() => {
    if (isSwirling) {
      const timer = setTimeout(() => setIsSwirling(false), 900);
      return () => clearTimeout(timer);
    }
  }, [isSwirling]);

  // Handle dispensing from burette
  const handleDispense = (amount: number) => {
    if (!session.pipetteUsed) return; // flask must have analyte first
    setSession((prev) => {
      const nextTotal = Math.min(prev.currentBuretteVolume + amount, 50.0);
      return { ...prev, currentBuretteVolume: nextTotal };
    });
    setDispensedInCurrentTrial((prev) => Math.min(prev + amount, 50.0));
  };

  // Refill burette to 0.0 mL
  const handleRefillBurette = () => {
    setSession((prev) => ({
      ...prev,
      currentBuretteVolume: 0.0,
      isBuretteRefilled: true,
    }));
    setInitialBuretteReading(0.0);
  };

  // Pipette analyte into conical flask
  const handlePipetteAnalyte = () => {
    setSession((prev) => ({
      ...prev,
      pipetteUsed: true,
    }));
  };

  // Add dilute H2SO4 to conical flask
  const handleAddAcid = () => {
    setSession((prev) => ({
      ...prev,
      acidAdded: true,
    }));
  };

  // Swirl conical flask
  const handleSwirlFlask = () => {
    setIsSwirling(true);
  };

  // New trial (rinse flask, fresh aliquot)
  const handleNewTrial = () => {
    setDispensedInCurrentTrial(0.0);
    setInitialBuretteReading(session.currentBuretteVolume);
    setIsSwirling(false);
    setIsHeatingFlask(false);
    setTrialCount((prev) => prev + 1);
    setSession((prev) => ({
      ...prev,
      pipetteUsed: true, // auto-pipette for next trial
      acidAdded: false, // student must remember to re-acidify!
      heatedTemp: 25,
    }));
  };

  // Visual color of flask liquid
  const flaskVisual = useMemo(() => {
    if (!session.pipetteUsed) {
      return {
        liquidColorHex: "transparent",
        transparency: 0,
        turbidity: 0,
        statusDescription: "Conical flask is clean and empty. Pipette 20.0 mL of unknown analyte into the flask.",
      };
    }
    return computeTitrationColor(session, dispensedInCurrentTrial, isSwirling);
  }, [session, dispensedInCurrentTrial, isSwirling]);

  return (
    <div className="space-y-6">
      {/* Top Section Header & Silent Reset */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-zinc-950 p-4 rounded-2xl border border-zinc-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center">
            <FlaskConical className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>Section 2: Redox Titration (KMnO₄ Self-Indicating)</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-purple-400 border border-zinc-700">
                QUANTITATIVE VOLUMETRIC
              </span>
            </h2>
            <p className="text-[11px] font-mono text-zinc-400">
              Standardize KMnO₄ against unknown reducing solution (Mohr&apos;s salt or Oxalic acid)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetSession}
          className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-mono rounded-xl border border-zinc-700 flex items-center gap-2 transition active:scale-95"
          title="Silently assigns a new random analyte and secret concentration"
        >
          <RotateCcw className="w-3.5 h-3.5 text-purple-400" />
          <span>Reset Unknown Analyte (Silent)</span>
        </button>
      </div>

      {/* Main Titration Workbench: Analog Burette + Conical Flask Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ── LEFT: ANALOG BURETTE ASSEMBLY (7 cols) ───────────────── */}
        <div className="lg:col-span-7 space-y-4">
          <AnalogBurette
            currentDispensedVolume={session.currentBuretteVolume}
            onDispenseDrop={handleDispense}
            onRefill={handleRefillBurette}
            disabled={!session.pipetteUsed}
          />
        </div>

        {/* ── RIGHT: CONICAL FLASK, PREPARATION, AND REAGENTS (5 cols) ─ */}
        <div className="lg:col-span-5 space-y-4">
          {/* Flask Visual Stage */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl flex flex-col items-center">
            <div className="w-full flex items-center justify-between border-b border-zinc-800/80 pb-2 mb-3">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider">
                Titration Flask (Trial #{trialCount})
              </span>
              <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
                <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                <span>{session.heatedTemp}°C</span>
              </div>
            </div>

            {/* 250 mL Conical Flask SVG on White Contrast Tile */}
            <div
              onClick={handleSwirlFlask}
              className={`relative cursor-pointer transition-transform ${
                isSwirling ? "scale-105 animate-wiggle" : "hover:scale-[1.02]"
              }`}
              title="Click to swirl the conical flask"
            >
              <svg width="220" height="230" viewBox="0 0 220 230" className="overflow-visible select-none">
                <defs>
                  {/* White ceramic tile under flask */}
                  <linearGradient id="ceramicTile" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#e2e8f0" />
                  </linearGradient>

                  {/* Dynamic liquid fill gradient */}
                  <linearGradient id="flaskLiquidGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={flaskVisual.liquidColorHex} stopOpacity={flaskVisual.transparency * 0.8} />
                    <stop offset="100%" stopColor={flaskVisual.liquidColorHex} stopOpacity={flaskVisual.transparency} />
                  </linearGradient>

                  {/* Glass reflections */}
                  <linearGradient id="flaskGlass" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
                    <stop offset="10%" stopColor="#94a3b8" stopOpacity="0.1" />
                    <stop offset="90%" stopColor="#94a3b8" stopOpacity="0.1" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.5" />
                  </linearGradient>

                  <clipPath id="flaskClip">
                    <polygon points="90,30 130,30 195,200 25,200" />
                  </clipPath>
                </defs>

                {/* White Glazed Ceramic Contrast Tile under flask */}
                <polygon points="10,225 210,225 195,210 25,210" fill="url(#ceramicTile)" stroke="#cbd5e1" strokeWidth="1.5" />
                <rect x="25" y="210" width="170" height="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />

                {/* Conical Flask Body */}
                <g transform="translate(0, 5)">
                  {/* Liquid Fill Inside Flask */}
                  {session.pipetteUsed && (
                    <g clipPath="url(#flaskClip)">
                      {/* Base liquid block */}
                      <rect
                        x="20"
                        y={120}
                        width="180"
                        height="90"
                        fill="url(#flaskLiquidGrad)"
                      />

                      {/* Swirling wave overlay */}
                      {isSwirling && (
                        <ellipse
                          cx="110"
                          cy="130"
                          rx="60"
                          ry="8"
                          fill="#ffffff"
                          fillOpacity="0.3"
                          className="animate-pulse"
                        />
                      )}

                      {/* Muddy precipitate if acid was omitted */}
                      {flaskVisual.precipitateColor && (
                        <g>
                          <rect x="35" y="185" width="150" height="20" fill={flaskVisual.precipitateColor} fillOpacity="0.9" />
                          <circle cx="85" cy="190" r="4" fill="#260e04" />
                          <circle cx="125" cy="192" r="3" fill="#260e04" />
                          <circle cx="150" cy="189" r="5" fill="#260e04" />
                        </g>
                      )}
                    </g>
                  )}

                  {/* Outer Glass Contour */}
                  <polygon
                    points="90,25 130,25 195,205 25,205"
                    fill="url(#flaskGlass)"
                    stroke="#94a3b8"
                    strokeWidth="1.6"
                  />

                  {/* Rim of Flask */}
                  <rect x="85" y="20" width="50" height="8" rx="2" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />

                  {/* Volume Graduation Lines on Flask Body (50, 100, 150, 200 mL) */}
                  <line x1="75" y1="180" x2="90" y2="180" stroke="#94a3b8" strokeWidth="1" />
                  <text x="95" y="183" fontSize="8" fontFamily="monospace" fill="#94a3b8">100</text>
                  <line x1="82" y1="150" x2="95" y2="150" stroke="#94a3b8" strokeWidth="1" />
                  <text x="100" y="153" fontSize="8" fontFamily="monospace" fill="#94a3b8">200</text>

                  {/* Swirl ripple indicator */}
                  {isSwirling && (
                    <circle cx="110" cy="160" r="28" fill="none" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="6 6" className="animate-spin" />
                  )}
                </g>
              </svg>

              <div className="text-[10px] font-mono text-zinc-400 text-center mt-1 flex items-center justify-center gap-1.5">
                <RefreshCw className={`w-3 h-3 text-pink-400 ${isSwirling ? "animate-spin" : ""}`} />
                <span>Click Flask to Swirl Solution</span>
              </div>
            </div>

            {/* Observable Color Status */}
            <div className="w-full mt-3 p-3 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-mono text-zinc-300 flex items-start gap-2">
              <Eye className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="text-purple-400 font-bold">Observable Color: </span>
                <span>{flaskVisual.statusDescription}</span>
              </div>
            </div>
          </div>

          {/* Solution Preparation & Reagents */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
            <div className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider">
              Flask Preparation & Chemistry Controls
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {/* Step 1: Pipette Analyte */}
              <button
                type="button"
                onClick={handlePipetteAnalyte}
                disabled={session.pipetteUsed}
                className="py-2.5 px-3 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-zinc-200 text-xs font-mono rounded-xl border border-zinc-700 flex items-center justify-between transition active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <Pipette className="w-4 h-4 text-amber-400" />
                  <span>Pipette 20 mL</span>
                </span>
                <span className="text-[10px] text-zinc-400 font-bold">
                  {session.pipetteUsed ? "Done" : "Ready"}
                </span>
              </button>

              {/* Step 2: Add Dilute H2SO4 */}
              <button
                type="button"
                onClick={handleAddAcid}
                disabled={!session.pipetteUsed || session.acidAdded}
                className="py-2.5 px-3 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-zinc-200 text-xs font-mono rounded-xl border border-zinc-700 flex items-center justify-between transition active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <Droplet className="w-4 h-4 text-cyan-400" />
                  <span>Add dil. H₂SO₄</span>
                </span>
                <span className="text-[10px] text-zinc-400 font-bold">
                  {session.acidAdded ? "Acidified" : "Omitted"}
                </span>
              </button>

              {/* Step 3: Heat Flask (for Oxalic Acid) */}
              <button
                type="button"
                onClick={() => setIsHeatingFlask((prev) => !prev)}
                disabled={!session.pipetteUsed}
                className={`py-2.5 px-3 disabled:opacity-40 disabled:pointer-events-none text-xs font-mono rounded-xl border transition flex items-center justify-between active:scale-95 ${
                  isHeatingFlask
                    ? "bg-rose-600 border-rose-500 text-white animate-pulse"
                    : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <span>{isHeatingFlask ? "Stop Heating" : "Heat on Tripod"}</span>
                </span>
                <span className="text-[10px]">
                  {session.heatedTemp}°C
                </span>
              </button>

              {/* Swirl Flask Button */}
              <button
                type="button"
                onClick={handleSwirlFlask}
                disabled={!session.pipetteUsed}
                className="py-2.5 px-3 bg-zinc-900 hover:bg-zinc-800 active:scale-95 text-zinc-200 text-xs font-mono rounded-xl border border-zinc-700 flex items-center justify-center gap-2 transition"
              >
                <RefreshCw className="w-4 h-4 text-pink-400" />
                <span>Swirl Flask</span>
              </button>
            </div>

            {/* Trial Reset: Prepare Next Aliquot for Concordant Readings */}
            <div className="pt-2 border-t border-zinc-800 flex justify-between items-center">
              <span className="text-[10px] font-mono text-zinc-500">
                Perform repeat trials for concordant results
              </span>
              <button
                type="button"
                onClick={handleNewTrial}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono rounded-lg border border-zinc-700 flex items-center gap-1.5 transition active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5 text-purple-400" />
                <span>New Flask (Next Trial)</span>
              </button>
            </div>
          </div>

          {/* Check Your Equation Card */}
          <EquationCheckCard
            section="redox"
            unlockedId={null}
          />
        </div>
      </div>

      {/* ── STUDENT OBSERVATION SHEET ───────────────────────────────── */}
      <ChemistryNotebookTable
        tableName="Redox Titration Student Observation Sheet (KMnO₄ vs Unknown Analyte)"
        initialColumns={[
          "Trial No.",
          "Initial Burette Reading (mL)",
          "Final Burette Reading (mL)",
          "Volume of KMnO₄ Used (mL)",
          "Concordant Volume (mL)",
        ]}
        initialRows={4}
        hintText="Record your initial and final readings read off the analog burette scale. Compute your concordant titre value manually."
      />
    </div>
  );
}
