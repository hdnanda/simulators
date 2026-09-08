"use client";

import React, { useMemo } from "react";
import CircuitWorkbench, { BinItem } from "./CircuitWorkbench";
import LabNotebookTable from "./LabNotebookTable";

interface Exp2Props {
  sessionSeed: number;
}

export default function Exp2MeterBridge({ sessionSeed }: Exp2Props) {
  const { trueUnknownX, galvZeroErr } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 7777 + n) * 10000;
      return x - Math.floor(x);
    };
    const xVal = 4.5 + pseudo(1) * 4.0;
    const gZero = pseudo(2) > 0.6 ? (pseudo(3) > 0.5 ? 1 : -1) : 0;
    return {
      trueUnknownX: Number(xVal.toFixed(2)),
      galvZeroErr: gZero,
    };
  }, [sessionSeed]);

  const partsBin: BinItem[] = [
    {
      type: "battery",
      name: "Leclanché Cell (1.5 V DC)",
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
      defaultState: { pulledPlugs: [3] }, // 5 Ohm
    },
    {
      type: "wire_specimen",
      name: "Unknown Resistor Coil (X)",
      defaultState: { resistance: trueUnknownX },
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
      type: "shunt_box",
      name: "High Resistance Box (500–10000 Ω)",
      isExtra: true,
    },
    {
      type: "key",
      name: "Spare Plug Key",
      defaultState: { isOpen: true },
      isExtra: true,
    },
  ];

  return (
    <div className="space-y-6 select-none">
      {/* Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-base font-bold text-white font-mono uppercase tracking-wide">
          Experiment 2: Resistance of a Resistor using Meter Bridge
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Assemble the Wheatstone bridge circuit on the workbench: connect cell, key, resistance box, unknown resistor X, galvanometer, and jockey to the meter bridge.
        </p>
      </div>

      {/* Circuit Assembly Workshop */}
      <CircuitWorkbench
        partsBin={partsBin}
        galvZeroError={galvZeroErr}
      />

      {/* Observation Table */}
      <LabNotebookTable
        tableName="Observations: Determination of Unknown Resistance X"
        initialColumns={[
          "Sl. No.",
          "Resistance from Box R (Ω)",
          "Balancing Length l (cm)",
          "Length (100 − l) (cm)",
          "Calculated Resistance X (Ω)",
        ]}
        initialRows={5}
      />
    </div>
  );
}
