"use client";

import React, { useMemo } from "react";
import { BenchStand, OPTICAL_AXIS_HEIGHT_CM } from "@/lib/opticsEngine";
import OpticalBenchWorkbench from "./OpticalBenchWorkbench";
import LabNotebookTable from "./LabNotebookTable";
import ManualGraphCanvas from "./ManualGraphCanvas";

interface Exp9ConvexLensProps {
  sessionSeed: number;
}

export default function Exp9ConvexLens({ sessionSeed }: Exp9ConvexLensProps) {
  const { initialStands } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 7219 + n) * 10000;
      return x - Math.floor(x);
    };

    // Positive Cartesian focal length for biconvex lens (+11.0 cm to +15.0 cm) suited for 100 cm bench
    const focal = Number((11.0 + pseudo(1) * 4.0).toFixed(2));
    const offsetO = (pseudo(2) - 0.5) * 0.7;
    const offsetI = (pseudo(3) - 0.5) * 0.7;

    const stands: BenchStand[] = [
      {
        id: "obj_needle",
        role: "object",
        kind: "needle",
        label: "O",
        z: 26,
        x: Number((offsetO * 0.35).toFixed(2)),
        tipY: Number((OPTICAL_AXIS_HEIGHT_CM - 0.55).toFixed(2)),
        shaftBottomY: 11.5,
        mounted: true,
        locked: false,
        hasBrassCollar: true,
      },
      {
        id: "lens_convex",
        role: "convex_lens",
        kind: "lens",
        label: "L",
        z: 50,
        x: 0,
        tipY: OPTICAL_AXIS_HEIGHT_CM,
        shaftBottomY: 11.5,
        mounted: true,
        locked: false,
        focalLengthCm: focal,
        apertureRadiusCm: 3.2,
      },
      {
        id: "img_needle",
        role: "image_ref",
        kind: "needle",
        label: "I",
        z: 70,
        x: Number((offsetI * 0.45).toFixed(2)),
        tipY: Number((OPTICAL_AXIS_HEIGHT_CM + 0.6).toFixed(2)),
        shaftBottomY: 11.5,
        mounted: true,
        locked: false,
        hasBrassCollar: false,
      },
    ];

    return { initialStands: stands };
  }, [sessionSeed]);

  return (
    <div className="space-y-6 select-none">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-base font-bold text-white font-mono uppercase tracking-wide">
          Experiment 9: Focal Length of a Convex Lens (u–v Method)
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Position the object needle, convex lens, and image needle on the optical bench; align tip-to-tip coincidence without parallax to determine u and v.
        </p>
      </div>

      <OpticalBenchWorkbench
        title="Convex Lens Optical Bench"
        initialStands={initialStands}
        defaultViewingSide="right"
        defaultSelectedStandId="img_needle"
        sessionSeed={sessionSeed}
      />

      <LabNotebookTable
        key={`exp9-table-${sessionSeed}`}
        tableName="Convex Lens (u–v) Observations"
        initialColumns={[
          "Sl. No.",
          "Object Needle O (cm)",
          "Convex Lens L (cm)",
          "Image Needle I (cm)",
          "u = O − L (cm)",
          "v = I − L (cm)",
          "1/u (cm⁻¹)",
          "1/v (cm⁻¹)",
        ]}
        initialRows={6}
      />

      <ManualGraphCanvas
        key={`exp9-graph-${sessionSeed}`}
        allowAutoPlot={false}
        defaultAxisMode="quadrants"
        defaultOrigin={{ x: 550, y: 550 }}
        defaultXTitle="u (cm) or 1/u (cm⁻¹)"
        defaultYTitle="v (cm) or 1/v (cm⁻¹)"
        defaultXScale="5 cm"
        defaultYScale="5 cm"
      />
    </div>
  );
}
