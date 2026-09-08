"use client";

import React, { useMemo } from "react";
import CircuitWorkbench, { BinItem } from "./CircuitWorkbench";
import ManualGraphCanvas from "./ManualGraphCanvas";
import LabNotebookTable from "./LabNotebookTable";

interface Exp1Props {
  sessionSeed: number;
}

export default function Exp1Resistivity({ sessionSeed }: Exp1Props) {
  // Hidden session randomized values (never revealed to the student)
  const { rNichrome, rConstantan, rCopper, aZeroErr, vZeroErr, sgZeroErr } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 9999 + n) * 10000;
      return x - Math.floor(x);
    };
    const varFactor = 1 + (pseudo(1) * 0.06 - 0.03); // +/- 3%
    const rNic = 5.2 * varFactor;
    const rCon = 3.8 * varFactor;
    const rCop = 0.25 * varFactor;

    const hasAErr = pseudo(2) > 0.5;
    const aErr = hasAErr ? (pseudo(3) > 0.5 ? 0.01 : -0.01) : 0.0;
    const hasVErr = pseudo(4) > 0.5;
    const vErr = hasVErr ? (pseudo(5) > 0.5 ? 0.02 : -0.01) : 0.0;
    const sgErr = pseudo(6) > 0.5 ? 0.02 : -0.01;

    return {
      rNichrome: Number(rNic.toFixed(2)),
      rConstantan: Number(rCon.toFixed(2)),
      rCopper: Number(rCop.toFixed(2)),
      aZeroErr: aErr,
      vZeroErr: vErr,
      sgZeroErr: sgErr,
    };
  }, [sessionSeed]);

  // Parts Bin for Experiment 1
  const partsBin: BinItem[] = [
    {
      type: "battery",
      name: "DC Power Supply (3.0 V)",
      defaultState: { voltage: 3.0 },
    },
    {
      type: "key",
      name: "One-Way Plug Key",
      defaultState: { isOpen: true },
    },
    {
      type: "rheostat",
      name: "Rheostat (30 Ω Current Control)",
      defaultState: { rheostatPosition: 40 },
    },
    {
      type: "ammeter",
      name: "Ammeter (0–1.5 A, LC: 0.01 A)",
    },
    {
      type: "voltmeter",
      name: "Voltmeter (0–3.0 V, LC: 0.01 V)",
    },
    {
      type: "wire_specimen",
      name: "Test Wire A (Nichrome, 75.0 cm)",
      defaultState: { resistance: rNichrome, wireLengthCm: 75.0, wireDiameterMm: 0.44 },
    },
    {
      type: "wire_specimen",
      name: "Test Wire B (Constantan, 80.0 cm)",
      defaultState: { resistance: rConstantan, wireLengthCm: 80.0, wireDiameterMm: 0.48 },
    },
    {
      type: "screw_gauge",
      name: "Micrometer Screw Gauge (0.01 mm)",
    },
    // Plausible extra distractors
    {
      type: "ammeter",
      name: "Extra Ammeter (0–3.0 A Range)",
      isExtra: true,
    },
    {
      type: "wire_specimen",
      name: "Heavy Copper Lead (Low Resistance)",
      defaultState: { resistance: rCopper, wireLengthCm: 50.0, wireDiameterMm: 1.2 },
      isExtra: true,
    },
  ];

  const [tableData, setTableData] = React.useState<{
    columns: string[];
    rows: string[][];
  }>({
    columns: [
      "Sl. No.",
      "Ammeter Reading I (A)",
      "Voltmeter Reading V (V)",
      "Screw Gauge MSR (mm)",
      "Screw Gauge CSR (div)",
    ],
    rows: [],
  });

  return (
    <div className="space-y-6 select-none">
      {/* Experiment Banner */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-base font-bold text-white font-mono uppercase tracking-wide">
          Experiment 1: Resistivity of a Wire via V–I Graph
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Assemble the circuit on the workbench below: battery, key, rheostat, ammeter, voltmeter, and test wire. Measure wire diameter with screw gauge. Plot V vs I manually on graph paper or use the auto-plot option.
        </p>
      </div>

      {/* PART 1: Circuit Assembly Workshop */}
      <CircuitWorkbench
        partsBin={partsBin}
        wireDiameterMm={0.44}
        screwGaugeZeroError={sgZeroErr}
        meterZeroErrorA={aZeroErr}
        meterZeroErrorV={vZeroErr}
      />

      {/* Observation Table */}
      <LabNotebookTable
        tableName="Observations: Potential Difference (V) vs Current (I)"
        initialColumns={tableData.columns}
        initialRows={6}
        onDataChange={(cols, rws) => setTableData({ columns: cols, rows: rws })}
      />

      {/* PART 2: Millimeter Graph Sheet with Auto-Plotting Option */}
      <ManualGraphCanvas tableData={tableData} />
    </div>
  );
}
