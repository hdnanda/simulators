"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  BIOMOLECULE_DISPLAY_NAMES,
  BIOMOLECULE_REAGENTS,
  BiomoleculeCheckResult,
  BiomoleculeReagentId,
  BiomoleculeTubeState,
  addReagentToTube,
  addSampleToTube,
  checkBiomoleculeAnswer,
  createEmptyTube,
  emptyTubeBulk,
  evaluateTubeVisuals,
  getBiomoleculeSessionConfig,
  shakeTubeContents,
  stepTubeSimulation,
  transferBetweenTubes,
  washAndCleanTube,
} from "./biomoleculeEngine";
import ChemicalTestTube from "./ChemicalTestTube";
import ChemistryNotebookTable from "./ChemistryNotebookTable";
import {
  FlaskConical,
  Flame,
  Droplet,
  RotateCcw,
  Eye,
  Plus,
  Trash2,
  Activity,
  Snowflake,
  Play,
  Pause,
  ArrowRightLeft,
  Wind,
  Pipette,
  Waves,
  CheckCircle2,
  XCircle,
  Check,
} from "lucide-react";

interface BiomoleculeWorkbenchProps {
  sessionSeed: number;
  onResetSession: () => void;
}

export default function BiomoleculeWorkbench({
  sessionSeed,
  onResetSession,
}: BiomoleculeWorkbenchProps) {
  // Hidden specimen and concentration, deterministic per sessionSeed
  const sessionConfig = useMemo(
    () => getBiomoleculeSessionConfig(sessionSeed),
    [sessionSeed]
  );

  // Independent test tubes on the workbench
  const [tubes, setTubes] = useState<BiomoleculeTubeState[]>(() => [
    createEmptyTube(1, "Tube A"),
    createEmptyTube(2, "Tube B"),
    createEmptyTube(3, "Tube C"),
    createEmptyTube(4, "Tube D"),
  ]);
  const [activeTubeId, setActiveTubeId] = useState<number>(1);
  const [dispenseMode, setDispenseMode] = useState<"drop" | "pour">("drop");
  const [transferTargetId, setTransferTargetId] = useState<number>(2);
  const [isDragOverTube, setIsDragOverTube] = useState<boolean>(false);
  const [isDragOverBath, setIsDragOverBath] = useState<boolean>(false);

  // Neutral stopwatch state (elapsed seconds, zero experiment hints or targets)
  const [stopwatchRunning, setStopwatchRunning] = useState<boolean>(false);
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);

  // Biomolecule Deduction & Answer Checker State (React state only)
  const [deductionInput, setDeductionInput] = useState<string>("");
  const [deductionResult, setDeductionResult] = useState<BiomoleculeCheckResult>({
    status: "empty",
    message: "",
  });
  const [hasRevealedAnswer, setHasRevealedAnswer] = useState<boolean>(false);

  // Reset local workbench state when sessionSeed changes
  useEffect(() => {
    setTubes([
      createEmptyTube(1, "Tube A"),
      createEmptyTube(2, "Tube B"),
      createEmptyTube(3, "Tube C"),
      createEmptyTube(4, "Tube D"),
    ]);
    setActiveTubeId(1);
    setTransferTargetId(2);
    setStopwatchRunning(false);
    setStopwatchSeconds(0);
    setDeductionInput("");
    setDeductionResult({ status: "empty", message: "" });
    setHasRevealedAnswer(false);
  }, [sessionSeed]);

  const handleCheckDeduction = () => {
    const result = checkBiomoleculeAnswer(deductionInput, sessionConfig.specimen.id);
    setDeductionResult(result);
  };

  // Continuous physics, thermal, kinetics, hydrolysis, and settling simulation tick (250 ms)
  useEffect(() => {
    const dt = 0.25;
    const timer = setInterval(() => {
      setTubes((prev) => prev.map((t) => stepTubeSimulation(t, dt)));
    }, 250);
    return () => clearInterval(timer);
  }, []);

  // Neutral stopwatch tick (100 ms)
  useEffect(() => {
    if (!stopwatchRunning) return;
    const timer = setInterval(() => {
      setStopwatchSeconds((s) => s + 0.1);
    }, 100);
    return () => clearInterval(timer);
  }, [stopwatchRunning]);

  const activeTube = tubes.find((t) => t.id === activeTubeId) || tubes[0];
  const activeVisuals = useMemo(() => evaluateTubeVisuals(activeTube), [activeTube]);

  const updateTubeById = (
    tubeId: number,
    updater: (tube: BiomoleculeTubeState) => BiomoleculeTubeState
  ) => {
    setTubes((prev) => prev.map((t) => (t.id === tubeId ? updater(t) : t)));
  };

  // Add fresh tube to rack
  const handleAddNewTube = () => {
    const nextId = tubes.length > 0 ? Math.max(...tubes.map((t) => t.id)) + 1 : 1;
    const letter = nextId <= 26 ? String.fromCharCode(64 + nextId) : `${nextId}`;
    setTubes((prev) => [...prev, createEmptyTube(nextId, `Tube ${letter}`)]);
    setActiveTubeId(nextId);
  };

  // Transfer aliquot from Unknown Sample B1 into target tube
  const handleAddSample = (targetId: number = activeTubeId) => {
    updateTubeById(targetId, (tube) => addSampleToTube(tube, sessionConfig, 1.5));
  };

  // Add reagent (dropwise or pour) into target tube
  const handleAddReagent = (
    reagentId: BiomoleculeReagentId,
    targetId: number = activeTubeId
  ) => {
    updateTubeById(targetId, (tube) => addReagentToTube(tube, reagentId, dispenseMode));
  };

  // Heating / cooling toggles
  const handleSetHeatingSource = (
    tubeId: number,
    source: "none" | "water_bath" | "burner"
  ) => {
    updateTubeById(tubeId, (tube) => ({
      ...tube,
      heatingSource: tube.heatingSource === source ? "none" : source,
    }));
  };

  const handleColdWaterCool = (tubeId: number) => {
    updateTubeById(tubeId, (tube) => ({
      ...tube,
      heatingSource: "none",
      temperatureC: Math.min(tube.temperatureC, 20),
      lastActionNote: `Cooled ${tube.label} under cold tap water.`,
    }));
  };

  // Shake tube with short physical animation
  const handleShakeTube = (tubeId: number = activeTubeId) => {
    updateTubeById(tubeId, (tube) => ({
      ...shakeTubeContents(tube),
      isShaking: true,
    }));
    setTimeout(() => {
      updateTubeById(tubeId, (tube) => ({
        ...tube,
        isShaking: false,
      }));
    }, 950);
  };

  // Transfer portion between tubes (supports testing portions after hydrolysis/treatment)
  const handleTransferPortion = () => {
    const destId =
      transferTargetId !== activeTubeId
        ? transferTargetId
        : tubes.find((t) => t.id !== activeTubeId)?.id;
    if (!destId) return;

    setTubes((prev) => {
      const src = prev.find((t) => t.id === activeTubeId);
      const dst = prev.find((t) => t.id === destId);
      if (!src || !dst) return prev;
      const { source, target } = transferBetweenTubes(src, dst, 0.45);
      return prev.map((t) =>
        t.id === source.id ? source : t.id === target.id ? target : t
      );
    });
  };

  const handleEmptyTube = () => {
    updateTubeById(activeTubeId, emptyTubeBulk);
  };

  const handleWashCleanTube = () => {
    updateTubeById(activeTubeId, washAndCleanTube);
  };

  // Drag-and-drop handlers for physical workbench interaction
  const handleTubeDrop = (
    e: React.DragEvent<HTMLDivElement>,
    targetId: number
  ) => {
    e.preventDefault();
    setIsDragOverTube(false);
    const payload = e.dataTransfer.getData("text/plain");
    if (!payload) return;
    setActiveTubeId(targetId);

    if (payload === "SAMPLE_B1") {
      handleAddSample(targetId);
    } else if (payload.startsWith("REAGENT:")) {
      const rId = payload.replace("REAGENT:", "") as BiomoleculeReagentId;
      handleAddReagent(rId, targetId);
    }
  };

  const handleWaterBathDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverBath(false);
    const payload = e.dataTransfer.getData("text/plain");
    if (payload.startsWith("TUBE:")) {
      const tId = parseInt(payload.replace("TUBE:", ""), 10);
      if (!isNaN(tId)) {
        setActiveTubeId(tId);
        handleSetHeatingSource(tId, "water_bath");
      }
    }
  };

  const formatStopwatch = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = Math.floor(totalSecs % 60);
    const tenths = Math.floor((totalSecs * 10) % 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  };

  const specimen = sessionConfig.specimen;
  const availableTransferTargets = tubes.filter((t) => t.id !== activeTubeId);
  const effectiveTransferTarget = availableTransferTargets.some(
    (t) => t.id === transferTargetId
  )
    ? transferTargetId
    : availableTransferTargets[0]?.id;

  // Thermometer mercury fill ratio (15°C..135°C)
  const mercuryRatio = Math.max(
    0.08,
    Math.min(1, (activeTube.temperatureC - 15) / 120)
  );

  return (
    <div className="space-y-6">
      {/* Top Section Header & Silent Reset */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-zinc-950 p-4 rounded-2xl border border-zinc-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
            <FlaskConical className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <span>Section 4: Biomolecule Identification</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-cyan-400 border border-zinc-700">
                EXAM CONDITIONS
              </span>
            </h2>
            <p className="text-[11px] font-mono text-zinc-400">
              Perform physical and qualitative chemical tests on separate portions of the unknown specimen and record your deductions.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetSession}
          className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-mono rounded-xl border border-zinc-700 flex items-center gap-2 transition active:scale-95"
          title="Silently assigns a new unknown biomolecule specimen and clears the workbench"
        >
          <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
          <span>Reset Specimen (Silent)</span>
        </button>
      </div>

      {/* Main Bench Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ── LEFT COLUMN: UNKNOWN SPECIMEN & TEST TUBE BENCH (7 cols) ── */}
        <div className="lg:col-span-7 space-y-4">
          {/* Unknown Sample Container */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3 border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Pipette className="w-4 h-4 text-cyan-400" />
                <span>Unknown Sample Container</span>
              </span>
              <span className="text-[10px] font-mono text-cyan-300 bg-zinc-900 px-2.5 py-0.5 rounded border border-zinc-800 font-bold">
                Unknown Biomolecule B1
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Draggable Sample Jar SVG */}
              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", "SAMPLE_B1");
                }}
                title="Drag onto any test tube to transfer an aliquot"
                className="flex flex-col items-center p-3 bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-cyan-500/60 rounded-xl w-44 flex-shrink-0 cursor-grab active:cursor-grabbing transition"
              >
                <svg width="64" height="78" viewBox="0 0 64 78" className="overflow-visible">
                  <rect x="20" y="0" width="24" height="11" rx="2" fill="#71717a" stroke="#3f3f46" strokeWidth="1" />
                  <path
                    d="M 8 11 L 56 11 L 56 72 A 5 5 0 0 1 51 77 L 13 77 A 5 5 0 0 1 8 72 Z"
                    fill="#18181b"
                    stroke="#52525b"
                    strokeWidth="1.5"
                  />
                  {/* Specimen content inside bottle */}
                  <path
                    d="M 11 35 Q 32 31 53 35 L 53 74 L 11 74 Z"
                    fill={specimen.color}
                    fillOpacity={specimen.opacity}
                  />
                  <rect x="15" y="42" width="34" height="14" rx="2" fill="#09090b" fillOpacity="0.78" stroke="#3f3f46" strokeWidth="0.7" />
                  <text x="32" y="52" textAnchor="middle" fill="#e4e4e7" fontSize="8" fontFamily="monospace" fontWeight="bold">
                    B1
                  </text>
                </svg>
                <div className="text-[10px] font-mono text-zinc-200 font-bold mt-1 text-center">
                  Unknown Biomolecule B1
                </div>
                <div className="text-[9px] font-mono text-zinc-500 text-center">
                  Drag to tube or click button
                </div>
              </div>

              {/* Physical Observation & Sample Transfer Controls */}
              <div className="flex-1 space-y-2.5 w-full">
                <div className="p-2.5 bg-zinc-900/90 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-300 space-y-1">
                  <div>
                    <span className="text-cyan-400 font-semibold">Appearance: </span>
                    <span>{specimen.appearanceDescription}</span>
                  </div>
                  <div>
                    <span className="text-cyan-400 font-semibold">Odour: </span>
                    <span>{specimen.odourNote}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAddSample(activeTubeId)}
                  className="w-full py-2 px-3 bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-black text-xs font-mono font-bold rounded-lg transition flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Pipette className="w-3.5 h-3.5" />
                  <span>Transfer Portion (1.5 mL) to {activeTube.label}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Test Tube Rack, Interactive Tube & Apparatus Controls */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider">
                  Test Tube Rack
                </span>
                <button
                  type="button"
                  onClick={handleAddNewTube}
                  className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-mono rounded border border-zinc-700 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Clean Tube</span>
                </button>
              </div>

              {/* Neutral Stopwatch */}
              <div className="flex items-center gap-1.5 bg-zinc-900 px-2.5 py-1 rounded-lg border border-zinc-800 font-mono">
                <span className="text-[10px] text-zinc-500 uppercase">Timer</span>
                <span className="text-xs font-bold text-zinc-200 tabular-nums w-14 text-right">
                  {formatStopwatch(stopwatchSeconds)}
                </span>
                <button
                  type="button"
                  onClick={() => setStopwatchRunning((r) => !r)}
                  className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-cyan-400"
                  title={stopwatchRunning ? "Pause stopwatch" : "Start stopwatch"}
                >
                  {stopwatchRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStopwatchRunning(false);
                    setStopwatchSeconds(0);
                  }}
                  className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400"
                  title="Reset stopwatch"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Rack Overview Strip (Click or Drop onto any tube) */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 bg-zinc-900/50 p-2 rounded-xl border border-zinc-800/80">
              {tubes.map((t) => {
                const v = evaluateTubeVisuals(t);
                const isActive = t.id === activeTubeId;
                return (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", `TUBE:${t.id}`)}
                    onClick={() => setActiveTubeId(t.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleTubeDrop(e, t.id)}
                    className={`p-2 rounded-lg border cursor-pointer transition flex flex-col items-center gap-1 ${
                      isActive
                        ? "bg-zinc-800 border-cyan-500 shadow-md"
                        : "bg-zinc-950/70 border-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <div className="w-5 h-10 rounded-b-full border border-zinc-600 relative overflow-hidden bg-zinc-950">
                      {v.fillPercentage > 0 && (
                        <div
                          className="absolute bottom-0 left-0 right-0 transition-all"
                          style={{
                            height: `${v.fillPercentage}%`,
                            backgroundColor: v.liquidColor,
                            opacity: Math.max(0.45, v.liquidOpacity),
                          }}
                        />
                      )}
                      {v.interfaceBand && (
                        <div
                          className="absolute left-0 right-0"
                          style={{
                            bottom: `${v.fillPercentage * v.interfaceBand.positionFromBottomRatio}%`,
                            height: "3px",
                            backgroundColor: v.interfaceBand.color,
                            opacity: v.interfaceBand.opacity,
                          }}
                        />
                      )}
                      {v.hasSilverMirror && (
                        <div className="absolute inset-0 border-x-2 border-slate-300/80 pointer-events-none" />
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-200 font-semibold flex items-center gap-1">
                      <span>{t.label}</span>
                      {t.heatingSource !== "none" && (
                        <Flame className="w-2.5 h-2.5 text-amber-400 animate-pulse" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Tube Drop Zone + Physical Apparatus */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
              {/* Active Tube Display (Droppable) */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOverTube(true);
                }}
                onDragLeave={() => setIsDragOverTube(false)}
                onDrop={(e) => handleTubeDrop(e, activeTubeId)}
                className={`p-3 rounded-2xl border transition flex items-center gap-4 ${
                  isDragOverTube
                    ? "bg-cyan-950/30 border-cyan-400 border-dashed"
                    : "bg-zinc-900/30 border-zinc-800/70"
                }`}
              >
                {/* Analog Mercury Thermometer Column (Visual Thermal State) */}
                <div className="flex flex-col items-center gap-1" title="Tube Thermal State">
                  <div className="w-3 h-36 bg-zinc-900 border border-zinc-700 rounded-full p-0.5 flex flex-col justify-end overflow-hidden">
                    <div
                      className="w-full rounded-full transition-all duration-300"
                      style={{
                        height: `${mercuryRatio * 100}%`,
                        backgroundColor:
                          activeTube.temperatureC >= 70
                            ? "#ef4444"
                            : activeTube.temperatureC >= 42
                            ? "#f59e0b"
                            : "#38bdf8",
                      }}
                    />
                  </div>
                  <span className="text-[9px] font-mono text-zinc-500">
                    {activeTube.temperatureC >= 80
                      ? "Hot"
                      : activeTube.temperatureC >= 45
                      ? "Warm"
                      : "Cool"}
                  </span>
                </div>

                {/* SVG Test Tube */}
                <div className="flex flex-col items-center">
                  <ChemicalTestTube
                    fillPercentage={activeVisuals.fillPercentage}
                    liquidColor={activeVisuals.liquidColor}
                    liquidOpacity={activeVisuals.liquidOpacity}
                    lowerLayerColor={activeVisuals.lowerLayerColor}
                    lowerLayerOpacity={activeVisuals.lowerLayerOpacity}
                    lowerLayerRatio={activeVisuals.lowerLayerRatio}
                    upperOilLayerColor={activeVisuals.upperOilLayerColor}
                    upperOilLayerOpacity={activeVisuals.upperOilLayerOpacity}
                    upperOilLayerRatio={activeVisuals.upperOilLayerRatio}
                    interfaceBand={activeVisuals.interfaceBand}
                    precipitateColor={activeVisuals.precipitateColor}
                    precipitateType={activeVisuals.precipitateType}
                    precipitateAmount={activeVisuals.precipitateAmount}
                    precipitateSettling={activeVisuals.precipitateSettling}
                    hasSilverMirror={activeVisuals.hasSilverMirror}
                    silverMirrorCoverage={activeVisuals.silverMirrorCoverage}
                    silverMirrorPatchy={activeVisuals.silverMirrorPatchy}
                    hasEffervescence={activeVisuals.hasEffervescence}
                    bubbleRate={6}
                    hasVapor={activeVisuals.hasVapor}
                    isHeating={activeTube.heatingSource !== "none"}
                    hasDrySolid={activeVisuals.hasDrySolid}
                    drySolidColor={activeVisuals.drySolidColor}
                    isShaking={activeTube.isShaking}
                    tubeLabel={`${activeTube.label} (${activeTube.totalVolumeMl.toFixed(1)} mL)`}
                    isSelected={true}
                  />
                  {activeTube.heatingSource === "water_bath" && (
                    <div className="mt-1 px-2.5 py-0.5 rounded-full bg-rose-950/70 border border-rose-500/60 text-[10px] font-mono text-rose-300 flex items-center gap-1">
                      <Waves className="w-3 h-3 animate-pulse" />
                      <span>In Boiling Water Bath</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Apparatus Operations */}
              <div className="flex-1 space-y-2.5 w-full max-w-xs">
                <div className="text-[11px] font-mono text-zinc-400 uppercase font-bold">
                  Apparatus Operations
                </div>

                {/* Water Bath Container (Clickable & Droppable) */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOverBath(true);
                  }}
                  onDragLeave={() => setIsDragOverBath(false)}
                  onDrop={handleWaterBathDrop}
                >
                  <button
                    type="button"
                    onClick={() => handleSetHeatingSource(activeTubeId, "water_bath")}
                    className={`w-full py-2 px-3 text-xs font-mono rounded-xl border transition flex items-center justify-between active:scale-95 ${
                      activeTube.heatingSource === "water_bath"
                        ? "bg-rose-600 border-rose-400 text-white shadow-lg shadow-rose-900/40"
                        : isDragOverBath
                        ? "bg-rose-950/50 border-rose-400 border-dashed text-rose-200"
                        : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Waves className="w-4 h-4 text-rose-300" />
                      <span>
                        {activeTube.heatingSource === "water_bath"
                          ? "Remove from Water Bath"
                          : "Boiling Water Bath"}
                      </span>
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-bold">
                      {activeTube.heatingSource === "water_bath" ? "HEATING" : "Off"}
                    </span>
                  </button>
                </div>

                {/* Direct Bunsen Burner Flame */}
                <button
                  type="button"
                  onClick={() => handleSetHeatingSource(activeTubeId, "burner")}
                  className={`w-full py-2 px-3 text-xs font-mono rounded-xl border transition flex items-center justify-between active:scale-95 ${
                    activeTube.heatingSource === "burner"
                      ? "bg-amber-600 border-amber-400 text-white shadow-lg shadow-amber-900/40"
                      : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-300" />
                    <span>
                      {activeTube.heatingSource === "burner"
                        ? "Remove from Burner Flame"
                        : "Bunsen Burner Flame"}
                    </span>
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-bold">
                    {activeTube.heatingSource === "burner" ? "FLAME ON" : "Off"}
                  </span>
                </button>

                {/* Cool Under Cold Tap Water */}
                <button
                  type="button"
                  onClick={() => handleColdWaterCool(activeTubeId)}
                  className="w-full py-1.5 px-3 bg-zinc-900 hover:bg-zinc-800 text-cyan-300 text-xs font-mono rounded-xl border border-zinc-700 flex items-center justify-center gap-1.5 transition active:scale-95"
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  <span>Cool Under Cold Water</span>
                </button>

                {/* Shake & Mix Tube */}
                <button
                  type="button"
                  onClick={() => handleShakeTube(activeTubeId)}
                  disabled={activeTube.isShaking}
                  className={`w-full py-2 px-3 text-xs font-mono rounded-xl border transition flex items-center justify-center gap-2 active:scale-95 ${
                    activeTube.isShaking
                      ? "bg-amber-600 text-white border-amber-500"
                      : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"
                  }`}
                >
                  <Activity className={`w-3.5 h-3.5 text-amber-400 ${activeTube.isShaking ? "animate-spin" : ""}`} />
                  <span>{activeTube.isShaking ? "Mixing..." : "Shake & Mix Tube"}</span>
                </button>

                {/* Transfer Portion Between Tubes */}
                {availableTransferTargets.length > 0 && activeTube.totalVolumeMl > 0.2 && (
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={handleTransferPortion}
                      className="flex-1 py-1.5 px-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-[11px] font-mono rounded-lg border border-zinc-700 flex items-center justify-center gap-1.5 transition active:scale-95"
                      title="Transfer ~45% of this tube's current contents into another tube"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Transfer Portion →</span>
                    </button>
                    <select
                      value={effectiveTransferTarget}
                      onChange={(e) => setTransferTargetId(Number(e.target.value))}
                      className="bg-zinc-900 border border-zinc-700 text-zinc-200 text-[11px] font-mono rounded-lg px-2 py-1.5 outline-none"
                    >
                      {availableTransferTargets.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Empty / Wash & Clean */}
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={handleEmptyTube}
                    className="py-1.5 px-2 bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-[11px] font-mono rounded-lg border border-zinc-800 flex items-center justify-center gap-1 transition"
                    title="Empty bulk contents without rinsing"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Empty</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleWashCleanTube}
                    className="py-1.5 px-2 bg-zinc-900/80 hover:bg-cyan-950/50 text-zinc-300 hover:text-cyan-300 text-[11px] font-mono rounded-lg border border-zinc-800 flex items-center justify-center gap-1 transition"
                    title="Wash and rinse thoroughly with distilled water"
                  >
                    <Droplet className="w-3 h-3 text-cyan-400" />
                    <span>Wash & Clean</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN: REAGENT RACK & OBSERVABLE PHENOMENA (5 cols) ── */}
        <div className="lg:col-span-5 space-y-4">
          {/* Complete School Reagent Rack (All 16 reagents, zero biomolecule-class hints) */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2 flex-wrap gap-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <Droplet className="w-4 h-4 text-cyan-400" />
                <span>Reagent Shelf</span>
              </span>

              {/* Dropwise vs Pour Toggle */}
              <div className="flex items-center gap-1 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setDispenseMode("drop")}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition ${
                    dispenseMode === "drop"
                      ? "bg-cyan-500 text-black font-bold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Dropwise
                </button>
                <button
                  type="button"
                  onClick={() => setDispenseMode("pour")}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono transition ${
                    dispenseMode === "pour"
                      ? "bg-cyan-500 text-black font-bold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Pour (~1–2 mL)
                </button>
              </div>
            </div>

            <p className="text-[11px] font-mono text-zinc-400 leading-relaxed">
              Click a reagent bottle or drag it onto any test tube to add {dispenseMode === "drop" ? "dropwise" : "a portion"}.
            </p>

            {/* Reagents Grid */}
            <div className="grid grid-cols-2 gap-2 max-h-96 overflow-y-auto pr-1">
              {BIOMOLECULE_REAGENTS.map((reagent) => {
                const count = activeTube.reagentCounts[reagent.id] || 0;
                return (
                  <button
                    key={reagent.id}
                    type="button"
                    draggable
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", `REAGENT:${reagent.id}`)
                    }
                    onClick={() => handleAddReagent(reagent.id, activeTubeId)}
                    className={`p-2.5 rounded-xl border text-left font-mono transition flex items-center gap-2.5 cursor-grab active:cursor-grabbing ${
                      count > 0
                        ? "bg-cyan-950/35 border-cyan-500/70 text-white shadow-sm"
                        : "bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full flex-shrink-0 border border-white/25"
                      style={{ backgroundColor: reagent.liquidColor }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-bold leading-snug break-words">
                        {reagent.label}
                      </div>
                      <div className="text-[9px] text-zinc-500 flex items-center justify-between mt-0.5">
                        <span>{reagent.form === "solid" ? "Solid" : "Liquid"}</span>
                        {count > 0 && (
                          <span className="px-1 rounded bg-cyan-500/20 text-cyan-300 font-bold">
                            ×{count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Observable Visual & Sensory Output Card (NO LABELS / NO INFERENCES) */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-2.5">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                <Eye className="w-4 h-4 text-cyan-400" />
                <span>Observable Phenomena ({activeTube.label})</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-500">NO LABELS</span>
            </div>

            <div className="min-h-20 p-3 bg-zinc-900/70 border border-zinc-800 rounded-xl font-mono text-xs text-zinc-300 leading-relaxed space-y-2">
              <div>{activeVisuals.observationText}</div>
              <div className="pt-1.5 border-t border-zinc-800/80 flex items-start gap-2 text-[11px] text-zinc-400">
                <Wind className="w-3.5 h-3.5 text-zinc-500 mt-0.5 flex-shrink-0" />
                <span>
                  <span className="font-semibold text-zinc-300">Odour: </span>
                  {activeVisuals.odourText}
                </span>
              </div>
            </div>
          </div>

          {/* Biomolecule Deduction & Answer Checker Box (Matches Salt Analysis) */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
              <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Verify Your Answer</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-500">
                Self-Check
              </span>
            </div>

            <p className="text-[11px] font-mono text-zinc-400">
              Type what you think the unknown biomolecule is to check if your deduction is right:
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCheckDeduction();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={deductionInput}
                onChange={(e) => {
                  setDeductionInput(e.target.value);
                  if (deductionResult.status !== "empty") {
                    setDeductionResult({ status: "empty", message: "" });
                  }
                }}
                placeholder="e.g. Glucose, Starch, Protein..."
                className="flex-1 bg-zinc-900 border border-zinc-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 outline-none transition"
              />
              <button
                type="submit"
                disabled={!deductionInput.trim()}
                className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition flex items-center gap-1.5 ${
                  deductionInput.trim()
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/30 active:scale-95"
                    : "bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed"
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>Check</span>
              </button>
            </form>

            {/* Feedback Banner */}
            {deductionResult.status !== "empty" && (
              <div
                className={`p-3 rounded-xl border text-xs font-mono transition-all flex items-start gap-2.5 ${
                  deductionResult.status === "correct"
                    ? "bg-emerald-950/50 border-emerald-500/60 text-emerald-200"
                    : "bg-rose-950/40 border-rose-500/60 text-rose-200"
                }`}
              >
                {deductionResult.status === "correct" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1 leading-relaxed">
                  {deductionResult.message}
                </div>
              </div>
            )}

            {/* Reveal Answer Option */}
            <div className="pt-1 flex items-center justify-between border-t border-zinc-800/60 text-[10px] font-mono">
              {!hasRevealedAnswer ? (
                <button
                  type="button"
                  onClick={() => setHasRevealedAnswer(true)}
                  className="text-zinc-500 hover:text-amber-400 underline transition"
                >
                  Stuck? Reveal unknown biomolecule identity
                </button>
              ) : (
                <div className="p-2.5 bg-zinc-900 border border-zinc-700 rounded-xl w-full text-zinc-300 space-y-1">
                  <div className="text-amber-400 font-bold flex items-center justify-between">
                    <span>
                      Unknown biomolecule:{" "}
                      <span className="text-white">
                        {BIOMOLECULE_DISPLAY_NAMES[sessionConfig.specimen.id]}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setHasRevealedAnswer(false)}
                      className="text-[9px] text-zinc-400 hover:text-zinc-200"
                    >
                      Hide
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── FREELY EDITABLE STUDENT OBSERVATION TABLE ────────────────── */}
      <ChemistryNotebookTable
        tableName="Biomolecule Identification — Observation & Inference Table"
        initialColumns={["Sl. No.", "Experiment", "Observation", "Inference"]}
        initialRows={5}
        hintText="Enter all tests, physical observations, and inferences manually. Nothing is pre-filled or verified automatically."
      />
    </div>
  );
}
