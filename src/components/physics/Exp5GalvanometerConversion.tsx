"use client";

import React, { useMemo, useState } from "react";
import CircuitWorkbench, { BinItem } from "./CircuitWorkbench";
import LabNotebookTable from "./LabNotebookTable";

interface Exp5Props {
  sessionSeed: number;
}

type ConversionMode = "voltmeter" | "ammeter";

export default function Exp5GalvanometerConversion({ sessionSeed }: Exp5Props) {
  const [mode, setMode] = useState<ConversionMode>("voltmeter");

  // Randomized per-trial physical galvanometer parameters (displayed on the physical spec plate)
  const { trueGalvG, trueFigureOfMeritK } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 4447 + n) * 10000;
      return x - Math.floor(x);
    };
    const kChoices = [1.5e-5, 1.8e-5, 2.0e-5, 2.2e-5, 2.5e-5];
    const g = 70 + Math.floor(pseudo(1) * 51) * 0.5; // 70.0 to 95.0 Ohm in 0.5 Ohm steps
    const k = kChoices[Math.floor(pseudo(2) * kChoices.length) % kChoices.length];

    return {
      trueGalvG: Number(g.toFixed(1)),
      trueFigureOfMeritK: k,
    };
  }, [sessionSeed]);

  const voltmeterPartsBin: BinItem[] = useMemo(
    () => [
      {
        type: "galvanometer",
        name: "Galvanometer (30–0–30 Div)",
        defaultState: {
          isCenterZero: true,
          galvDivisions: 30,
          galvResistance: trueGalvG,
          galvFigureOfMerit: trueFigureOfMeritK,
          showSpecPlate: true,
        },
      },
      {
        type: "resistance_box",
        name: "High Resistance Box (1–10000 Ω)",
        defaultState: {
          boxType: "conversion_high",
          pulledPlugs: [],
        },
      },
      {
        type: "voltmeter",
        name: "Reference Voltmeter (0–3.0 V, LC: 0.05 V)",
        defaultState: {
          meterMin: 0,
          meterMax: 3.0,
          meterLeastCount: 0.05,
          meterUnit: "V",
          meterSymbol: "V",
          meterMajorStep: 0.5,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1,
          meterInternalR: 10000,
        },
      },
      {
        type: "battery",
        name: "DC Power Supply (4.5 V)",
        defaultState: { voltage: 4.5 },
      },
      {
        type: "battery",
        name: "Variable DC Supply (0–4.5 V)",
        defaultState: {
          isVariable: true,
          voltage: 0,
          minVoltage: 0,
          maxVoltage: 4.5,
          voltageStep: 0.1,
        },
        isExtra: true,
      },
      {
        type: "rheostat",
        name: "Rheostat (30 Ω)",
        defaultState: { rheostatPosition: 40, rheostatMaxR: 30 },
      },
      {
        type: "key",
        name: "One-Way Plug Key",
        defaultState: { isOpen: true },
      },
      {
        type: "resistance_box",
        name: "Low Resistance Box (0.1–100 Ω)",
        defaultState: { boxType: "standard", pulledPlugs: [] },
        isExtra: true,
      },
      {
        type: "key",
        name: "Spare Plug Key",
        defaultState: { isOpen: true },
        isExtra: true,
      },
    ],
    [trueGalvG, trueFigureOfMeritK]
  );

  const ammeterPartsBin: BinItem[] = useMemo(
    () => [
      {
        type: "galvanometer",
        name: "Galvanometer (30–0–30 Div)",
        defaultState: {
          isCenterZero: true,
          galvDivisions: 30,
          galvResistance: trueGalvG,
          galvFigureOfMerit: trueFigureOfMeritK,
          showSpecPlate: true,
        },
      },
      {
        type: "shunt_wire",
        name: "Shunt Wire (0–100 cm, 0.050 Ω/cm)",
        defaultState: {
          shuntLengthCm: 30.0,
          resistancePerCm: 0.05,
          shuntMaterial: "Manganin",
        },
      },
      {
        type: "shunt_box",
        name: "Fractional Shunt Box (0.01–10 Ω)",
        defaultState: {
          boxType: "fractional_shunt",
          pulledPlugs: [],
        },
      },
      {
        type: "ammeter",
        name: "Reference Milliammeter (0–30 mA, LC: 0.5 mA)",
        defaultState: {
          meterMin: 0,
          meterMax: 30,
          meterLeastCount: 0.5,
          meterUnit: "mA",
          meterSymbol: "mA",
          meterMajorStep: 5,
          meterMinorStepCount: 10,
          meterScaleMultiplier: 1000,
          meterInternalR: 1.5,
        },
      },
      {
        type: "battery",
        name: "DC Cell (1.5 V)",
        defaultState: { voltage: 1.5 },
      },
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
        isExtra: true,
      },
      {
        type: "rheostat",
        name: "Rheostat (500 Ω)",
        defaultState: { rheostatPosition: 40, rheostatMaxR: 500 },
      },
      {
        type: "key",
        name: "One-Way Plug Key",
        defaultState: { isOpen: true },
      },
      {
        type: "resistance_box",
        name: "High Resistance Box (1–10000 Ω)",
        defaultState: { boxType: "conversion_high", pulledPlugs: [] },
        isExtra: true,
      },
      {
        type: "resistor",
        name: "Fixed Resistor (47 Ω)",
        defaultState: { resistance: 47, resistorLabel: "47 Ω" },
        isExtra: true,
      },
      {
        type: "key",
        name: "Spare Plug Key",
        defaultState: { isOpen: true },
        isExtra: true,
      },
    ],
    [trueGalvG, trueFigureOfMeritK]
  );

  return (
    <div className="space-y-6 select-none">
      {/* Header & Configuration Switcher */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white font-mono uppercase tracking-wide">
            Experiment 5: Galvanometer Conversion
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {mode === "voltmeter"
              ? "Assigned Objective: Convert the given galvanometer into a voltmeter of range 0–3.0 V and verify against the reference voltmeter."
              : "Assigned Objective: Convert the given galvanometer into an ammeter of range 0–30 mA and verify against the reference milliammeter."}
          </p>
        </div>

        {/* Configuration Toggle */}
        <div className="flex items-center gap-1.5 bg-zinc-950 p-1 rounded-lg border border-zinc-800 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMode("voltmeter")}
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition ${
              mode === "voltmeter"
                ? "bg-amber-500 text-black shadow-md"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            Voltmeter Conversion (0–3.0 V)
          </button>
          <button
            type="button"
            onClick={() => setMode("ammeter")}
            className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition ${
              mode === "ammeter"
                ? "bg-amber-500 text-black shadow-md"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            }`}
          >
            Ammeter Conversion (0–30 mA)
          </button>
        </div>
      </div>

      {/* Voltmeter Conversion Workspace */}
      <div className={mode === "voltmeter" ? "space-y-6" : "hidden"}>
        <CircuitWorkbench
          key={`exp5-v-${sessionSeed}`}
          partsBin={voltmeterPartsBin}
          galvZeroError={0}
          meterZeroErrorA={0}
          meterZeroErrorV={0}
        />

        <LabNotebookTable
          key={`exp5-v-tbl-${sessionSeed}`}
          tableName="Observations: Galvanometer to Voltmeter Conversion (Range 0–3.0 V)"
          initialColumns={[
            "Sl. No.",
            "Series Resistance R (Ω)",
            "Galvanometer Deflection θ (div)",
            "Converted Voltmeter Reading (V)",
            "Reference Voltmeter Reading (V)",
          ]}
          initialRows={5}
        />
      </div>

      {/* Ammeter Conversion Workspace */}
      <div className={mode === "ammeter" ? "space-y-6" : "hidden"}>
        <CircuitWorkbench
          key={`exp5-a-${sessionSeed}`}
          partsBin={ammeterPartsBin}
          galvZeroError={0}
          meterZeroErrorA={0}
          meterZeroErrorV={0}
        />

        <LabNotebookTable
          key={`exp5-a-tbl-${sessionSeed}`}
          tableName="Observations: Galvanometer to Ammeter Conversion (Range 0–30 mA)"
          initialColumns={[
            "Sl. No.",
            "Chosen Shunt S / Length l",
            "Galvanometer Deflection θ (div)",
            "Converted Ammeter Reading (mA)",
            "Reference Milliammeter Reading (mA)",
          ]}
          initialRows={5}
        />
      </div>
    </div>
  );
}
