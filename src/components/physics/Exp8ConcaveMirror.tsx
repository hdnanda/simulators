"use client";

import React, { useMemo } from "react";
import { BenchStand, OPTICAL_AXIS_HEIGHT_CM } from "@/lib/opticsEngine";
import OpticalBenchWorkbench from "./OpticalBenchWorkbench";
import LabNotebookTable from "./LabNotebookTable";
import ManualGraphCanvas from "./ManualGraphCanvas";

interface Exp8ConcaveMirrorProps {
  sessionSeed: number;
}

export default function Exp8ConcaveMirror({ sessionSeed }: Exp8ConcaveMirrorProps) {
  const { initialStands } = useMemo(() => {
    const pseudo = (n: number) => {
      const x = Math.sin(sessionSeed * 6133 + n) * 10000;
      return x - Math.floor(x);
    };

    // Negative Cartesian focal length for concave mirror (-10.5 cm to -14.5 cm) suited for 100 cm bench
    const focalMag = Number((10.5 + pseudo(1) * 4.0).toFixed(2));
    const offsetO = (pseudo(2) - 0.5) * 0.8;
    const offsetI = (pseudo(3) - 0.5) * 0.8;

    const stands: BenchStand[] = [
      {
        id: "mirror_concave",
        role: "concave_mirror",
        kind: "mirror",
        label: "M",
        z: 90,
        x: 0,
        tipY: OPTICAL_AXIS_HEIGHT_CM,
        shaftBottomY: 11.5,
        mounted: true,
        locked: false,
        focalLengthCm: -focalMag,
        apertureRadiusCm: 3.3,
        facing: "-z",
      },
      {
        id: "obj_needle",
        role: "object",
        kind: "needle",
        label: "O",
        z: 56,
        x: 0,
        tipY: Number((OPTICAL_AXIS_HEIGHT_CM - 0.6 + offsetO * 0.4).toFixed(2)),
        shaftBottomY: 11.5,
        mounted: true,
        locked: false,
        hasBrassCollar: true,
      },
      {
        id: "img_needle",
        role: "image_ref",
        kind: "needle",
        label: "I",
        z: 38,
        x: Number((offsetI * 0.5).toFixed(2)),
        tipY: Number((OPTICAL_AXIS_HEIGHT_CM + 0.65).toFixed(2)),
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
          Experiment 8: Focal Length of a Concave Mirror (u–v Method)
        </h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Determine the focal length of the given concave mirror by obtaining real inverted needle images on the reflecting side and removing parallax.
        </p>
      </div>

      <OpticalBenchWorkbench
        title="Concave Mirror Optical Bench"
        initialStands={initialStands}
        defaultViewingSide="left"
        defaultSelectedStandId="img_needle"
        sessionSeed={sessionSeed}
      />

      <LabNotebookTable
        key={`exp8-table-${sessionSeed}`}
        tableName="Concave Mirror (u–v) Observations"
        initialColumns={[
          "Sl. No.",
          "Mirror M (cm)",
          "Object Needle O (cm)",
          "Image Needle I (cm)",
          "u (cm)",
          "v (cm)",
          "1/u (cm⁻¹)",
          "1/v (cm⁻¹)",
        ]}
        initialRows={6}
      />

      <ManualGraphCanvas
        key={`exp8-graph-${sessionSeed}`}
        allowAutoPlot={false}
        defaultAxisMode="quadrants"
        defaultOrigin={{ x: 550, y: 550 }}
        defaultXTitle="Object Distance u (cm) or 1/u"
        defaultYTitle="Image Distance v (cm) or 1/v"
        defaultXScale="5 cm"
        defaultYScale="5 cm"
      />
    </div>
  );
}
