"use client";

import React, { useState, useRef, useMemo } from "react";
import { RotateCw, RotateCcw, ZoomIn, Printer, Eraser } from "lucide-react";
import {
  LiquidLensSpecimen,
  evaluateSpherometerContact,
} from "@/lib/liquidLensEngine";

interface SpherometerWorkbenchProps {
  specimen: LiquidLensSpecimen;
  sessionSeed: number;
}

type SpherometerSurface = "tray" | "slab" | "lens";
type SpherometerTab = "screw" | "paper";

function clampScrewTransition(
  prevMm: number,
  targetMm: number,
  surface: SpherometerSurface,
  specimen: LiquidLensSpecimen
): number {
  const bounded = Math.max(-1.5, Math.min(7.5, targetMm));
  if (surface === "tray") {
    return bounded;
  }
  const { stopHeightMm } = evaluateSpherometerContact(specimen, surface, prevMm);
  // If lowering below the mechanical stop height on slab/lens:
  // If already above or at stopHeight, block at stopHeight (tip touches surface).
  // If already below stopHeight (e.g. moved onto higher lens with screw low), allow raising only.
  if (bounded < prevMm) {
    if (prevMm >= stopHeightMm) {
      return Math.max(stopHeightMm, bounded);
    }
    return prevMm;
  }
  return bounded;
}

export default function SpherometerWorkbench({
  specimen,
  sessionSeed,
}: SpherometerWorkbenchProps) {
  const initialScrewMm = useMemo(() => {
    const offset = ((Math.abs(sessionSeed * 37) % 13) - 6) * 0.05;
    return Number((2.4 + offset).toFixed(3));
  }, [sessionSeed]);

  const [surface, setSurface] = useState<SpherometerSurface>("tray");
  const [tab, setTab] = useState<SpherometerTab>("screw");
  const [screwReadingMm, setScrewReadingMm] = useState<number>(initialScrewMm);

  // Paper leg-impression state
  const [impressionsStamped, setImpressionsStamped] = useState<boolean>(false);
  const [paperZoom, setPaperZoom] = useState<number>(1);
  const [rulerState, setRulerState] = useState<{ xCm: number; yCm: number; angleDeg: number }>({
    xCm: 0.9,
    yCm: 5.0,
    angleDeg: 0,
  });

  // Reset screw nicely if sessionSeed changes
  const prevSeedRef = useRef(sessionSeed);
  if (prevSeedRef.current !== sessionSeed) {
    prevSeedRef.current = sessionSeed;
    setSurface("tray");
    setScrewReadingMm(initialScrewMm);
    setImpressionsStamped(false);
    setRulerState({ xCm: 0.9, yCm: 5.0, angleDeg: 0 });
  }

  const contact = useMemo(() => {
    if (surface === "tray") {
      return {
        stopHeightMm: -1.5,
        tipGapMm: Math.max(0, screwReadingMm),
        legsLiftMm: 0,
        inContact: false,
      };
    }
    return evaluateSpherometerContact(specimen, surface, screwReadingMm);
  }, [specimen, surface, screwReadingMm]);

  const adjustScrew = (deltaMm: number) => {
    setScrewReadingMm((prev) => clampScrewTransition(prev, prev + deltaMm, surface, specimen));
  };

  // Dragging the circular disc / knurled head horizontally to rotate screw
  const dragScrewRef = useRef<{ startX: number; startReading: number } | null>(null);
  const handleScrewPointerDown = (e: React.PointerEvent<SVGSVGElement | HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragScrewRef.current = {
      startX: e.clientX,
      startReading: screwReadingMm,
    };
  };
  const handleScrewPointerMove = (e: React.PointerEvent<SVGSVGElement | HTMLDivElement>) => {
    if (!dragScrewRef.current) return;
    const dx = e.clientX - dragScrewRef.current.startX;
    // 140 px horizontal drag = 1 full turn (1.00 mm = 100 div)
    const target = dragScrewRef.current.startReading + dx / 140;
    setScrewReadingMm((prev) => clampScrewTransition(prev, target, surface, specimen));
  };
  const handleScrewPointerUp = () => {
    dragScrewRef.current = null;
  };

  // Fractional & circular division decomposition for visual disc rendering
  // Continuous position: circularDiv in [0, 100)
  const circularDivContinuous = (((screwReadingMm % 1) + 1) % 1) * 100;

  // Paper impression coordinates (in cm within an 8 x 6.5 cm sheet)
  const trianglePointsCm = useMemo(() => {
    const l = specimen.spherometerLegSpacingCm;
    const baseAngle = (((sessionSeed * 19) % 17) - 8) * (Math.PI / 180);
    const cx = 4.0;
    const cy = 3.1;
    const r = l / Math.sqrt(3);
    const labels = ["A", "B", "C"] as const;
    return labels.map((label, idx) => {
      const theta = baseAngle - Math.PI / 2 + idx * ((2 * Math.PI) / 3);
      return {
        label,
        xCm: cx + r * Math.cos(theta),
        yCm: cy + r * Math.sin(theta),
      };
    });
  }, [specimen.spherometerLegSpacingCm, sessionSeed]);

  // Ruler dragging on paper SVG (pxPerCm = 52)
  const pxPerCm = 52;
  const paperSvgRef = useRef<SVGSVGElement | null>(null);
  const rulerDragRef = useRef<{
    mode: "move" | "rotate";
    startClientX: number;
    startClientY: number;
    origXCm: number;
    origYCm: number;
    origAngleDeg: number;
    pivotSvgX: number;
    pivotSvgY: number;
    startMouseAngle: number;
  } | null>(null);

  const clientToPaperSvg = (clientX: number, clientY: number) => {
    const svg = paperSvgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const vbW = 420 / paperZoom;
    const vbH = 320 / paperZoom;
    const vbX = (420 - vbW) / 2;
    const vbY = (320 - vbH) / 2;
    return {
      x: vbX + ((clientX - rect.left) / rect.width) * vbW,
      y: vbY + ((clientY - rect.top) / rect.height) * vbH,
    };
  };

  const handleRulerPointerDown = (
    e: React.PointerEvent<SVGGElement | SVGCircleElement>,
    mode: "move" | "rotate"
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = clientToPaperSvg(e.clientX, e.clientY);
    const pivotSvgX = rulerState.xCm * pxPerCm;
    const pivotSvgY = rulerState.yCm * pxPerCm;
    rulerDragRef.current = {
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origXCm: rulerState.xCm,
      origYCm: rulerState.yCm,
      origAngleDeg: rulerState.angleDeg,
      pivotSvgX,
      pivotSvgY,
      startMouseAngle: Math.atan2(pt.y - pivotSvgY, pt.x - pivotSvgX) * (180 / Math.PI),
    };
  };

  const handlePaperPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = rulerDragRef.current;
    if (!d || !paperSvgRef.current) return;
    if (d.mode === "move") {
      const rect = paperSvgRef.current.getBoundingClientRect();
      const vbW = 420 / paperZoom;
      const vbH = 320 / paperZoom;
      const dxSvg = ((e.clientX - d.startClientX) / rect.width) * vbW;
      const dySvg = ((e.clientY - d.startClientY) / rect.height) * vbH;
      setRulerState((prev) => ({
        ...prev,
        xCm: Math.max(-2, Math.min(9.5, d.origXCm + dxSvg / pxPerCm)),
        yCm: Math.max(-1, Math.min(7.2, d.origYCm + dySvg / pxPerCm)),
      }));
    } else {
      const pt = clientToPaperSvg(e.clientX, e.clientY);
      const currAngle = Math.atan2(pt.y - d.pivotSvgY, pt.x - d.pivotSvgX) * (180 / Math.PI);
      setRulerState((prev) => ({
        ...prev,
        angleDeg: d.origAngleDeg + (currAngle - d.startMouseAngle),
      }));
    }
  };

  const handlePaperPointerUp = () => {
    rulerDragRef.current = null;
  };

  // Visual helpers for the Screw & Scale Loupe
  const discRimTicks = useMemo(() => {
    // 100 divisions mapped across a front cylinder circumference (pi * D ~ 240 px -> half arc width)
    // Show visible front divisions around circularDivContinuous at the pitch edge (left edge = -12)
    const ticks: { div: number; relX: number; label: boolean; major5: boolean }[] = [];
    // Front arc shows +/- 24 divisions centered slightly right of the pitch scale edge (pitch edge aligns at xOffset = -32? Wait!)
    // Actually let's place the vertical pitch scale at center-left of the disc (or right edge of disc), aligning the pitch scale edge directly with the exact division!
    // Even clearer: vertical pitch scale is immediately to the RIGHT of the disc rim window? Or immediately to the LEFT of the front disc band at x = 0, so the division aligned with the pitch edge is at x = 0, and moving right shows circularDiv + 1, +2... wait:
    // On a standard cylindrical micrometer/spherometer, divisions increase when rotated in one direction; in our loupe, placing the index line at the pitch scale's right bevel (x = 94) and showing 25 divisions to the right on the circular rim makes alignment razor-sharp!
    for (let i = 0; i < 100; i++) {
      let delta = i - circularDivContinuous;
      // wrap into [-50, 50)
      while (delta < -50) delta += 100;
      while (delta >= 50) delta -= 100;
      //Wait: as screw moves UP (screwReadingMm increases from 1.00 -> 1.05), circularDiv increases (0 -> 5).
      // To make division "5" move onto the index line (y/x alignment), in a horizontal disc rotating past a vertical index:
      // Actually in a spherometer, the circular disc is HORIZONTAL (flat plate) and its outer rim has 100 vertical tick marks around its edge;
      // looking from the side, those ticks lie along the horizontal bottom/rim edge of the disc, while the vertical pitch scale sits right next to the rim edge!
      //Wait: if the vertical pitch scale stands just to the LEFT of the front rim, and the rim edge itself goes LEFT-TO-RIGHT horizontally, only ONE point touches the vertical pitch scale edge — i.e., the point x = 0 where the disc passes the vertical pitch scale! Wait: in real life the vertical pitch scale sits OUTSIDE the rim, touching the rim tangentially in side view! Better yet: looking straight at the edge of the vertical pitch scale, the disc edge slides UP/DOWN along the pitch scale, and in front view you see the curved perimeter ticks going left-to-right across the index line marked on the pitch bracket OR you align the disc's top edge with the mm tick and read the division passing the vertical pitch-scale bevel!
      // Let's do this ultra-cleanly in the Index Loupe:
      // Horizontal disc edge moves UP with screwReadingMm (`y_edge = baseY - screwReadingMm * 28`).
      // A vertical center/left bevel line marks the pitch scale edge (`x = 128`). Wait: if the disc is behind or alongside, divisions `0, 1, 2...` are spaced vertically along a drum OR horizontally around the rim passing `x = 128`!
      // Let's place the ticks horizontally along the rim of the circular disc (`x = 128 + delta * 14`? Wait: if `delta = i - circularDivContinuous`, then when `circularDivContinuous = 23`, division `23` is at `x = 128` right at the pitch scale edge!). Let's verify: as `screwReadingMm` increases (`+0.01 mm`), `circularDivContinuous` goes from `23` -> `24`, so division `24` slides to `x = 128`!
      if (delta >= -18 && delta <= 18) {
        ticks.push({
          div: i,
          relX: delta,
          label: i % 10 === 0,
          major5: i % 5 === 0,
        });
      }
    }
    return ticks;
  }, [circularDivContinuous]);

  // Curved profile path for the Contact Side View (4x zoom)
  // Radius R_cm = specimen.radiusCurvatureCm, leg spacing = l_cm -> circumradius r_leg = l / sqrt(3)
  // At distance r (in cm) from center, lens upper surface height above leg-plane = sqrt(R^2 - r^2) - sqrt(R^2 - r_leg^2)
  const contactLensPath = useMemo(() => {
    const R = specimen.radiusCurvatureCm;
    const l = specimen.spherometerLegSpacingCm;
    const rLeg = l / Math.sqrt(3); // ~ 1.732 cm
    const sagBase = Math.sqrt(R * R - rLeg * rLeg);
    // Map x in [-rLeg*1.2, +rLeg*1.2] across SVG width [20, 220] (cx = 120, pxPerCm = 52)
    // Map vertical scale: 1 mm = 16 px (so 1.00 mm sagitta = 16 px dome height, clearly visible!)
    const cx = 120;
    const baseY = 92; // outer legs touch line when legsLiftMm == 0 (for slab: flat at baseY; for lens: y = baseY at +/-rLeg)
    const pts: string[] = [];
    const maxR = rLeg * 1.18;
    for (let k = -40; k <= 40; k++) {
      const rCm = (k / 40) * maxR;
      const sx = cx + rCm * 52;
      const hMm = (Math.sqrt(Math.max(0, R * R - rCm * rCm)) - sagBase) * 10;
      const sy = baseY - hMm * 16;
      pts.push(`${k === -40 ? "M" : "L"}${sx.toFixed(1)},${sy.toFixed(1)}`);
    }
    // Close bottom edge slightly down to look like thick glass lens
    pts.push(`L${(cx + maxR * 52).toFixed(1)},${(baseY + 24).toFixed(1)}`);
    pts.push(`L${(cx - maxR * 52).toFixed(1)},${(baseY + 24).toFixed(1)} Z`);
    return pts.join(" ");
  }, [specimen.radiusCurvatureCm, specimen.spherometerLegSpacingCm]);

  const tipGapPx = Math.max(0, contact.tipGapMm) * 16;
  const legsLiftPx = Math.max(0, contact.legsLiftMm) * 16;
  // On slab, surface height at center is 0 mm (y = 92).
  // On lens, surface height at center is spherometerSagittaMm (y = 92 - h*16).
  // On tray, surface isn't present underneath.
  const centerSurfaceY =
    surface === "lens" ? 92 - specimen.spherometerSagittaMm * 16 : 92;
  const tipY =
    surface === "tray"
      ? 92 - screwReadingMm * 16
      : centerSurfaceY - tipGapPx;
  const legFootY = 92 - legsLiftPx;

  // For main pitch+disc loupe, 1 mm = 22 px.
  // Vertical pitch scale ticks from -1 mm to +6 mm, centered dynamically so the disc bevel stays cleanly inside view!
  const loupePxPerMm = 26;
  // Put 0 mm line at y = 112 - clampedCenterShift? No, keeping pitch scale centered near screwReadingMm keeps the edge always centered at y = 76!
  const centerPitchMm = screwReadingMm;
  const edgeY = 76; // fixed viewport center where disc top surface sits? Even better: fix pitch scale ticks and scroll viewBox, OR move disc across a static pitch scale for [-1..4]!
  //Wait: if screwReadingMm goes up to 7 mm, centering the loupe camera smoothly around `screwReadingMm` means the disc bevel stays at y = 78 and the pitch scale moves past it — like looking through a real fixed magnifier attached to the disc or following the edge! Wait: if the pitch scale moves smoothly downward as the screw rises, the 0, 1, 2 mm ticks smoothly pass the disc upper edge! Let's check: when screwReadingMm = 1.03 mm, `0 mm` tick is at `78 + 1.03 * 26`, `1 mm` tick is at `78 + 0.03 * 26` (just below the top edge of the disc — i.e., `1 mm` is visible right below the disc's upper reading edge!). Wait: let's verify how a real spherometer pitch scale reads!
  // On a vertical pitch scale: `0` is in the middle, `+1, +2, +3...` go UPWARD (so +1 is ABOVE 0, +2 is ABOVE +1), and `-1, -2` go DOWNWARD.
  // When the disc is raised to `+1.03 mm`, the disc's upper reading surface sits at `+1.03 mm` (just above the `+1` tick, below the `+2` tick). Thus on screen (`y` increases downward):
  // `y_tick(m) = edgeY - (m - screwReadingMm) * loupePxPerMm`!
  // Check: at `screwReadingMm = 1.03`, `m = 1` has `y_tick(1) = 78 - (-0.03)*26 = 78.78` (barely BELOW the disc upper edge at `y = 78`!), while `m = 2` has `y_tick(2) = 78 - (0.97)*26 = 52.78` (above the disc edge!). That means the `1 mm` mark is just uncovered by the disc edge, and `2 mm` is clearly above it -> student reads `1 mm` + `3 div = 1.03 mm`!

  const pitchTicks = [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="bg-[#111318] border border-zinc-800 rounded-md overflow-hidden flex flex-col">
      {/* Header bar */}
      <div className="px-3 py-2 border-b border-zinc-800 bg-[#0c0e12] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-semibold">
            Spherometer Bench
          </span>
          <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded">
            Pitch: 1 mm • 100 Div • LC: 0.01 mm
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab("screw")}
            className={`px-2 py-1 text-[10px] font-mono uppercase tracking-wider rounded border transition-colors ${
              tab === "screw"
                ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Screw &amp; Contact
          </button>
          <button
            type="button"
            onClick={() => setTab("paper")}
            className={`px-2 py-1 text-[10px] font-mono uppercase tracking-wider rounded border transition-colors ${
              tab === "paper"
                ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Leg Paper (l)
          </button>
        </div>
      </div>

      {tab === "screw" ? (
        <div className="p-2.5 flex flex-col gap-2.5">
          {/* Surface placement selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b0d11] border border-zinc-800/80 rounded px-2.5 py-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Place Spherometer On
            </span>
            <div className="flex items-center gap-1">
              {(
                [
                  { id: "tray", label: "Bench Tray" },
                  { id: "slab", label: "Plane Glass Slab" },
                  { id: "lens", label: "Convex Lens" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSurface(item.id)}
                  className={`px-2 py-1 text-[10px] font-mono rounded border transition-colors ${
                    surface === item.id
                      ? "bg-amber-500/20 border-amber-500/60 text-amber-300 font-semibold"
                      : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Two side-by-side optical/mechanical windows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Left: Interactive Spherometer Assembly & Scale Loupe */}
            <div className="bg-[#090b0f] border border-zinc-800 rounded p-2 flex flex-col">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Pitch &amp; Circular Scale
                </span>
                <span className="text-[9px] font-mono text-zinc-500">
                  Drag / Wheel Screw
                </span>
              </div>

              <svg
                viewBox="0 0 250 185"
                className="w-full h-44 select-none cursor-ew-resize rounded bg-[#0c0f15] border border-zinc-800/70"
                onPointerDown={handleScrewPointerDown}
                onPointerMove={handleScrewPointerMove}
                onPointerUp={handleScrewPointerUp}
                onPointerCancel={handleScrewPointerUp}
                onWheel={(e) => {
                  e.preventDefault();
                  adjustScrew(e.deltaY < 0 ? 0.01 : -0.01);
                }}
              >
                <defs>
                  <linearGradient id="brassDiscGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#856a38" />
                    <stop offset="30%" stopColor="#d8b979" />
                    <stop offset="55%" stopColor="#e8cf97" />
                    <stop offset="85%" stopColor="#a78649" />
                    <stop offset="100%" stopColor="#695228" />
                  </linearGradient>
                  <linearGradient id="steelScaleGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#94a3b8" />
                    <stop offset="50%" stopColor="#cbd5e1" />
                    <stop offset="100%" stopColor="#64748b" />
                  </linearGradient>
                  <linearGradient id="knurlGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3f3f46" />
                    <stop offset="45%" stopColor="#a1a1aa" />
                    <stop offset="100%" stopColor="#27272a" />
                  </linearGradient>
                  <clipPath id="pitchWindowClip">
                    <rect x="4" y="14" width="242" height="162" rx="4" />
                  </clipPath>
                </defs>

                <g clipPath="url(#pitchWindowClip)">
                  {/* Knurled central milled screw top */}
                  <rect x="133" y="12" width="22" height="22" rx="2" fill="url(#knurlGrad)" stroke="#52525b" strokeWidth="0.8" />
                  {[-8, -4, 0, 4, 8].map((dx) => (
                    <line key={dx} x1={144 + dx} y1="13" x2={144 + dx} y2="33" stroke="#18181b" strokeWidth="1" opacity="0.65" />
                  ))}
                  {/* Threaded stem descending through disc */}
                  <rect x="140" y="34" width="8" height="145" fill="#9ca3af" />
                  {Array.from({ length: 24 }).map((_, i) => (
                    <line
                      key={i}
                      x1="140"
                      y1={36 + i * 6}
                      x2="148"
                      y2={38 + i * 6}
                      stroke="#4b5563"
                      strokeWidth="0.8"
                    />
                  ))}

                  {/* Circular Graduated Disc Rim (reading top edge sits at y = edgeY = 78) */}
                  <rect
                    x="62"
                    y={edgeY}
                    width="164"
                    height="26"
                    rx="2"
                    fill="url(#brassDiscGrad)"
                    stroke="#5c4720"
                    strokeWidth="1"
                  />
                  {/* Chamfered bright reading line at top of disc */}
                  <line x1="62" y1={edgeY} x2="226" y2={edgeY} stroke="#fef3c7" strokeWidth="1" />

                  {/* Circular scale ticks centered around alignment edge x = 62 */}
                  {/* Note: let's place the alignment index directly at the pitch-scale right bevel x = 62 */}
                  {/*Wait: x = 62 is the left edge of the brass disc, right adjacent to the pitch scale! We want ticks visible across [62..224] with div = circularDivContinuous aligned right at x = 64!*/}
                  <g>
                    {discRimTicks.map((t) => {
                      // Center alignment at x = 68 so ticks just past the bevel are visible and crisp; wait - actually if ticks only extend >= 62, left-side ticks with relX < 0 wouldn't appear on the disc if aligned at 62!
                      // Better: place the vertical Pitch Scale at x = 58..92, and let the disc extend from x = 92..236 OR align its outer rim edge at x = 92 with a reference fiducial bevel in the middle? No, physically the vertical pitch scale stands on the left edge of the disc: only divisions on the front face (right of the scale, i.e., moving from front-center toward the pitch scale) show! Even better: put the pitch scale's reference bevel at x = 96 as a slim transparent/notched vertical scale bar right in front of the left side of the disc (`x = 58..232`), so BOTH sides of the vertical scale bevel are cleanly visible!
                      const xPos = 104 + t.relX * 5.2;
                      if (xPos < 64 || xPos > 224) return null;
                      const tickH = t.label ? 12 : t.major5 ? 9 : 6;
                      return (
                        <g key={t.div}>
                          <line
                            x1={xPos}
                            y1={edgeY}
                            x2={xPos}
                            y2={edgeY + tickH}
                            stroke="#18181b"
                            strokeWidth={t.label ? 1.15 : 0.75}
                          />
                          {t.label && (
                            <text
                              x={xPos}
                              y={edgeY + 21}
                              textAnchor="middle"
                              fontSize="8.5"
                              fontFamily="monospace"
                              fontWeight="700"
                              fill="#18181b"
                            >
                              {t.div}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>

                  {/* Lower support tripod hub below disc */}
                  <path
                    d="M 118 148 L 170 148 L 210 176 L 194 176 L 158 156 L 130 156 L 94 176 L 78 176 Z"
                    fill="#334155"
                    stroke="#475569"
                    strokeWidth="0.9"
                  />
                  <rect x="134" y="104" width="20" height="44" rx="2" fill="#475569" stroke="#64748b" strokeWidth="0.8" />

                  {/* Vertical Pitch Scale mounted in front/left at x = 76..104 so its right edge at x = 104 cuts cleanly across the disc rim! */}
                  <rect
                    x="68"
                    y="14"
                    width="36"
                    height="162"
                    fill="url(#steelScaleGrad)"
                    stroke="#334155"
                    strokeWidth="1"
                    opacity="0.96"
                  />
                  {/* Right bevel index edge at x = 104 */}
                  <line x1="104" y1="14" x2="104" y2="176" stroke="#f59e0b" strokeWidth="0.9" opacity="0.7" />
                  <text x="74" y="24" fontSize="6.5" fontFamily="monospace" fill="#1e293b" fontWeight="700">
                    mm
                  </text>

                  {/* Moving pitch ticks (zero at screwReadingMm = 0 aligns with disc top edgeY) */}
                  {pitchTicks.map((m) => {
                    const yTick = edgeY - (m - centerPitchMm) * loupePxPerMm;
                    if (yTick < 18 || yTick > 172) return null;
                    return (
                      <g key={m}>
                        <line
                          x1={m === 0 ? 84 : 90}
                          y1={yTick}
                          x2={104}
                          y2={yTick}
                          stroke="#0f172a"
                          strokeWidth={m === 0 ? 1.5 : 1.0}
                        />
                        <text
                          x="87"
                          y={yTick + 3}
                          textAnchor="end"
                          fontSize="8.5"
                          fontFamily="monospace"
                          fontWeight={m === 0 ? "700" : "600"}
                          fill="#0f172a"
                        >
                          {m}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>

              {/* Fine/Coarse manual turn buttons */}
              <div className="mt-2 flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustScrew(-0.1)}
                    className="px-1.5 py-1 text-[10px] font-mono bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-200"
                    title="Lower 10 divisions"
                  >
                    −10 div
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustScrew(-0.01)}
                    className="px-1.5 py-1 text-[10px] font-mono bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-200"
                    title="Lower 1 division"
                  >
                    −1 div
                  </button>
                </div>
                <span className="text-[9px] font-mono text-zinc-500 uppercase">
                  Turn Screw
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustScrew(0.01)}
                    className="px-1.5 py-1 text-[10px] font-mono bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-200"
                    title="Raise 1 division"
                  >
                    +1 div
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustScrew(0.1)}
                    className="px-1.5 py-1 text-[10px] font-mono bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-200"
                    title="Raise 10 divisions"
                  >
                    +10 div
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Magnified Side Contact Inspection View */}
            <div className="bg-[#090b0f] border border-zinc-800 rounded p-2 flex flex-col">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  4× Screw-Tip Contact View
                </span>
                <span className="text-[9px] font-mono text-zinc-500">
                  {surface === "tray"
                    ? "In Air (Tray)"
                    : surface === "slab"
                    ? "On Plane Slab"
                    : "On Convex Lens"}
                </span>
              </div>

              <svg
                viewBox="0 0 240 150"
                className="w-full h-44 rounded bg-[#0c0f15] border border-zinc-800/70"
              >
                <defs>
                  <linearGradient id="glassSlabGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#0891b2" stopOpacity="0.16" />
                  </linearGradient>
                </defs>

                {/* Lab bench support surface */}
                <rect x="0" y="116" width="240" height="34" fill="#18181b" />
                <line x1="0" y1="116" x2="240" y2="116" stroke="#3f3f46" strokeWidth="1" />

                {/* Specimen resting on bench (plane slab or curved lens) */}
                {surface === "slab" && (
                  <g>
                    <rect
                      x="18"
                      y="92"
                      width="204"
                      height="24"
                      rx="2"
                      fill="url(#glassSlabGrad)"
                      stroke="#38bdf8"
                      strokeOpacity="0.55"
                      strokeWidth="1"
                    />
                    <line x1="20" y1="93" x2="220" y2="93" stroke="#bae6fd" strokeOpacity="0.5" strokeWidth="1" />
                  </g>
                )}

                {surface === "lens" && (
                  <g>
                    <path
                      d={contactLensPath}
                      fill="url(#glassSlabGrad)"
                      stroke="#38bdf8"
                      strokeOpacity="0.65"
                      strokeWidth="1.1"
                    />
                  </g>
                )}

                {/* Spherometer Frame + 3 Legs + Central Screw Tip */}
                <g>
                  {/* Tripod crossbars */}
                  <rect x="26" y={legFootY - 48} width="188" height="6" rx="2" fill="#475569" stroke="#64748b" strokeWidth="0.7" />
                  {/* Left outer leg */}
                  <path
                    d={`M 30 ${legFootY - 42} L 34 ${legFootY - 42} L 32 ${legFootY - 4} L 30 ${legFootY} L 28 ${legFootY - 4} Z`}
                    fill="#cbd5e1"
                  />
                  {/* Right outer leg */}
                  <path
                    d={`M 206 ${legFootY - 42} L 210 ${legFootY - 42} L 208 ${legFootY - 4} L 206 ${legFootY} L 204 ${legFootY - 4} Z`}
                    fill="#cbd5e1"
                  />
                  {/* Back third leg shown subtly off-center */}
                  <path
                    d={`M 103 ${legFootY - 42} L 106 ${legFootY - 42} L 104.5 ${legFootY - 4} L 103 ${legFootY} L 101.5 ${legFootY - 4} Z`}
                    fill="#64748b"
                    opacity="0.7"
                  />

                  {/* Central brass boss & vertical screw tip */}
                  <rect x="114" y={legFootY - 56} width="12" height="16" rx="1" fill="#d4af37" opacity="0.85" />
                  <path
                    d={`M 116 ${Math.min(legFootY - 40, tipY - 38)} L 124 ${Math.min(legFootY - 40, tipY - 38)} L 124 ${tipY - 12} L 120 ${tipY} L 116 ${tipY - 12} Z`}
                    fill="#e2e8f0"
                    stroke="#475569"
                    strokeWidth="0.7"
                  />
                </g>

                {/* Faint sight-line guide across central contact zone (purely optical backdrop, no indicator text) */}
                <line
                  x1="96"
                  y1={centerSurfaceY}
                  x2="144"
                  y2={centerSurfaceY}
                  stroke="#94a3b8"
                  strokeWidth="0.5"
                  strokeDasharray="2 3"
                  opacity="0.35"
                />
              </svg>

              <p className="mt-1.5 text-[10px] font-mono text-zinc-500 leading-tight">
                Inspect tip contact and outer legs closely; record both pitch mm and circular division.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Paper Impression & Transparent Ruler Workbench for Measuring Leg Spacing l */
        <div className="p-2.5 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b0d11] border border-zinc-800/80 rounded px-2.5 py-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setImpressionsStamped(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/60 text-amber-300"
              >
                <Printer className="w-3 h-3" />
                Press Legs on Paper
              </button>
              {impressionsStamped && (
                <button
                  type="button"
                  onClick={() => setImpressionsStamped(false)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono uppercase tracking-wider rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300"
                >
                  <Eraser className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRulerState((r) => ({ ...r, angleDeg: r.angleDeg - 15 }))}
                className="p-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-300"
                title="Rotate Ruler -15°"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setRulerState((r) => ({ ...r, angleDeg: r.angleDeg - 1 }))}
                className="px-1.5 py-0.5 text-[10px] font-mono bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-300"
              >
                -1°
              </button>
              <button
                type="button"
                onClick={() => setRulerState((r) => ({ ...r, angleDeg: r.angleDeg + 1 }))}
                className="px-1.5 py-0.5 text-[10px] font-mono bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-300"
              >
                +1°
              </button>
              <button
                type="button"
                onClick={() => setRulerState((r) => ({ ...r, angleDeg: r.angleDeg + 15 }))}
                className="p-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-300"
                title="Rotate Ruler +15°"
              >
                <RotateCw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setPaperZoom((z) => (z === 1 ? 1.8 : 1))}
                className={`ml-1 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded border ${
                  paperZoom > 1
                    ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                    : "bg-zinc-900 border-zinc-700 text-zinc-300"
                }`}
              >
                <ZoomIn className="w-3 h-3" />
                {paperZoom > 1 ? "1.8×" : "1×"}
              </button>
            </div>
          </div>

          <svg
            ref={paperSvgRef}
            viewBox={`${(420 - 420 / paperZoom) / 2} ${(320 - 320 / paperZoom) / 2} ${420 / paperZoom} ${320 / paperZoom}`}
            className="w-full h-56 rounded border border-zinc-700 bg-[#f8f7f2] select-none touch-none"
            onPointerMove={handlePaperPointerMove}
            onPointerUp={handlePaperPointerUp}
            onPointerCancel={handlePaperPointerUp}
          >
            {/* Subtle paper fiber grid */}
            <defs>
              <pattern id="paperGrain" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e5e2d9" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect x="0" y="0" width="420" height="320" fill="#f8f7f2" />
            <rect x="0" y="0" width="420" height="320" fill="url(#paperGrain)" opacity="0.55" />

            {/* Pinprick leg impressions when stamped */}
            {impressionsStamped ? (
              <g>
                {trianglePointsCm.map((pt) => {
                  const x = pt.xCm * pxPerCm;
                  const y = pt.yCm * pxPerCm;
                  return (
                    <g key={pt.label}>
                      <circle cx={x} cy={y} r="4.5" fill="none" stroke="#9ca3af" strokeWidth="0.6" strokeDasharray="1.5 1.5" />
                      <circle cx={x} cy={y} r="1.4" fill="#18181b" />
                      <text
                        x={x + 7}
                        y={y - 6}
                        fontSize="11"
                        fontFamily="monospace"
                        fontWeight="700"
                        fill="#334155"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            ) : (
              <text
                x="210"
                y="148"
                textAnchor="middle"
                fontSize="11"
                fontFamily="monospace"
                fill="#78716c"
              >
                Click &ldquo;Press Legs on Paper&rdquo; to mark tripod impressions A, B, C
              </text>
            )}

            {/* Transparent Draggable & Rotatable Millimeter Ruler (0..8 cm) */}
            <g
              transform={`translate(${rulerState.xCm * pxPerCm}, ${rulerState.yCm * pxPerCm}) rotate(${rulerState.angleDeg})`}
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => handleRulerPointerDown(e, "move")}
            >
              {/* Ruler body: 0 cm at x = 14 inside ruler, extending 8 cm */}
              <rect
                x="-12"
                y="0"
                width={8.4 * pxPerCm}
                height="44"
                rx="3"
                fill="rgba(226, 232, 240, 0.42)"
                stroke="#475569"
                strokeWidth="1"
              />
              {/* Precision top measuring edge highlight */}
              <line x1="-12" y1="0" x2={-12 + 8.4 * pxPerCm} y2="0" stroke="#0f172a" strokeWidth="0.8" />

              {/* Millimeter and Centimeter ticks (0.0 to 7.5 cm) */}
              {Array.from({ length: 76 }).map((_, mm) => {
                const x = (mm / 10) * pxPerCm;
                const isCm = mm % 10 === 0;
                const isHalfCm = mm % 5 === 0 && !isCm;
                const h = isCm ? 14 : isHalfCm ? 10 : 6;
                return (
                  <g key={mm}>
                    <line
                      x1={x}
                      y1="0"
                      x2={x}
                      y2={h}
                      stroke="#0f172a"
                      strokeWidth={isCm ? 1.1 : 0.65}
                    />
                    {isCm && (
                      <text
                        x={x}
                        y="24"
                        textAnchor="middle"
                        fontSize="9"
                        fontFamily="monospace"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        {mm / 10}
                      </text>
                    )}
                  </g>
                );
              })}

              <text
                x={7.1 * pxPerCm}
                y="37"
                fontSize="7.5"
                fontFamily="monospace"
                fill="#334155"
              >
                cm
              </text>

              {/* Rotate grab handle at right end of ruler */}
              <g
                transform={`translate(${7.95 * pxPerCm}, 22)`}
                className="cursor-pointer"
                onPointerDown={(e) => handleRulerPointerDown(e, "rotate")}
              >
                <circle r="8" fill="#f59e0b" fillOpacity="0.85" stroke="#78350f" strokeWidth="1" />
                <circle r="2.2" fill="#18181b" />
              </g>
            </g>
          </svg>

          <p className="text-[10px] font-mono text-zinc-500">
            Drag the transparent scale to align 0 cm with an impression and drag the amber end-knob to rotate. Measure AB, BC, CA manually.
          </p>
        </div>
      )}
    </div>
  );
}
