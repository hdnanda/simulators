"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
import {
  FULL_LIQUID_DROPS,
  LiquidApparatusState,
  createSeededLiquidSpecimen,
  solveLiquidSightingProjection,
} from "@/lib/liquidLensEngine";
import LiquidOpticalApparatus from "./LiquidOpticalApparatus";
import LiquidSightingView from "./LiquidSightingView";
import SpherometerWorkbench from "./SpherometerWorkbench";
import LabNotebookTable from "./LabNotebookTable";

interface Exp13LiquidRefractiveIndexProps {
  sessionSeed: number;
}

const INITIAL_APPARATUS_STATE: LiquidApparatusState = {
  mirrorMounted: false,
  lensMounted: false,
  standMounted: false,
  liquidDrops: 0,
  needleHeightCm: 29.4,
  needleTipXCm: 0.45,
  needleTipZCm: 0.35,
  clampLocked: false,
};

export default function Exp13LiquidRefractiveIndex({
  sessionSeed,
}: Exp13LiquidRefractiveIndexProps) {
  const fullscreenRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const specimen = useMemo(
    () => createSeededLiquidSpecimen(sessionSeed),
    [sessionSeed]
  );

  const [apparatus, setApparatus] = useState<LiquidApparatusState>(
    INITIAL_APPARATUS_STATE
  );
  const [eyeShiftZCm, setEyeShiftZCm] = useState<number>(0);
  const [eyeShiftXCm, setEyeShiftXCm] = useState<number>(0);

  // Reset bench when starting a fresh specimen trial (sessionSeed changes)
  useEffect(() => {
    const pseudoOffset = ((Math.abs(sessionSeed * 17) % 9) - 4) * 0.6;
    setApparatus({
      ...INITIAL_APPARATUS_STATE,
      needleHeightCm: Number((28.8 + pseudoOffset).toFixed(2)),
    });
    setEyeShiftZCm(0);
    setEyeShiftXCm(0);
  }, [sessionSeed]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = async () => {
    if (!fullscreenRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await fullscreenRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if blocked by browser policy
    }
  };

  const handleUpdateApparatus = (patch: Partial<LiquidApparatusState>) => {
    setApparatus((prev) => ({ ...prev, ...patch }));
  };

  const handleResetBench = () => {
    const pseudoOffset = ((Math.abs(sessionSeed * 17) % 9) - 4) * 0.6;
    setApparatus({
      ...INITIAL_APPARATUS_STATE,
      needleHeightCm: Number((28.8 + pseudoOffset).toFixed(2)),
    });
    setEyeShiftZCm(0);
    setEyeShiftXCm(0);
  };

  const projection = useMemo(
    () =>
      solveLiquidSightingProjection(
        specimen,
        apparatus,
        eyeShiftZCm,
        eyeShiftXCm
      ),
    [specimen, apparatus, eyeShiftZCm, eyeShiftXCm]
  );

  const liquidFillFraction = Math.min(
    1,
    Math.max(0, apparatus.liquidDrops / FULL_LIQUID_DROPS)
  );

  return (
    <div className="space-y-6 select-none">
      {/* 1. Experiment Title Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white font-mono uppercase tracking-wide">
            Experiment 13: Liquid Refractive Index (Convex Lens &amp; Plane Mirror)
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Determine the refractive index of the given transparent liquid using a convex lens on a plane mirror, half-metre scale, optical needle parallax, and a spherometer.
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetBench}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase tracking-wider rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Bench
        </button>
      </div>

      {/* 2. Integrated Vertical Optical Apparatus + Overhead Sighting + Spherometer Workspace */}
      <div
        ref={fullscreenRef}
        className={`flex flex-col gap-4 ${
          isFullscreen
            ? "fixed inset-0 z-50 bg-zinc-950 p-3 md:p-4 overflow-y-auto"
            : ""
        }`}
      >
        {/* Top Workspace Control Bar (Fullscreen toggle + neutral apparatus badge) */}
        <div className="flex items-center justify-between bg-[#0f1116] border border-zinc-800 rounded-lg px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-semibold">
              Vertical Optical Workbench
            </span>
            <span className="text-[10px] font-mono text-zinc-500">
              • Manual Scale &amp; Overhead Parallax
            </span>
          </div>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition-colors"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-amber-400" />
                Exit Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
                Fullscreen
              </>
            )}
          </button>
        </div>

        {/* Two-column Workbench Grid on Desktop: Left = Vertical Apparatus, Right = Sighting + Spherometer */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-7">
            <LiquidOpticalApparatus
              specimen={specimen}
              state={apparatus}
              onUpdateState={handleUpdateApparatus}
            />
          </div>

          <div className="xl:col-span-5 flex flex-col gap-4">
            <LiquidSightingView
              projection={projection}
              mirrorMounted={apparatus.mirrorMounted}
              lensMounted={apparatus.lensMounted}
              standMounted={apparatus.standMounted}
              liquidFillFraction={liquidFillFraction}
              eyeShiftZCm={eyeShiftZCm}
              onEyeShiftZChange={setEyeShiftZCm}
              eyeShiftXCm={eyeShiftXCm}
              onEyeShiftXChange={setEyeShiftXCm}
              compact={isFullscreen}
            />

            <SpherometerWorkbench
              specimen={specimen}
              sessionSeed={sessionSeed}
            />
          </div>
        </div>
      </div>

      {/* 3. Editable Observation Tables (No Graph Paper Required) */}
      <div className="space-y-4">
        <LabNotebookTable
          key={`exp13-optical-table-${sessionSeed}`}
          tableName="Table A: Focal Length Observations (Dry Lens f & Lens + Liquid Combination F)"
          initialColumns={[
            "S. No.",
            "Condition (Dry / With Liquid)",
            "Needle to Upper Lens Surface y1 (cm)",
            "Needle to Mirror / Lower Lens y2 (cm)",
            "Mean Distance (cm)",
          ]}
          initialRows={6}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8">
            <LabNotebookTable
              key={`exp13-sphero-table-${sessionSeed}`}
              tableName="Table B: Spherometer Sagitta Readings (Least Count = 0.01 mm)"
              initialColumns={[
                "S. No.",
                "Surface (Plane Glass Slab / Convex Lens)",
                "Pitch Scale Reading (mm)",
                "Circular Scale Reading (div)",
                "Total Observed Reading (mm)",
              ]}
              initialRows={4}
            />
          </div>
          <div className="lg:col-span-4">
            <LabNotebookTable
              key={`exp13-leg-table-${sessionSeed}`}
              tableName="Spherometer Leg Spacing (l)"
              initialColumns={[
                "Side",
                "Distance Measured (cm)",
              ]}
              initialRows={3}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
