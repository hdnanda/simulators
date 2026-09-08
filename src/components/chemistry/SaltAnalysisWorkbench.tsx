"use client";

import React, { useState, useMemo } from "react";
import {
  SaltDefinition,
  SALT_DATABASE,
  SALT_REAGENTS,
  SaltReagentId,
  calculateSaltReaction,
  WetReactionResult,
} from "./chemistryData";
import ChemicalTestTube from "./ChemicalTestTube";
import FlameTestView from "./FlameTestView";
import ChemistryNotebookTable from "./ChemistryNotebookTable";
import {
  FlaskConical,
  Flame,
  Droplet,
  RotateCcw,
  Sparkles,
  Waves,
  Eye,
  AlertCircle,
  Wind,
} from "lucide-react";

interface TubeState {
  id: number;
  hasSalt: boolean;
  hasWater: boolean;
  reagentsAdded: Record<SaltReagentId, number>; // reagentId -> drop count
  isHeating: boolean;
  lastReagent?: SaltReagentId;
  reactionResult?: WetReactionResult;
}

interface SaltAnalysisWorkbenchProps {
  sessionSeed: number;
  onResetSession: () => void;
}

export default function SaltAnalysisWorkbench({
  sessionSeed,
  onResetSession,
}: SaltAnalysisWorkbenchProps) {
  // Select unknown salt based on seed (hidden from student)
  const unknownSalt: SaltDefinition = useMemo(() => {
    const idx = Math.abs(sessionSeed) % SALT_DATABASE.length;
    return SALT_DATABASE[idx];
  }, [sessionSeed]);

  // Active tubes in the rack
  const [tubes, setTubes] = useState<TubeState[]>([
    { id: 1, hasSalt: false, hasWater: false, reagentsAdded: {} as any, isHeating: false },
    { id: 2, hasSalt: false, hasWater: false, reagentsAdded: {} as any, isHeating: false },
    { id: 3, hasSalt: false, hasWater: false, reagentsAdded: {} as any, isHeating: false },
  ]);
  const [activeTubeId, setActiveTubeId] = useState<number>(1);
  const [showFlameTest, setShowFlameTest] = useState(false);
  const [isPassingGasToLimeWater, setIsPassingGasToLimeWater] = useState(false);
  const [limeWaterMilky, setLimeWaterMilky] = useState(false);

  const activeTube = tubes.find((t) => t.id === activeTubeId) || tubes[0];

  // Update active tube helper
  const updateActiveTube = (updater: (tube: TubeState) => TubeState) => {
    setTubes((prev) =>
      prev.map((t) => (t.id === activeTubeId ? updater(t) : t))
    );
  };

  // Add salt pinch to active tube
  const handleAddSalt = () => {
    updateActiveTube((tube) => {
      const next = { ...tube, hasSalt: true };
      if (tube.lastReagent) {
        next.reactionResult = calculateSaltReaction(
          unknownSalt,
          tube.lastReagent,
          tube.reagentsAdded[tube.lastReagent] || 1,
          next.hasWater,
          next.isHeating
        );
      }
      return next;
    });
  };

  // Add distilled water to active tube
  const handleAddWater = () => {
    updateActiveTube((tube) => {
      const next = { ...tube, hasWater: true };
      if (tube.hasSalt) {
        const lastReagent = tube.lastReagent || "distilled_water";
        next.reactionResult = calculateSaltReaction(
          unknownSalt,
          lastReagent,
          tube.reagentsAdded[lastReagent] || 1,
          true,
          tube.isHeating
        );
      }
      return next;
    });
  };

  // Add drop of selected reagent to active tube
  const handleAddReagentDrop = (reagentId: SaltReagentId) => {
    updateActiveTube((tube) => {
      const currentCount = tube.reagentsAdded[reagentId] || 0;
      const nextCount = currentCount + 1;
      const nextReagents = { ...tube.reagentsAdded, [reagentId]: nextCount };

      const result = tube.hasSalt
        ? calculateSaltReaction(
            unknownSalt,
            reagentId,
            nextCount,
            tube.hasWater,
            tube.isHeating
          )
        : {
            liquidColor: "rgba(255,255,255,0.1)",
            liquidOpacity: 0.2,
            hasEffervescence: false,
            sensoryDescription:
              "Reagent added to empty tube. (Add sample salt to observe chemical reaction).",
          };

      return {
        ...tube,
        reagentsAdded: nextReagents,
        lastReagent: reagentId,
        reactionResult: result,
      };
    });
  };

  // Toggle heating over Bunsen flame
  const handleToggleHeating = () => {
    updateActiveTube((tube) => {
      const nextHeating = !tube.isHeating;
      let nextResult = tube.reactionResult;

      if (tube.hasSalt) {
        if (!tube.hasWater && Object.keys(tube.reagentsAdded).length === 0) {
          // Dry heating test!
          nextResult = {
            liquidColor: "transparent",
            liquidOpacity: 0,
            hasEffervescence: !!unknownSalt.dryHeating.gasColor,
            sensoryDescription: unknownSalt.dryHeating.sensoryDescription,
          };
        } else if (tube.lastReagent) {
          nextResult = calculateSaltReaction(
            unknownSalt,
            tube.lastReagent,
            tube.reagentsAdded[tube.lastReagent] || 1,
            tube.hasWater,
            nextHeating
          );
        }
      }

      return {
        ...tube,
        isHeating: nextHeating,
        reactionResult: nextResult,
      };
    });
  };

  // Pass evolved gas to lime water
  const handlePassGasLimeWater = () => {
    setIsPassingGasToLimeWater(true);
    setTimeout(() => {
      if (unknownSalt.anion === "CO3_2-") {
        setLimeWaterMilky(true);
      } else {
        setLimeWaterMilky(false);
      }
      setIsPassingGasToLimeWater(false);
    }, 1200);
  };

  // Discard / clean active tube
  const handleCleanActiveTube = () => {
    updateActiveTube((tube) => ({
      id: tube.id,
      hasSalt: false,
      hasWater: false,
      reagentsAdded: {} as any,
      isHeating: false,
      lastReagent: undefined,
      reactionResult: undefined,
    }));
  };

  // Calculate visual fill volume of active tube
  const totalDrops = Object.values(activeTube.reagentsAdded).reduce((a, b) => a + b, 0);
  const fillPercentage =
    (activeTube.hasWater ? 30 : 0) +
    Math.min(totalDrops * 6, 50) +
    (activeTube.hasSalt ? 5 : 0);

  return (
    <div className="space-y-6">
      {/* Top Section Header & Silent Reset */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-zinc-950 p-4 rounded-2xl border border-zinc-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <FlaskConical className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>Section 1: Salt Analysis Workbench</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-amber-400 border border-zinc-700">
                INORGANIC QUALITATIVE
              </span>
            </h2>
            <p className="text-[11px] font-mono text-zinc-400">
              Identify 1 Cation and 1 Anion through systematic preliminary, wet, and confirmatory tests
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetSession}
          className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-mono rounded-xl border border-zinc-700 flex items-center gap-2 transition active:scale-95"
          title="Silently assigns a new random unknown salt"
        >
          <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
          <span>Reset Unknown Salt (Silent)</span>
        </button>
      </div>

      {/* Flame Test Modal View */}
      {showFlameTest && (
        <FlameTestView salt={unknownSalt} onClose={() => setShowFlameTest(false)} />
      )}

      {/* Main Bench Layout: Apparatus + Reagents + Observation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ── LEFT COLUMN: APPARATUS & WORKBENCH STATIONS (7 cols) ───── */}
        <div className="lg:col-span-7 space-y-4">
          {/* Unknown Sample Jar & Preliminary Station */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3 border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Salt Sample & Preliminary Station</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                Unknown Salt Bottle #S-{(sessionSeed % 89) + 11}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Visual Sample Jar */}
              <div className="flex flex-col items-center p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl w-44 flex-shrink-0">
                <svg width="60" height="75" viewBox="0 0 60 75" className="overflow-visible">
                  <rect x="15" y="0" width="30" height="10" rx="2" fill="#71717a" stroke="#3f3f46" strokeWidth="1" />
                  <path
                    d="M 5 10 L 55 10 L 55 70 A 5 5 0 0 1 50 75 L 10 75 A 5 5 0 0 1 5 70 Z"
                    fill="#18181b"
                    stroke="#52525b"
                    strokeWidth="1.5"
                  />
                  {/* Salt solid inside jar */}
                  <path
                    d="M 8 38 Q 30 32 52 38 L 52 72 L 8 72 Z"
                    fill={unknownSalt.appearance.color}
                    fillOpacity="0.95"
                  />
                </svg>
                <div className="text-[10px] font-mono text-zinc-300 font-bold mt-1 text-center">
                  Unknown Salt
                </div>
                <div className="text-[9px] font-mono text-zinc-400 text-center capitalize">
                  {unknownSalt.appearance.texture.replace("_", " ")}
                </div>
              </div>

              {/* Physical Observation & Flame Test Trigger */}
              <div className="flex-1 space-y-2 w-full">
                <div className="p-2.5 bg-zinc-900/90 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300">
                  <span className="text-amber-400 font-semibold">Dry Observation: </span>
                  <span>{unknownSalt.appearance.description}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFlameTest(true)}
                    className="py-2 px-3 bg-zinc-900 hover:bg-zinc-800 active:scale-95 text-zinc-200 text-xs font-mono rounded-lg border border-zinc-700 flex items-center justify-center gap-1.5 transition"
                  >
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    <span>Open Flame Test</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAddSalt}
                    className="py-2 px-3 bg-amber-500 hover:bg-amber-400 active:scale-95 text-black text-xs font-mono font-bold rounded-lg transition flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Add Pinch to Tube {activeTubeId}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Active Test Tube Workstation */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider">
                Test Tube Rack (Select Active Tube)
              </span>
              <div className="flex items-center gap-2">
                {tubes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTubeId(t.id)}
                    className={`px-2.5 py-1 text-xs font-mono rounded-md border transition ${
                      activeTubeId === t.id
                        ? "bg-amber-500 text-black font-bold border-amber-400 shadow-sm"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800"
                    }`}
                  >
                    Tube {t.id} {t.hasSalt ? "•" : ""}
                  </button>
                ))}
              </div>
            </div>

            {/* Test Tube Center Arena */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-8 py-2">
              {/* Active Test Tube Render */}
              <div className="flex flex-col items-center">
                <ChemicalTestTube
                  fillPercentage={fillPercentage}
                  liquidColor={
                    activeTube.reactionResult?.liquidColor ||
                    (activeTube.hasWater ? unknownSalt.solutionColor : "transparent")
                  }
                  liquidOpacity={activeTube.reactionResult?.liquidOpacity || 0.3}
                  precipitateColor={activeTube.reactionResult?.precipitateColor}
                  precipitateType={activeTube.reactionResult?.precipitateType}
                  hasEffervescence={activeTube.reactionResult?.hasEffervescence}
                  bubbleRate={activeTube.reactionResult?.bubbleRate || 5}
                  hasBrownRing={activeTube.reactionResult?.hasBrownRing}
                  isHeating={activeTube.isHeating}
                  hasDrySolid={activeTube.hasSalt && !activeTube.hasWater}
                  drySolidColor={unknownSalt.appearance.color}
                  tubeLabel={`Tube ${activeTubeId} (Active)`}
                  isSelected={true}
                />
              </div>

              {/* Workstation Actions on Active Tube */}
              <div className="flex-1 space-y-2.5 w-full max-w-xs">
                <div className="text-[11px] font-mono text-zinc-400 uppercase font-bold">
                  Tube Operations
                </div>

                <button
                  type="button"
                  onClick={handleAddWater}
                  disabled={activeTube.hasWater}
                  className="w-full py-2 px-3 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-zinc-200 text-xs font-mono rounded-lg border border-zinc-700 flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <Droplet className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Add Distilled Water (~3 mL)</span>
                  </span>
                  <span className="text-[10px] text-zinc-400">{activeTube.hasWater ? "Added" : "Empty"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleHeating}
                  className={`w-full py-2 px-3 text-xs font-mono rounded-lg border transition flex items-center justify-between ${
                    activeTube.isHeating
                      ? "bg-rose-600 border-rose-500 text-white animate-pulse"
                      : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    <span>{activeTube.isHeating ? "Extinguish Heating" : "Heat over Bunsen Burner"}</span>
                  </span>
                  <span className="text-[10px]">{activeTube.isHeating ? "HEATING" : "Cold"}</span>
                </button>

                {activeTube.reactionResult?.hasEffervescence && (
                  <button
                    type="button"
                    onClick={handlePassGasLimeWater}
                    disabled={isPassingGasToLimeWater}
                    className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono rounded-lg border border-cyan-800/80 flex items-center justify-between transition"
                  >
                    <span className="flex items-center gap-2">
                      <Wind className="w-3.5 h-3.5 text-cyan-300" />
                      <span>Pass Gas to Lime Water</span>
                    </span>
                    <span className="text-[10px] text-cyan-400">
                      {isPassingGasToLimeWater ? "Bubbling..." : "Delivery Tube"}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCleanActiveTube}
                  className="w-full py-2 px-3 bg-zinc-900 hover:bg-rose-950/60 hover:text-rose-300 text-zinc-400 text-xs font-mono rounded-lg border border-zinc-800 flex items-center justify-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rinse & Discard Active Tube</span>
                </button>
              </div>
            </div>

            {/* Lime water delivery tube observation (if triggered) */}
            {limeWaterMilky && (
              <div className="p-3 bg-zinc-900 border border-cyan-800/50 rounded-xl text-xs font-mono text-cyan-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Lime Water Test Result: </span>
                  <span>Clear lime water turns visibly milky/turbid as the evolved gas bubbles through it.</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT COLUMN: REAGENT DROPPERS & OBSERVATION LOG (5 cols) ─ */}
        <div className="lg:col-span-5 space-y-4">
          {/* Reagent Dropper Bottles Shelf */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Droplet className="w-4 h-4 text-cyan-400" />
                <span>Reagent Dropper Shelf</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400">
                Click to add 1 drop
              </span>
            </div>

            <p className="text-[11px] font-mono text-zinc-400 leading-relaxed">
              Add drops one by one to observe immediate changes or excess reagent solubility behavior.
            </p>

            {/* Reagents Grid */}
            <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {SALT_REAGENTS.map((reagent) => {
                const count = activeTube.reagentsAdded[reagent.id] || 0;
                return (
                  <button
                    key={reagent.id}
                    type="button"
                    onClick={() => handleAddReagentDrop(reagent.id)}
                    className={`p-2 rounded-xl border text-left font-mono transition flex items-center justify-between ${
                      count > 0
                        ? "bg-cyan-950/40 border-cyan-600/60 text-white"
                        : "bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate leading-tight">
                        {reagent.formula}
                      </div>
                      <div className="text-[9px] text-zinc-400 truncate">
                        {reagent.name}
                      </div>
                    </div>
                    {count > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-800/60 text-cyan-200 font-bold ml-1">
                        {count}d
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Observable Sensory Phenomenon Card */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-2">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Eye className="w-4 h-4 text-amber-400" />
                <span>Observable Phenomena (Tube {activeTubeId})</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-500">NO LABELS</span>
            </div>

            <div className="min-h-24 p-3 bg-zinc-900/70 border border-zinc-800 rounded-xl font-mono text-xs text-zinc-300 leading-relaxed flex items-start gap-2">
              {activeTube.reactionResult ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 flex-shrink-0 animate-ping" />
                  <div>{activeTube.reactionResult.sensoryDescription}</div>
                </>
              ) : (
                <div className="text-zinc-500 italic">
                  No reaction yet. Add sample and introduce reagents from the shelf to observe changes.
                </div>
              )}
            </div>

            <div className="text-[10px] font-mono text-zinc-500">
              Note: Gas identity, ion name, and formulas are never disclosed. Reason systematically from these observable outcomes.
            </div>
          </div>
        </div>
      </div>

      {/* ── STUDENT OBSERVATION TABLE ───────────────────────────────── */}
      <ChemistryNotebookTable
        tableName="Salt Analysis Student Observation & Inference Sheet"
        initialColumns={["Test / Experiment Performed", "Observation (Color / Precipitate / Gas)", "Inference"]}
        hintText="Type your observed preliminary tests, dry heating, wet tests, and group analysis steps."
      />
    </div>
  );
}
