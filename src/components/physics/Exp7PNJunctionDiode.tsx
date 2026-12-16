"use client";

import React, { useMemo, useState } from "react";
import DiodeCharacteristicApparatus, {
  ApparatusModelConfig,
} from "./DiodeCharacteristicApparatus";
import LabNotebookTable from "./LabNotebookTable";
import ManualGraphCanvas from "./ManualGraphCanvas";

interface Exp7Props {
  sessionSeed: number;
}

type SheetTab = "forward" | "reverse";

export default function Exp7PNJunctionDiode({ sessionSeed }: Exp7Props) {
  const [activeSheet, setActiveSheet] = useState<SheetTab>("forward");
  const [activeGraph, setActiveGraph] = useState<SheetTab>("forward");

  // Randomized per-trial specimen & consistent zero-error parameters (stable for the whole trial)
  const modelConfig: ApparatusModelConfig = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 8191 + n) * 10000;
      return x - Math.floor(x);
    };

    const baseIs = 1.8e-8 + pseudo(1) * 1.0e-8;
    const baseN = 1.86 + pseudo(2) * 0.14;
    const baseRs = 2.6 + pseudo(3) * 1.2;
    // Reverse leakage (~700 kOhm to 1.05 MOhm -> ~15-28 uA at 20 V on 100 uA range)
    const baseRleak = 7.0e5 + pseudo(4) * 3.5e5;
    // Soft breakdown knee inside 0-30 V supply capability (22.0 V to 25.5 V)
    const baseVbr = 22.0 + pseudo(5) * 3.5;

    // Independent matched test branches with tiny physical specimen tolerance (+/- 2%)
    const matchDelta = 0.98 + pseudo(6) * 0.04;

    // Optional small consistent meter zero offset (0 or +/- 0.01 of full scale arc = +/- 0.5 div)
    const amZero = pseudo(7) > 0.55 ? (pseudo(8) > 0.5 ? 0.01 : -0.01) : 0;
    const vmZero = pseudo(9) > 0.55 ? (pseudo(10) > 0.5 ? 0.01 : -0.01) : 0;

    return {
      diodeFwdParams: {
        Is: Number(baseIs.toExponential(3)),
        n: Number(baseN.toFixed(3)),
        Vt: 0.02585,
        Rs: Number(baseRs.toFixed(2)),
        Rleak: Math.round(baseRleak),
        Vbr: Number(baseVbr.toFixed(1)),
        Ibr: 1.5e-6,
        VbrSlope: 1.15,
      },
      diodeRevParams: {
        Is: Number((baseIs * matchDelta).toExponential(3)),
        n: Number((baseN * (2 - matchDelta) * 0.5 + baseN * 0.5).toFixed(3)),
        Vt: 0.02585,
        Rs: Number((baseRs * matchDelta).toFixed(2)),
        Rleak: Math.round(baseRleak / matchDelta),
        Vbr: Number((baseVbr + (pseudo(11) - 0.5) * 1.4).toFixed(1)),
        Ibr: 1.5e-6,
        VbrSlope: 1.15,
      },
      // Internal equivalent resistances suited for 0-1 V forward (15 mA max) & 0-30 V reverse (100 uA max)
      fwdSupplyInternalR: 16,
      revSupplyInternalR: 12000,
      ammeterR15mA: 2.0,
      ammeterR100uA: 500.0,
      voltmeterR1_2V: 12000,
      voltmeterR30V: 1000000,
      amZeroErrFrac: amZero,
      vmZeroErrFrac: vmZero,
    };
  }, [sessionSeed]);

  return (
    <div className="space-y-6 select-none">
      {/* 1. Experiment Title */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-base font-bold text-white font-mono uppercase tracking-wide">
          Experiment 7: P–N Junction Diode Characteristics (Section B)
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Operate the semiconductor diode characteristic apparatus to study forward-bias and reverse-bias V–I characteristics.
        </p>
      </div>

      {/* 2. Integrated Semiconductor Characteristic Apparatus (Single Unified Instrument Panel) */}
      <DiodeCharacteristicApparatus
        modelConfig={modelConfig}
        sessionSeed={sessionSeed}
      />

      {/* 3. Manual Observation Sheets (Switching never alters apparatus wiring, knobs, or switches) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">
            Observation Sheets
          </div>
          <div className="flex items-center gap-1.5 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
              type="button"
              onClick={() => setActiveSheet("forward")}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition ${
                activeSheet === "forward"
                  ? "bg-amber-500 text-black shadow-md"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
              }`}
            >
              Forward-Bias Table
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet("reverse")}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition ${
                activeSheet === "reverse"
                  ? "bg-amber-500 text-black shadow-md"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
              }`}
            >
              Reverse-Bias Table
            </button>
          </div>
        </div>

        <div className={activeSheet === "forward" ? "block" : "hidden"}>
          <LabNotebookTable
            key={`exp7-fwd-sheet-${sessionSeed}`}
            tableName="Forward-Bias Observations"
            initialColumns={[
              "Sl. No.",
              "Forward Voltage Vf (V)",
              "Forward Current If (mA)",
            ]}
            initialRows={8}
          />
        </div>

        <div className={activeSheet === "reverse" ? "block" : "hidden"}>
          <LabNotebookTable
            key={`exp7-rev-sheet-${sessionSeed}`}
            tableName="Reverse-Bias Observations"
            initialColumns={[
              "Sl. No.",
              "Reverse Voltage Vr (V)",
              "Reverse Current Ir (μA)",
            ]}
            initialRows={8}
          />
        </div>
      </div>

      {/* 4. Manual Graph-Paper Workspace (No auto-import or auto curve fitting) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">
            Graph Paper Workspace
          </div>
          <div className="flex items-center gap-1.5 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
              type="button"
              onClick={() => setActiveGraph("forward")}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition ${
                activeGraph === "forward"
                  ? "bg-amber-500 text-black shadow-md"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
              }`}
            >
              Forward-Bias Graph Sheet
            </button>
            <button
              type="button"
              onClick={() => setActiveGraph("reverse")}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition ${
                activeGraph === "reverse"
                  ? "bg-amber-500 text-black shadow-md"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
              }`}
            >
              Reverse / Combined Graph Sheet
            </button>
          </div>
        </div>

        <div className={activeGraph === "forward" ? "block" : "hidden"}>
          <ManualGraphCanvas
            key={`exp7-fwd-canvas-${sessionSeed}`}
            allowAutoPlot={false}
            defaultAxisMode="quadrants"
            defaultOrigin={{ x: 100, y: 550 }}
            defaultXTitle="Forward Voltage Vf (V)"
            defaultYTitle="Forward Current If (mA)"
            defaultXScale="0.1 V"
            defaultYScale="1 mA"
          />
        </div>

        <div className={activeGraph === "reverse" ? "block" : "hidden"}>
          <ManualGraphCanvas
            key={`exp7-rev-canvas-${sessionSeed}`}
            allowAutoPlot={false}
            defaultAxisMode="quadrants"
            defaultOrigin={{ x: 600, y: 100 }}
            defaultXTitle="Reverse Voltage Vr (V)"
            defaultYTitle="Reverse Current Ir (μA)"
            defaultXScale="5 V"
            defaultYScale="10 μA"
          />
        </div>
      </div>
    </div>
  );
}
