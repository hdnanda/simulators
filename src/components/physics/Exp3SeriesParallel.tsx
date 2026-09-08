"use client";

import React, { useMemo } from "react";
import CircuitWorkbench, { BinItem } from "./CircuitWorkbench";
import LabNotebookTable from "./LabNotebookTable";

interface Exp3Props {
  sessionSeed: number;
}

export default function Exp3SeriesParallel({ sessionSeed }: Exp3Props) {
  const { trueR1, trueR2, galvZeroErr } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 5555 + n) * 10000;
      return x - Math.floor(x);
    };
    const r1 = 3.6 + pseudo(1) * 2.4;
    const r2 = 5.8 + pseudo(2) * 2.8;
    const gZero = pseudo(3) > 0.6 ? (pseudo(4) > 0.5 ? 1 : -1) : 0;
    return {
      trueR1: Number(r1.toFixed(2)),
      trueR2: Number(r2.toFixed(2)),
      galvZeroErr: gZero,
    };
  }, [sessionSeed]);

  const partsBin: BinItem[] = [
    {
      type: "battery",
      name: "DC Cell (1.5 V)",
      defaultState: { voltage: 1.5 },
    },
    {
      type: "key",
      name: "One-Way Plug Key",
      defaultState: { isOpen: true },
    },
    {
      type: "meter_bridge",
      name: "1-Meter Bridge (100.0 cm Wire)",
      defaultState: { jockeyPosition: 50.0 },
    },
    {
      type: "resistance_box",
      name: "Resistance Box (0.1–100 Ω)",
      defaultState: { pulledPlugs: [3] },
    },
    {
      type: "wire_specimen",
      name: "Resistor Coil 1 (R₁)",
      defaultState: { resistance: trueR1 },
    },
    {
      type: "wire_specimen",
      name: "Resistor Coil 2 (R₂)",
      defaultState: { resistance: trueR2 },
    },
    {
      type: "galvanometer",
      name: "Galvanometer (30–0–30 Div)",
      defaultState: { isCenterZero: true, galvResistance: 80 },
    },
    {
      type: "jockey",
      name: "Brass Pencil Jockey Probe",
    },
    // Plausible extras
    {
      type: "voltmeter",
      name: "Voltmeter (0–3.0 V)",
      isExtra: true,
    },
    {
      type: "rheostat",
      name: "Rheostat (30 Ω)",
      isExtra: true,
    },
  ];

  return (
    <div className="space-y-6 select-none">
      {/* Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-base font-bold text-white font-mono uppercase tracking-wide">
          Experiment 3: Verify Laws of Series & Parallel Combinations
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Assemble the meter bridge apparatus to determine the individual resistances R₁ and R₂, then physically wire them in series and parallel to verify the laws of combination.
        </p>
      </div>

      {/* Circuit Assembly Workshop */}
      <CircuitWorkbench
        partsBin={partsBin}
        galvZeroError={galvZeroErr}
      />

      {/* Observation Table */}
      <LabNotebookTable
        tableName="Observations: R₁, R₂, Series and Parallel Combinations"
        initialColumns={[
          "Sl. No.",
          "Coil Configuration",
          "Resistance Box R (Ω)",
          "Balance Length l (cm)",
          "Length (100 − l) (cm)",
          "Calculated Resistance (Ω)",
        ]}
        initialRows={6}
      />
    </div>
  );
}
