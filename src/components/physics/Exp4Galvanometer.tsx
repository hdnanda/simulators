"use client";

import React, { useMemo } from "react";
import CircuitWorkbench, { BinItem } from "./CircuitWorkbench";
import LabNotebookTable from "./LabNotebookTable";

interface Exp4Props {
  sessionSeed: number;
}

export default function Exp4Galvanometer({ sessionSeed }: Exp4Props) {
  const { trueGalvG, trueFigureOfMeritK, cellEmf, galvZeroErr } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 3333 + n) * 10000;
      return x - Math.floor(x);
    };
    const g = 72 + pseudo(1) * 22; // ~72 - 94 Ohm
    const k = 1.9e-5 + pseudo(2) * 0.6e-5; // ~1.9e-5 - 2.5e-5 A/div
    const emf = 1.50 + pseudo(3) * 0.04;
    const zErr = pseudo(4) > 0.6 ? (pseudo(5) > 0.5 ? 1 : -1) : 0;
    return {
      trueGalvG: Number(g.toFixed(1)),
      trueFigureOfMeritK: Number(k.toPrecision(3)),
      cellEmf: Number(emf.toFixed(2)),
      galvZeroErr: zErr,
    };
  }, [sessionSeed]);

  const partsBin: BinItem[] = [
    {
      type: "battery",
      name: `DC Source (${cellEmf.toFixed(2)} V)`,
      defaultState: { voltage: cellEmf },
    },
    {
      type: "key",
      name: "Main Key (K₁)",
      defaultState: { isOpen: true },
    },
    {
      type: "resistance_box",
      name: "High Resistance Box R (500–10000 Ω)",
      defaultState: { pulledPlugs: [2] }, // 2000 Ohm
    },
    {
      type: "galvanometer",
      name: "Galvanometer (0–30 Divisions)",
      defaultState: {
        isCenterZero: false,
        galvResistance: trueGalvG,
        galvFigureOfMerit: trueFigureOfMeritK,
      },
    },
    {
      type: "shunt_box",
      name: "Shunt Resistance Box S (5–100 Ω)",
      defaultState: { pulledPlugs: [4] }, // 50 Ohm
    },
    {
      type: "key",
      name: "Shunt Key (K₂)",
      defaultState: { isOpen: true },
    },
    // Plausible extras
    {
      type: "resistance_box",
      name: "Low Resistance Box (0.1–100 Ω)",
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
          Experiment 4: Resistance of Galvanometer by Half-Deflection & Figure of Merit
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Assemble the circuit on the workbench: connect cell, main key K₁, and high resistance box R in series with the galvanometer. Wire the shunt resistance box S in series with key K₂ in parallel across the galvanometer.
        </p>
      </div>

      {/* Circuit Assembly Workshop */}
      <CircuitWorkbench
        partsBin={partsBin}
        galvZeroError={galvZeroErr}
      />

      {/* Observation Table */}
      <LabNotebookTable
        tableName="Observations: Resistance of Galvanometer G and Figure of Merit k"
        initialColumns={[
          "Sl. No.",
          "High Resistance R (Ω)",
          "Deflection θ (div)",
          "Shunt Resistance S (Ω)",
          "Half-Deflection θ/2 (div)",
          "G = RS/(R−S) (Ω)",
          "k = E/[(R+G)θ] (A/div)",
        ]}
        initialRows={5}
      />
    </div>
  );
}
