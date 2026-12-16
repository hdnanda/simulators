"use client";

import React, { useMemo, useState } from "react";
import CircuitWorkbench, { BinItem } from "./CircuitWorkbench";
import LabNotebookTable from "./LabNotebookTable";
import ManualGraphCanvas from "./ManualGraphCanvas";
import { DiodeParams } from "@/lib/circuitEngine";

interface Exp7Props {
  sessionSeed: number;
}

type BiasMode = "forward" | "reverse";

export default function Exp7PNJunctionDiode({ sessionSeed }: Exp7Props) {
  const [mode, setMode] = useState<BiasMode>("forward");

  // Randomized physical Shockley + bulk + leakage parameters per trial
  const { siParams, geParams } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 8191 + n) * 10000;
      return x - Math.floor(x);
    };

    const si: DiodeParams = {
      Is: Number((1.8e-8 + pseudo(1) * 1.4e-8).toExponential(3)),
      n: Number((1.86 + pseudo(2) * 0.16).toFixed(3)),
      Vt: 0.02585,
      Rs: Number((2.6 + pseudo(3) * 1.2).toFixed(2)),
      Rleak: Math.round(1.5e6 + pseudo(4) * 0.9e6),
    };

    const ge: DiodeParams = {
      Is: Number((2.6e-6 + pseudo(5) * 1.6e-6).toExponential(3)),
      n: Number((1.38 + pseudo(6) * 0.14).toFixed(3)),
      Vt: 0.02585,
      Rs: Number((4.2 + pseudo(7) * 1.6).toFixed(2)),
      Rleak: Math.round(4.8e5 + pseudo(8) * 2.2e5),
    };

    return { siParams: si, geParams: ge };
  }, [sessionSeed]);

  const forwardPartsBin: BinItem[] = useMemo(
    () => [
      {
        type: "battery",
        name: "Variable DC Supply (0–3.0 V)",
        defaultState: {
          isVariable: true,
          voltage: 0,
          minVoltage: 0,
          maxVoltage: 3.0,
          voltageStep: 0.05,
        },
      },
      {
        type: "diode",
        name: "Silicon Diode (1N4007)",
        defaultState: {
          diodeMaterial: "Si",
          diodePartNo: "Diode 1N4007 (Si)",
          diodeParams: siParams,
        },
      },
      {
        type: "diode",
        name: "Germanium Diode (1N34A)",
        defaultState: {
          diodeMaterial: "Ge",
          diodePartNo: "Diode 1N34A (Ge)",
          diodeParams: geParams,
        },
      },
      {
        type: "resistor",
        name: "Resistor (100 Ω)",
        defaultState: {
          resistance: 100,
          resistorLabel: "100 Ω",
        },
      },
      {
        type: "rheostat",
        name: "Rheostat (100 Ω)",
        defaultState: {
          rheostatPosition: 40,
          rheostatMaxR: 100,
        },
      },
      {
        type: "ammeter",
        name: "Milliammeter (0–50 mA, LC: 1 mA)",
        defaultState: {
          meterMin: 0,
          meterMax: 50,
          meterLeastCount: 1,
          meterUnit: "mA",
          meterSymbol: "mA",
          meterMajorStep: 10,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1000,
          meterInternalR: 1.0,
        },
      },
      {
        type: "voltmeter",
        name: "Voltmeter (0–1.0 V, LC: 0.02 V)",
        defaultState: {
          meterMin: 0,
          meterMax: 1.0,
          meterLeastCount: 0.02,
          meterUnit: "V",
          meterSymbol: "V",
          meterMajorStep: 0.2,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1,
          meterInternalR: 5000,
        },
      },
      {
        type: "key",
        name: "One-Way Plug Key",
        defaultState: { isOpen: true },
      },
      // Alternative meters allowing realistic mis-selection consequences
      {
        type: "ammeter",
        name: "Microammeter (0–80 μA, LC: 2 μA)",
        defaultState: {
          meterMin: 0,
          meterMax: 80,
          meterLeastCount: 2,
          meterUnit: "μA",
          meterSymbol: "μA",
          meterMajorStep: 20,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1_000_000,
          meterInternalR: 50,
        },
        isExtra: true,
      },
      {
        type: "voltmeter",
        name: "Voltmeter (0–30 V, LC: 0.5 V)",
        defaultState: {
          meterMin: 0,
          meterMax: 30,
          meterLeastCount: 0.5,
          meterUnit: "V",
          meterSymbol: "V",
          meterMajorStep: 5,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1,
          meterInternalR: 200000,
        },
        isExtra: true,
      },
    ],
    [siParams, geParams]
  );

  const reversePartsBin: BinItem[] = useMemo(
    () => [
      {
        type: "battery",
        name: "Variable DC Supply (0–30 V)",
        defaultState: {
          isVariable: true,
          voltage: 0,
          minVoltage: 0,
          maxVoltage: 30,
          voltageStep: 0.5,
        },
      },
      {
        type: "diode",
        name: "Silicon Diode (1N4007)",
        defaultState: {
          diodeMaterial: "Si",
          diodePartNo: "Diode 1N4007 (Si)",
          diodeParams: siParams,
        },
      },
      {
        type: "diode",
        name: "Germanium Diode (1N34A)",
        defaultState: {
          diodeMaterial: "Ge",
          diodePartNo: "Diode 1N34A (Ge)",
          diodeParams: geParams,
        },
      },
      {
        type: "resistor",
        name: "Resistor (1 kΩ)",
        defaultState: {
          resistance: 1000,
          resistorLabel: "1 kΩ",
        },
      },
      {
        type: "ammeter",
        name: "Microammeter (0–80 μA, LC: 2 μA)",
        defaultState: {
          meterMin: 0,
          meterMax: 80,
          meterLeastCount: 2,
          meterUnit: "μA",
          meterSymbol: "μA",
          meterMajorStep: 20,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1_000_000,
          meterInternalR: 50,
        },
      },
      {
        type: "voltmeter",
        name: "Voltmeter (0–30 V, LC: 0.5 V)",
        defaultState: {
          meterMin: 0,
          meterMax: 30,
          meterLeastCount: 0.5,
          meterUnit: "V",
          meterSymbol: "V",
          meterMajorStep: 5,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1,
          meterInternalR: 200000,
        },
      },
      {
        type: "key",
        name: "One-Way Plug Key",
        defaultState: { isOpen: true },
      },
      // Alternative meters allowing realistic mis-selection consequences
      {
        type: "ammeter",
        name: "Milliammeter (0–50 mA, LC: 1 mA)",
        defaultState: {
          meterMin: 0,
          meterMax: 50,
          meterLeastCount: 1,
          meterUnit: "mA",
          meterSymbol: "mA",
          meterMajorStep: 10,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1000,
          meterInternalR: 1.0,
        },
        isExtra: true,
      },
      {
        type: "voltmeter",
        name: "Voltmeter (0–1.0 V, LC: 0.02 V)",
        defaultState: {
          meterMin: 0,
          meterMax: 1.0,
          meterLeastCount: 0.02,
          meterUnit: "V",
          meterSymbol: "V",
          meterMajorStep: 0.2,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1,
          meterInternalR: 5000,
        },
        isExtra: true,
      },
    ],
    [siParams, geParams]
  );

  return (
    <div className="space-y-6 select-none">
      {/* Header & Bias Configuration Switcher */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white font-mono uppercase tracking-wide">
            Experiment 7: P–N Junction Diode Characteristics (Section B)
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {mode === "forward"
              ? "Forward-Bias Configuration: Study the forward I–V characteristics of a P–N junction diode."
              : "Reverse-Bias Configuration: Study the reverse I–V characteristics of a P–N junction diode."}
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-zinc-950 p-1 rounded-lg border border-zinc-800 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMode("forward")}
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition ${
              mode === "forward"
                ? "bg-amber-500 text-black shadow-md"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            Forward Bias
          </button>
          <button
            type="button"
            onClick={() => setMode("reverse")}
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition ${
              mode === "reverse"
                ? "bg-amber-500 text-black shadow-md"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            Reverse Bias
          </button>
        </div>
      </div>

      {/* Forward Bias Workspace */}
      <div className={mode === "forward" ? "space-y-6" : "hidden"}>
        <CircuitWorkbench
          key={`exp7-fwd-${sessionSeed}`}
          partsBin={forwardPartsBin}
          meterZeroErrorA={0}
          meterZeroErrorV={0}
        />

        <LabNotebookTable
          key={`exp7-fwd-tbl-${sessionSeed}`}
          tableName="Observations: Forward-Bias I–V Characteristics"
          initialColumns={[
            "Sl. No.",
            "Forward Bias Voltage Vf (V)",
            "Forward Current If (mA)",
            "Static Resistance (Ω)",
          ]}
          initialRows={8}
        />

        <ManualGraphCanvas
          key={`exp7-fwd-graph-${sessionSeed}`}
          allowAutoPlot={false}
          defaultAxisMode="quadrants"
          defaultOrigin={{ x: 100, y: 550 }}
          defaultXTitle="Forward Voltage Vf (V)"
          defaultYTitle="Forward Current If (mA)"
          defaultXScale="0.1 V"
          defaultYScale="5 mA"
        />
      </div>

      {/* Reverse Bias Workspace */}
      <div className={mode === "reverse" ? "space-y-6" : "hidden"}>
        <CircuitWorkbench
          key={`exp7-rev-${sessionSeed}`}
          partsBin={reversePartsBin}
          meterZeroErrorA={0}
          meterZeroErrorV={0}
        />

        <LabNotebookTable
          key={`exp7-rev-tbl-${sessionSeed}`}
          tableName="Observations: Reverse-Bias I–V Characteristics"
          initialColumns={[
            "Sl. No.",
            "Reverse Bias Voltage Vr (V)",
            "Reverse Current Ir (μA)",
            "Reverse Resistance (MΩ)",
          ]}
          initialRows={8}
        />

        <ManualGraphCanvas
          key={`exp7-rev-graph-${sessionSeed}`}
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
  );
}
