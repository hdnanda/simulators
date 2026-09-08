"use client";

import React from "react";
import { Calculator, BookOpen } from "lucide-react";
import { ExperimentId } from "@/types/physics";

interface FormulaBoxProps {
  experimentId: ExperimentId;
}

export default function FormulaBox({ experimentId }: FormulaBoxProps) {
  return (
    <div className="bg-zinc-900/90 border border-amber-500/30 rounded-xl p-3 shadow-md">
      <div className="flex items-center gap-2 mb-2">
        <Calculator className="w-4 h-4 text-amber-400" />
        <span className="text-xs font-mono font-bold uppercase tracking-wide text-amber-400">
          Governing Physics Formulas
        </span>
      </div>

      <div className="text-xs font-mono space-y-2 text-zinc-300">
        {experimentId === "exp1_resistivity" && (
          <>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">1. Ohm's Law (Slope of V vs I):</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">R = ΔV / ΔI = Slope</div>
              <span className="text-[11px] text-zinc-500">Resistance R is the gradient of the straight best-fit line.</span>
            </div>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">2. Specific Resistance (Resistivity ρ):</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">ρ = (R · A) / L = (R · π · r²) / L</div>
              <span className="text-[11px] text-zinc-500">
                Where r = wire radius = D/2 (m), L = wire length (m), unit: Ω·m.
              </span>
            </div>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">3. Screw Gauge Wire Diameter:</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">D = [MSR + (CSR × LC)] − (± Zero Error)</div>
              <span className="text-[11px] text-zinc-500">LC = Pitch / 100 = 0.01 mm.</span>
            </div>
          </>
        )}

        {experimentId === "exp2_meter_bridge" && (
          <>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">1. Wheatstone Bridge Principle:</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">X / R = l / (100 − l)</div>
              <span className="text-[11px] text-zinc-500">When bridge is balanced, Galvanometer current Ig = 0.</span>
            </div>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">2. Unknown Resistance X:</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">X = R · [l / (100 − l)]</div>
              <span className="text-[11px] text-zinc-500">
                Where l is balance length (cm) from 0 cm end, R is known resistance box value.
              </span>
            </div>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">3. Optional End Correction:</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">X = R · [(l + α) / (100 − l + β)]</div>
              <span className="text-[11px] text-zinc-500">α and β are end resistances expressed in cm of bridge wire.</span>
            </div>
          </>
        )}

        {experimentId === "exp3_series_parallel" && (
          <>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">1. Law of Series Combination:</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">R_series (Theoretical) = R₁ + R₂</div>
              <span className="text-[11px] text-zinc-500">Experimental: R_s = R · [l_s / (100 − l_s)].</span>
            </div>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">2. Law of Parallel Combination:</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">R_parallel (Theoretical) = (R₁ · R₂) / (R₁ + R₂)</div>
              <span className="text-[11px] text-zinc-500">Experimental: R_p = R · [l_p / (100 − l_p)].</span>
            </div>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">3. Percentage Discrepancy / Error:</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">% Error = (|R_experimental − R_theoretical| / R_theoretical) × 100%</div>
            </div>
          </>
        )}

        {experimentId === "exp4_galvanometer" && (
          <>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">1. Galvanometer Resistance G (Half-Deflection):</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">G = (R · S) / (R − S)</div>
              <span className="text-[11px] text-zinc-500">
                Where R = High series resistance, S = Shunt resistance giving θ/2 deflection. Since R ≫ S, G ≈ S.
              </span>
            </div>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">2. Figure of Merit (k):</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">k = E / [(R + G) · θ]</div>
              <span className="text-[11px] text-zinc-500">
                Current needed for 1-division deflection (unit: Ampere/division). E = Cell EMF.
              </span>
            </div>
            <div className="p-2 bg-zinc-950 rounded border border-zinc-800">
              <span className="text-zinc-400">3. Current Sensitivity:</span>
              <div className="text-amber-300 font-bold text-sm my-0.5">S_i = 1 / k = θ / I  (div/A)</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
