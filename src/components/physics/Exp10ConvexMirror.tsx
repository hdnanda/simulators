"use client";

import React, { useMemo } from "react";
import { BenchStand, OPTICAL_AXIS_HEIGHT_CM } from "@/lib/opticsEngine";
import OpticalBenchWorkbench from "./OpticalBenchWorkbench";
import LabNotebookTable from "./LabNotebookTable";
import ManualGraphCanvas from "./ManualGraphCanvas";

interface Exp10ConvexMirrorProps {
  sessionSeed: number;
}

export default function Exp10ConvexMirror({ sessionSeed }: Exp10ConvexMirrorProps) {
  const { initialStands } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 9011 + n) * 10000;
      return x - Math.floor(x);
    };

    // Auxiliary convex lens (+11.0 to +13.5 cm) and convex mirror (+7.5 to +10.0 cm -> R = 15 to 20 cm) for 100 cm bench
    const focalLens = Number((11.0 + pseudo(1) * 2.5).toFixed(2));
    const focalMirror = Number((7.5 + pseudo(2) * 2.5).toFixed(2));
    const offsetO = (pseudo(3) - 0.5) * 0.6;

    const stands: BenchStand[] = [
      {
        id: "obj_needle",
        role: "object",
        kind: "needle",
        label: "O",
        z: 12,
        x: 0,
        tipY: Number((OPTICAL_AXIS_HEIGHT_CM - 0.4 + offsetO * 0.3).toFixed(2)),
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
        z: 30,
        x: 0,
        tipY: OPTICAL_AXIS_HEIGHT_CM,
        shaftBottomY: 11.5,
        mounted: true,
        locked: false,
        focalLengthCm: focalLens,
        apertureRadiusCm: 3.3,
      },
      {
        id: "mirror_convex",
        role: "convex_mirror",
        kind: "mirror",
        label: "M",
        z: 48,
        x: 0,
        tipY: OPTICAL_AXIS_HEIGHT_CM,
        shaftBottomY: 11.5,
        mounted: false, // Unmounted initially so student first locates lens real image using needle I
        locked: false,
        focalLengthCm: +focalMirror,
        apertureRadiusCm: 3.2,
        facing: "-z",
      },
      {
        id: "img_needle",
        role: "image_ref",
        kind: "needle",
        label: "I",
        z: 66,
        x: 0,
        tipY: Number((OPTICAL_AXIS_HEIGHT_CM + 0.5).toFixed(2)),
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
          Experiment 10: Focal Length of a Convex Mirror using a Convex Lens
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Locate the real image I of object needle O formed by the auxiliary convex lens, then mount the convex mirror M between L and I and observe the returned image from the object side to find R = I − M.
        </p>
      </div>

      <OpticalBenchWorkbench
        title="Convex Mirror + Convex Lens Optical Bench"
        initialStands={initialStands}
        defaultViewingSide="right"
        defaultSelectedStandId="img_needle"
        sessionSeed={sessionSeed}
      />

      <LabNotebookTable
        key={`exp10-table-${sessionSeed}`}
        tableName="Convex Mirror (via Convex Lens) Observations"
        initialColumns={[
          "Sl. No.",
          "Object O (cm)",
          "Convex Lens L (cm)",
          "Lens Image I (cm)",
          "Convex Mirror M (cm)",
          "Radius R = I − M (cm)",
          "Focal Length f = R/2 (cm)",
        ]}
        initialRows={5}
      />

      <ManualGraphCanvas
        key={`exp10-graph-${sessionSeed}`}
        allowAutoPlot={false}
        defaultAxisMode="q1"
        defaultOrigin={{ x: 100, y: 550 }}
        defaultXTitle="Mirror Position / Trial"
        defaultYTitle="Radius of Curvature R (cm)"
        defaultXScale="5 cm"
        defaultYScale="5 cm"
      />
    </div>
  );
}
