"use client";

import React, { useState } from "react";
import { ExperimentId } from "@/types/physics";
import Exp1Resistivity from "./Exp1Resistivity";
import Exp2MeterBridge from "./Exp2MeterBridge";
import Exp3SeriesParallel from "./Exp3SeriesParallel";
import Exp4Galvanometer from "./Exp4Galvanometer";
import Exp5GalvanometerConversion from "./Exp5GalvanometerConversion";
import Exp7PNJunctionDiode from "./Exp7PNJunctionDiode";
import Exp8ConcaveMirror from "./Exp8ConcaveMirror";
import Exp9ConvexLens from "./Exp9ConvexLens";
import Exp10ConvexMirror from "./Exp10ConvexMirror";
import Exp11ConcaveLens from "./Exp11ConcaveLens";
import Exp12PrismDeviation from "./Exp12PrismDeviation";
import Exp13LiquidRefractiveIndex from "./Exp13LiquidRefractiveIndex";
import {
  Activity,
  Zap,
  GitBranch,
  Layers,
  Gauge,
  Cpu,
  RotateCcw,
  FlaskConical,
  Eye,
  Focus,
  CircleDot,
  Droplets,
  ScanSearch,
  Triangle,
} from "lucide-react";

interface ExperimentTab {
  id: ExperimentId;
  title: string;
  shortTitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tag: string;
  practicalLabel: string;
  section: "A" | "B" | "OPTICS";
}

const EXPERIMENTS: ExperimentTab[] = [
  {
    id: "exp1_resistivity",
    title: "1. Resistivity of a Wire via V–I Graph",
    shortTitle: "Resistivity (V–I Graph)",
    icon: Activity,
    tag: "Ohm's Law",
    practicalLabel: "Practical 1",
    section: "A",
  },
  {
    id: "exp2_meter_bridge",
    title: "2. Resistance of Resistor using Meter Bridge",
    shortTitle: "Meter Bridge (Unknown X)",
    icon: Zap,
    tag: "Wheatstone",
    practicalLabel: "Practical 2",
    section: "A",
  },
  {
    id: "exp3_series_parallel",
    title: "3. Verify Laws of Series & Parallel Combinations",
    shortTitle: "Series & Parallel Laws",
    icon: GitBranch,
    tag: "Combinations",
    practicalLabel: "Practical 3",
    section: "A",
  },
  {
    id: "exp4_galvanometer",
    title: "4. Galvanometer Resistance & Figure of Merit",
    shortTitle: "Galvanometer (Half-Defl.)",
    icon: Layers,
    tag: "Moving Coil",
    practicalLabel: "Practical 4",
    section: "A",
  },
  {
    id: "exp5_galvanometer_conversion",
    title: "5. Galvanometer Conversion",
    shortTitle: "Galvanometer Conversion",
    icon: Gauge,
    tag: "Voltmeter / Ammeter",
    practicalLabel: "Practical 5",
    section: "A",
  },
  {
    id: "exp7_pn_diode",
    title: "7. P–N Junction Diode",
    shortTitle: "P–N Junction Diode",
    icon: Cpu,
    tag: "I–V Characteristics",
    practicalLabel: "Practical 7",
    section: "B",
  },
  {
    id: "exp8_concave_mirror",
    title: "8. Concave Mirror (u–v Method)",
    shortTitle: "Concave Mirror (u–v)",
    icon: Eye,
    tag: "Reflection Bench",
    practicalLabel: "Optics 1",
    section: "OPTICS",
  },
  {
    id: "exp9_convex_lens",
    title: "9. Convex Lens (u–v Method)",
    shortTitle: "Convex Lens (u–v)",
    icon: Focus,
    tag: "Refraction Bench",
    practicalLabel: "Optics 2",
    section: "OPTICS",
  },
  {
    id: "exp10_convex_mirror",
    title: "10. Convex Mirror using Convex Lens",
    shortTitle: "Convex Mirror (Lens)",
    icon: CircleDot,
    tag: "Radius of Curv.",
    practicalLabel: "Optics 3",
    section: "OPTICS",
  },
  {
    id: "exp11_concave_lens",
    title: "11. Concave Lens using Convex Lens",
    shortTitle: "Concave Lens (Lens)",
    icon: ScanSearch,
    tag: "Virtual Object",
    practicalLabel: "Optics 4",
    section: "OPTICS",
  },
  {
    id: "exp12_prism_deviation",
    title: "12. Prism — Angle of Minimum Deviation",
    shortTitle: "Prism (Minimum Deviation)",
    icon: Triangle,
    tag: "Pin Sighting",
    practicalLabel: "Optics 5",
    section: "OPTICS",
  },
  {
    id: "exp13_liquid_refractive_index",
    title: "13. Liquid Refractive Index (Convex Lens)",
    shortTitle: "Liquid Refractive Index (Convex Lens)",
    icon: Droplets,
    tag: "Lens + Mirror + Spherometer",
    practicalLabel: "Optics 6",
    section: "OPTICS",
  },
];

export default function PhysicsLabApp() {
  const [activeExperiment, setActiveExperiment] = useState<ExperimentId>("exp1_resistivity");

  // Session seeds for each experiment (silently re-randomizes hidden imperfections)
  const [sessionSeeds, setSessionSeeds] = useState<Record<ExperimentId, number>>({
    exp1_resistivity: 101,
    exp2_meter_bridge: 202,
    exp3_series_parallel: 303,
    exp4_galvanometer: 404,
    exp5_galvanometer_conversion: 505,
    exp7_pn_diode: 707,
    exp8_concave_mirror: 808,
    exp9_convex_lens: 909,
    exp10_convex_mirror: 1010,
    exp11_concave_lens: 1111,
    exp12_prism_deviation: 1212,
    exp13_liquid_refractive_index: 1313,
  });

  const handleResetActiveApparatus = () => {
    setSessionSeeds((prev) => ({
      ...prev,
      [activeExperiment]: Math.floor(Math.random() * 100000) + 1,
    }));
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-black text-zinc-100 selection:bg-amber-500/30 selection:text-white font-sans">
      {/* ── LEFT SIDEBAR (Desktop) / TOP TABS (Mobile) ────────────────── */}
      <aside className="w-full lg:w-72 xl:w-80 bg-zinc-950 border-b lg:border-b-0 lg:border-r border-zinc-800 flex-shrink-0 flex flex-col justify-between p-4 lg:p-5 lg:h-screen lg:sticky lg:top-0 lg:overflow-y-auto">
        <div className="space-y-6">
          {/* App Branding */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.3)] border border-amber-300/40">
              <FlaskConical className="w-5 h-5 text-black" />
            </div>
            <div>
              <h1 className="font-mono text-sm font-bold tracking-tight text-white uppercase flex items-center gap-2">
                <span>Physics Lab</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                  EXAM MODE
                </span>
              </h1>
              <p className="font-mono text-[10px] text-zinc-400 tracking-wider uppercase">
                CBSE / ISC Class 12 Simulator
              </p>
            </div>
          </div>

          {/* Experiment Navigation Tabs */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono uppercase text-zinc-500 font-bold px-2 mb-2">
              Section A • Electricity Practicals
            </div>
            {EXPERIMENTS.filter((e) => e.section === "A").map((exp) => {
              const Icon = exp.icon;
              const isActive = activeExperiment === exp.id;
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => setActiveExperiment(exp.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all duration-150 flex items-center gap-3 ${
                    isActive
                      ? "bg-amber-500/10 border-amber-500 text-white shadow-[0_0_15px_rgba(245,158,11,0.15)] scale-[1.01]"
                      : "bg-zinc-900/40 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      isActive
                        ? "bg-amber-500 text-black shadow-md"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate leading-tight">
                      {exp.shortTitle}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 mt-0.5 flex items-center gap-1.5">
                      <span>{exp.practicalLabel}</span>
                      <span>•</span>
                      <span className="text-amber-400/80">{exp.tag}</span>
                    </div>
                  </div>
                </button>
              );
            })}

            <div className="text-[10px] font-mono uppercase text-zinc-500 font-bold px-2 pt-3 pb-1">
              Section B • Semiconductor Devices
            </div>
            {EXPERIMENTS.filter((e) => e.section === "B").map((exp) => {
              const Icon = exp.icon;
              const isActive = activeExperiment === exp.id;
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => setActiveExperiment(exp.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all duration-150 flex items-center gap-3 ${
                    isActive
                      ? "bg-amber-500/10 border-amber-500 text-white shadow-[0_0_15px_rgba(245,158,11,0.15)] scale-[1.01]"
                      : "bg-zinc-900/40 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      isActive
                        ? "bg-amber-500 text-black shadow-md"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate leading-tight">
                      {exp.shortTitle}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 mt-0.5 flex items-center gap-1.5">
                      <span>{exp.practicalLabel}</span>
                      <span>•</span>
                      <span className="text-amber-400/80">{exp.tag}</span>
                    </div>
                  </div>
                </button>
              );
            })}

            <div className="text-[10px] font-mono uppercase text-zinc-500 font-bold px-2 pt-3 pb-1">
              Section B • Ray Optics (Optical Bench)
            </div>
            {EXPERIMENTS.filter((e) => e.section === "OPTICS").map((exp) => {
              const Icon = exp.icon;
              const isActive = activeExperiment === exp.id;
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => setActiveExperiment(exp.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all duration-150 flex items-center gap-3 ${
                    isActive
                      ? "bg-amber-500/10 border-amber-500 text-white shadow-[0_0_15px_rgba(245,158,11,0.15)] scale-[1.01]"
                      : "bg-zinc-900/40 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      isActive
                        ? "bg-amber-500 text-black shadow-md"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate leading-tight">
                      {exp.shortTitle}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 mt-0.5 flex items-center gap-1.5">
                      <span>{exp.practicalLabel}</span>
                      <span>•</span>
                      <span className="text-amber-400/80">{exp.tag}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Exam Environment Notice */}
          <div className="p-3 bg-zinc-900/50 border border-zinc-800/80 rounded-xl space-y-1 text-xs font-mono text-zinc-400">
            <div className="text-zinc-300 font-bold">Exam Conditions Mode:</div>
            <p className="text-[11px] leading-relaxed text-zinc-500">
              No digital readouts, auto-calculations, or assistance layer. Read meters visually from physical dials and record data in your observation sheet.
            </p>
          </div>
        </div>

        {/* Footer controls: Silent Re-randomize / Reset */}
        <div className="pt-4 border-t border-zinc-800/80 space-y-2 mt-4 lg:mt-0">
          <button
            type="button"
            onClick={handleResetActiveApparatus}
            className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono font-semibold rounded-lg transition flex items-center justify-center gap-2 border border-zinc-700"
            title="Re-randomizes hidden apparatus values without disclosing changes"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Reset Apparatus (New Trial)</span>
          </button>
          <div className="text-[10px] font-mono text-center text-zinc-500">
            Optimized for Laptop Display
          </div>
        </div>
      </aside>

      {/* ── MAIN WORKSPACE CONTENT ───────────────────────────────────── */}
      <main className="flex-1 min-w-0 p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
        {activeExperiment === "exp1_resistivity" && (
          <Exp1Resistivity sessionSeed={sessionSeeds.exp1_resistivity} />
        )}

        {activeExperiment === "exp2_meter_bridge" && (
          <Exp2MeterBridge sessionSeed={sessionSeeds.exp2_meter_bridge} />
        )}

        {activeExperiment === "exp3_series_parallel" && (
          <Exp3SeriesParallel sessionSeed={sessionSeeds.exp3_series_parallel} />
        )}

        {activeExperiment === "exp4_galvanometer" && (
          <Exp4Galvanometer sessionSeed={sessionSeeds.exp4_galvanometer} />
        )}

        {activeExperiment === "exp5_galvanometer_conversion" && (
          <Exp5GalvanometerConversion sessionSeed={sessionSeeds.exp5_galvanometer_conversion} />
        )}

        {activeExperiment === "exp7_pn_diode" && (
          <Exp7PNJunctionDiode sessionSeed={sessionSeeds.exp7_pn_diode} />
        )}

        {activeExperiment === "exp8_concave_mirror" && (
          <Exp8ConcaveMirror sessionSeed={sessionSeeds.exp8_concave_mirror} />
        )}

        {activeExperiment === "exp9_convex_lens" && (
          <Exp9ConvexLens sessionSeed={sessionSeeds.exp9_convex_lens} />
        )}

        {activeExperiment === "exp10_convex_mirror" && (
          <Exp10ConvexMirror sessionSeed={sessionSeeds.exp10_convex_mirror} />
        )}

        {activeExperiment === "exp11_concave_lens" && (
          <Exp11ConcaveLens sessionSeed={sessionSeeds.exp11_concave_lens} />
        )}

        {activeExperiment === "exp12_prism_deviation" && (
          <Exp12PrismDeviation sessionSeed={sessionSeeds.exp12_prism_deviation} />
        )}

        {activeExperiment === "exp13_liquid_refractive_index" && (
          <Exp13LiquidRefractiveIndex sessionSeed={sessionSeeds.exp13_liquid_refractive_index} />
        )}
      </main>
    </div>
  );
}
