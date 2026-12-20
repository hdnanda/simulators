"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  OpticalPin,
  PrismSpec,
  solvePrismSighting,
  Vec2,
} from "@/lib/prismEngine";
import PrismDrawingBoard from "./PrismDrawingBoard";
import PrismSightingView from "./PrismSightingView";
import LabNotebookTable from "./LabNotebookTable";
import ManualGraphCanvas from "./ManualGraphCanvas";

interface Exp12PrismDeviationProps {
  sessionSeed: number;
}

export default function Exp12PrismDeviation({ sessionSeed }: Exp12PrismDeviationProps) {
  const fullscreenRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Silent specimen randomization (refractive index between 1.48 and 1.55, never exposed to student)
  const initialPrism: PrismSpec = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 5381 + n) * 10000;
      return x - Math.floor(x);
    };
    const refractiveIndex = Number((1.48 + pseudo(1) * 0.07).toFixed(4));
    return {
      x: 7.5,
      y: 9.0,
      angleDeg: 0,
      sideLengthCm: 4.2,
      apexAngleDeg: 60,
      refractiveIndex,
      mounted: true,
    };
  }, [sessionSeed]);

  const [prism, setPrism] = useState<PrismSpec>(initialPrism);
  const [pins, setPins] = useState<OpticalPin[]>([]);
  const [eyeBase, setEyeBase] = useState<Vec2>({ x: 14.0, y: 11.2 });
  const [sightAngleDeg, setSightAngleDeg] = useState<number>(-162);
  const [eyeLateralOffsetCm, setEyeLateralOffsetCm] = useState<number>(0);

  // Reset apparatus state only when a new specimen trial (`sessionSeed`) starts
  useEffect(() => {
    setPrism(initialPrism);
    setPins([]);
    setEyeBase({ x: 14.0, y: 11.2 });
    setSightAngleDeg(-162);
    setEyeLateralOffsetCm(0);
  }, [initialPrism, sessionSeed]);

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
      // ignore if blocked
    }
  };

  const handleUpdatePrism = (patch: Partial<PrismSpec>) => {
    setPrism((prev) => ({ ...prev, ...patch }));
  };

  const sightingResult = useMemo(
    () => solvePrismSighting(prism, pins, eyeBase, sightAngleDeg, eyeLateralOffsetCm),
    [prism, pins, eyeBase, sightAngleDeg, eyeLateralOffsetCm]
  );

  return (
    <div className="space-y-6 select-none">
      {/* 1. Experiment Title Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-base font-bold text-white font-mono uppercase tracking-wide">
          Experiment 12: Glass Prism — Angle of Minimum Deviation (Optical Pin Method)
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Determine the angle of minimum deviation for a glass prism by manually tracing rays with optical pins, ruler, and protractor on white drawing paper, and plotting the manual i–D curve.
        </p>
      </div>

      {/* 2. Integrated Drafting Board + Eye-Level Optical Sighting Workspace */}
      <div
        ref={fullscreenRef}
        className={`flex flex-col gap-3 ${
          isFullscreen ? "fixed inset-0 z-50 bg-zinc-950 p-3 md:p-4 overflow-y-auto" : ""
        }`}
      >
        <PrismDrawingBoard
          key={`prism-board-${sessionSeed}`}
          prism={prism}
          onUpdatePrism={handleUpdatePrism}
          pins={pins}
          onChangePins={setPins}
          eyeBase={eyeBase}
          onChangeEyeBase={setEyeBase}
          sightAngleDeg={sightAngleDeg}
          onChangeSightAngleDeg={setSightAngleDeg}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />

        <PrismSightingView
          sighting={sightingResult}
          eyeLateralOffsetCm={eyeLateralOffsetCm}
          onEyeLateralOffsetChange={setEyeLateralOffsetCm}
          sightAngleDeg={sightAngleDeg}
          onSightAngleChange={setSightAngleDeg}
          prismMounted={prism.mounted}
          compact={isFullscreen}
        />
      </div>

      {/* 3. Manual Observation Table */}
      <LabNotebookTable
        key={`exp12-table-${sessionSeed}`}
        tableName="Glass Prism (i–D) Observations"
        initialColumns={[
          "S. No.",
          "Angle of Incidence i (°)",
          "Angle of Emergence e (°)",
          "Angle of Deviation D (°)",
        ]}
        initialRows={7}
      />

      {/* 4. Manual Graph-Paper Workspace (No auto-plotting or curve fitting) */}
      <ManualGraphCanvas
        key={`exp12-graph-${sessionSeed}`}
        allowAutoPlot={false}
        defaultAxisMode="q1"
        defaultOrigin={{ x: 80, y: 550 }}
        defaultXTitle="Angle of Incidence i (°)"
        defaultYTitle="Angle of Deviation D (°)"
        defaultXScale="5°"
        defaultYScale="5°"
      />
    </div>
  );
}
