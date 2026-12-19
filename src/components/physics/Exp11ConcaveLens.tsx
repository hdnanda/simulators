"use client";

import React, { useMemo } from "react";
import { BenchStand, OPTICAL_AXIS_HEIGHT_CM } from "@/lib/opticsEngine";
import OpticalBenchWorkbench from "./OpticalBenchWorkbench";
import LabNotebookTable from "./LabNotebookTable";
import ManualGraphCanvas from "./ManualGraphCanvas";

interface Exp11ConcaveLensProps {
  sessionSeed: number;
}

export default function Exp11ConcaveLens({ sessionSeed }: Exp11ConcaveLensProps) {
  const { initialStands } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 4481 + n) * 10000;
      return x - Math.floor(x);
    };

    // Auxiliary convex lens (+10.5 to +12.5 cm) and diverging concave lens (-22.0 to -16.0 cm) for 100 cm bench
    const focalConvex = Number((10.5 + pseudo(1) * 2.0).toFixed(2));
    const focalConcave = Number((16.0 + pseudo(2) * 6.0).toFixed(2));
    const offsetO = (pseudo(3) - 0.5) * 0.6;

    const stands: BenchStand[] = [
      {
        id: "obj_needle",
        role: "object",
        kind: "needle",
        label: "O",
        z: 10,
        x: 0,
        tipY: Number((OPTICAL_AXIS_HEIGHT_CM - 0.45 + offsetO * 0.3).toFixed(2)),
        shaftBottomY: 11.5,
        mounted: true,
        locked: false,
        hasBrassCollar: true,
      },
      {
        id: "lens_convex",
        role: "convex_lens",
        kind: "lens",
        label: "L1",
        z: 28,
        x: 0,
        tipY: OPTICAL_AXIS_HEIGHT_CM,
        shaftBottomY: 11.5,
        mounted: true,
        locked: false,
        focalLengthCm: focalConvex,
        apertureRadiusCm: 3.3,
      },
      {
        id: "lens_concave",
        role: "concave_lens",
        kind: "lens",
        label: "L2",
        z: 46,
        x: 0,
        tipY: OPTICAL_AXIS_HEIGHT_CM,
        shaftBottomY: 11.5,
        mounted: false, // Initially unmounted so student locates I1 with L1 alone first
        locked: false,
        focalLengthCm: -focalConcave,
        apertureRadiusCm: 3.2,
      },
      {
        id: "img_needle",
        role: "image_ref",
        kind: "needle",
        label: "I",
        z: 62,
        x: 0,
        tipY: Number((OPTICAL_AXIS_HEIGHT_CM + 0.55).toFixed(2)),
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
          Experiment 11: Focal Length of a Concave Lens using a Convex Lens
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Locate the initial real image I₁ produced by convex lens L₁, then insert concave lens L₂ between L₁ and I₁ and move the image needle to find the shifted real image I₂.
        </p>
      </div>

      <OpticalBenchWorkbench
        title="Concave Lens + Convex Lens Optical Bench"
        initialStands={initialStands}
        defaultViewingSide="right"
        defaultSelectedStandId="img_needle"
        sessionSeed={sessionSeed}
      />

      <LabNotebookTable
        key={`exp11-table-${sessionSeed}`}
        tableName="Concave Lens (via Convex Lens) Observations"
        initialColumns={[
          "Sl. No.",
          "Object O (cm)",
          "Convex L1 (cm)",
          "Initial Image I1 (cm)",
          "Concave L2 (cm)",
          "Final Image I2 (cm)",
          "u = I1 − L2 (cm)",
          "v = I2 − L2 (cm)",
        ]}
        initialRows={5}
      />

      <ManualGraphCanvas
        key={`exp11-graph-${sessionSeed}`}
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
