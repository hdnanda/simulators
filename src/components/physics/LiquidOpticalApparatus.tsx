"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import {
  FULL_LIQUID_DROPS,
  LiquidApparatusState,
  LiquidLensSpecimen,
} from "@/lib/liquidLensEngine";
import {
  ArrowLeftRight,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Droplets,
  Eraser,
  Lock,
  Ruler,
  Search,
  Unlock,
} from "lucide-react";

interface LiquidOpticalApparatusProps {
  specimen: LiquidLensSpecimen;
  state: LiquidApparatusState;
  onUpdateState: (patch: Partial<LiquidApparatusState>) => void;
}

type LoupeFocus = "needle" | "lens_top" | "contact";

export default function LiquidOpticalApparatus({
  specimen,
  state,
  onUpdateState,
}: LiquidOpticalApparatusProps) {
  const uid = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [scaleMounted, setScaleMounted] = useState<boolean>(false);
  const [scaleZeroHeightCm, setScaleZeroHeightCm] = useState<number>(0); // Y position of 0 cm mark relative to mirror top
  const [loupeFocus, setLoupeFocus] = useState<LoupeFocus>("needle");
  const [dropAnimating, setDropAnimating] = useState<boolean>(false);

  const dragRef = useRef<{
    target: "clamp" | "scale";
    startClientY: number;
    startValCm: number;
  } | null>(null);

  const vw = 760;
  const vh = 430;
  // Vertical coordinate mapping: mirror top surface y=0 sits at svgY = 372, 1 cm = 8.4 px (covers 0..40 cm cleanly)
  const mirrorTopSvgY = 372;
  const pxPerCm = 8.4;
  const cmToSvgY = (hCm: number) => mirrorTopSvgY - hCm * pxPerCm;

  const standAxisX = 195;
  const lensAxisX = 395;
  const scaleLeftX = 520;

  const fillFraction = Math.min(1, Math.max(0, state.liquidDrops / FULL_LIQUID_DROPS));

  const handleClampPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!state.standMounted || state.clampLocked) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      target: "clamp",
      startClientY: e.clientY,
      startValCm: state.needleHeightCm,
    };
  };

  const handleScalePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!scaleMounted) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      target: "scale",
      startClientY: e.clientY,
      startValCm: scaleZeroHeightCm,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.height <= 0) return;

    const dySvg = ((e.clientY - dragRef.current.startClientY) / rect.height) * vh;
    const mult = e.shiftKey ? 0.15 : 1.0;
    const deltaCm = (-dySvg / pxPerCm) * mult;

    if (dragRef.current.target === "clamp") {
      const nextH = Math.max(1.2, Math.min(41.5, dragRef.current.startValCm + deltaCm));
      onUpdateState({ needleHeightCm: Number(nextH.toFixed(2)) });
    } else {
      const nextS = Math.max(-5.0, Math.min(10.0, dragRef.current.startValCm + deltaCm));
      setScaleZeroHeightCm(Number(nextS.toFixed(2)));
    }
  };

  const handleSvgPointerUp = () => {
    dragRef.current = null;
  };

  const handleClampWheel = (e: React.WheelEvent) => {
    if (!state.standMounted || state.clampLocked) return;
    e.preventDefault();
    const step = e.shiftKey ? 0.01 : 0.05;
    const dir = e.deltaY < 0 ? 1 : -1;
    const nextH = Math.max(1.2, Math.min(41.5, state.needleHeightCm + dir * step));
    onUpdateState({ needleHeightCm: Number(nextH.toFixed(2)) });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!state.standMounted || state.clampLocked) return;
    const step = e.shiftKey ? 0.01 : 0.05;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      onUpdateState({ needleHeightCm: Number(Math.min(41.5, state.needleHeightCm + step).toFixed(2)) });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onUpdateState({ needleHeightCm: Number(Math.max(1.2, state.needleHeightCm - step).toFixed(2)) });
    }
  };

  const handleAddLiquidDrop = () => {
    if (!state.mirrorMounted || !state.lensMounted) return;
    setDropAnimating(true);
    setTimeout(() => setDropAnimating(false), 360);
    onUpdateState({ liquidDrops: Math.min(FULL_LIQUID_DROPS + 2, state.liquidDrops + 1) });
  };

  // Precompute Half-Metre Scale (0..50 cm)
  const scaleTicks = useMemo(() => {
    const arr: { cm: number; major: boolean; half: boolean; svgY: number }[] = [];
    for (let cm = 0; cm <= 42; cm += 0.5) {
      arr.push({
        cm,
        major: Number.isInteger(cm) && cm % 5 === 0,
        half: !Number.isInteger(cm),
        svgY: cmToSvgY(scaleZeroHeightCm + cm),
      });
    }
    return arr;
  }, [scaleZeroHeightCm]);

  // Precompute close-up loupe data (true 1 mm scale ticks centered on loupeFocus)
  const loupeCenterWorldYCm =
    loupeFocus === "needle"
      ? state.needleHeightCm
      : loupeFocus === "lens_top"
      ? specimen.centerThicknessCm
      : specimen.centerThicknessCm * 0.45;

  const loupeScaleWindow = useMemo(() => {
    const spanCm = 2.6;
    const minWorld = loupeCenterWorldYCm - spanCm / 2;
    const maxWorld = loupeCenterWorldYCm + spanCm / 2;
    const startMm = Math.floor((minWorld - scaleZeroHeightCm) * 10);
    const endMm = Math.ceil((maxWorld - scaleZeroHeightCm) * 10);
    const ticks: { mm: number; worldY: number; frac: number; isCm: boolean; isHalfCm: boolean }[] = [];

    for (let mm = startMm; mm <= endMm; mm++) {
      if (mm < 0 || mm > 500) continue;
      const worldY = scaleZeroHeightCm + mm / 10;
      const frac = 1 - (worldY - minWorld) / spanCm; // 0 = top, 1 = bottom
      ticks.push({
        mm,
        worldY,
        frac,
        isCm: mm % 10 === 0,
        isHalfCm: mm % 5 === 0 && mm % 10 !== 0,
      });
    }
    return { minWorld, maxWorld, spanCm, ticks };
  }, [loupeCenterWorldYCm, scaleZeroHeightCm]);

  const needleSvgY = cmToSvgY(state.needleHeightCm);
  const needleTipSvgX = lensAxisX + state.needleTipXCm * pxPerCm;
  const lensApPx = specimen.apertureRadiusCm * pxPerCm * 1.45; // Visual width exaggeration so curvature is clear
  const lensThickPx = Math.max(11, specimen.centerThicknessCm * pxPerCm * 1.9);

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-3 shadow-xl focus:outline-none focus:ring-1 focus:ring-amber-500/40"
    >
      {/* 1. APPARATUS SHELF (Manual Placement & Liquid Dropper Controls) */}
      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-zinc-800 pb-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-mono uppercase font-bold text-zinc-400 mr-1">
            Apparatus Shelf:
          </span>

          <button
            type="button"
            onClick={() => onUpdateState({ mirrorMounted: !state.mirrorMounted })}
            className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition ${
              state.mirrorMounted
                ? "bg-amber-500 text-black border-amber-400"
                : "bg-zinc-950 text-zinc-300 border-zinc-700 hover:bg-zinc-800"
            }`}
          >
            {state.mirrorMounted ? "Plane Mirror ✓" : "Place Plane Mirror"}
          </button>

          <button
            type="button"
            onClick={() => onUpdateState({ lensMounted: !state.lensMounted })}
            className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition ${
              state.lensMounted
                ? "bg-sky-500/20 text-sky-200 border-sky-500/60"
                : "bg-zinc-950 text-zinc-300 border-zinc-700 hover:bg-zinc-800"
            }`}
          >
            {state.lensMounted ? "Convex Lens ✓" : "Place Convex Lens"}
          </button>

          <span className="px-2 py-1 rounded text-[10px] font-mono text-zinc-300 bg-zinc-950 border border-zinc-800">
            Radius of curvature: R = {specimen.radiusCurvatureCm.toFixed(1)} cm
          </span>

          <button
            type="button"
            onClick={() => onUpdateState({ standMounted: !state.standMounted })}
            className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition ${
              state.standMounted
                ? "bg-amber-500 text-black border-amber-400"
                : "bg-zinc-950 text-zinc-300 border-zinc-700 hover:bg-zinc-800"
            }`}
          >
            {state.standMounted ? "Retort Stand & Needle ✓" : "Place Stand & Needle"}
          </button>

          <button
            type="button"
            onClick={() => setScaleMounted((s) => !s)}
            className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition flex items-center gap-1 ${
              scaleMounted
                ? "bg-emerald-600/25 text-emerald-200 border-emerald-500/60"
                : "bg-zinc-950 text-zinc-300 border-zinc-700 hover:bg-zinc-800"
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>{scaleMounted ? "Half-Metre Scale ✓" : "Half-Metre Scale"}</span>
          </button>
        </div>

        {/* Given Liquid Dropper & Wipe Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-[10px] font-mono text-zinc-300">
            <Droplets className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-bold">Given Liquid:</span>
            <button
              type="button"
              disabled={!state.mirrorMounted || !state.lensMounted}
              onClick={handleAddLiquidDrop}
              className="px-2 py-0.5 rounded bg-sky-700 hover:bg-sky-600 disabled:opacity-35 text-white font-semibold transition"
              title="Use dropper to introduce liquid between convex lens and plane mirror"
            >
              + Add Drop
            </button>
            <button
              type="button"
              disabled={state.liquidDrops === 0}
              onClick={() => onUpdateState({ liquidDrops: 0 })}
              className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-35 text-zinc-200 flex items-center gap-1 transition"
              title="Remove liquid and dry the lens-mirror gap"
            >
              <Eraser className="w-3 h-3" />
              <span>Wipe Dry</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. VERTICAL WORKBENCH + MAGNIFIED INSPECTION COLUMN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Main Vertical Optical Apparatus Side View */}
        <div className="lg:col-span-8 relative rounded-lg bg-[#0d1016] border border-zinc-800 overflow-hidden">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${vw} ${vh}`}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerLeave={handleSvgPointerUp}
            onPointerCancel={handleSvgPointerUp}
            className="w-full h-auto block select-none touch-none"
          >
            <defs>
              <linearGradient id={`steel-rod-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#64748b" />
                <stop offset="35%" stopColor="#f8fafc" />
                <stop offset="70%" stopColor="#cbd5e1" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>

              <linearGradient id={`mirror-edge-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#94a3b8" />
                <stop offset="50%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>

              <linearGradient id={`lens-body-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.62" />
                <stop offset="50%" stopColor="#bae6fd" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.58" />
              </linearGradient>

              <linearGradient id={`liquid-fill-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.65" />
              </linearGradient>
            </defs>

            {/* Lab room background & heavy wooden/slate optical table */}
            <rect x="0" y="0" width={vw} height={vh} fill="#101319" />
            <rect x="0" y={mirrorTopSvgY + 12} width={vw} height={vh - (mirrorTopSvgY + 12)} fill="#18191e" />
            <line x1="0" y1={mirrorTopSvgY + 12} x2={vw} y2={mirrorTopSvgY + 12} stroke="#3f3f46" strokeWidth="1.5" />

            {/* Subtle Center Optical Vertical Axis through Lens/Mirror (not a distance hint) */}
            <line
              x1={lensAxisX}
              y1="20"
              x2={lensAxisX}
              y2={mirrorTopSvgY}
              stroke="rgba(148,163,184,0.14)"
              strokeDasharray="4 6"
              strokeWidth="1"
            />

            {/* GIVEN LIQUID BOTTLE ON RIGHT SHELF */}
            <g transform="translate(650, 314)">
              {/* Dropper pipette sitting beside/above bottle */}
              <rect x="8" y="-32" width="12" height="16" rx="4" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
              <polygon points="11,-16 17,-16 15,6 13,6" fill="rgba(224,242,254,0.65)" stroke="#94a3b8" strokeWidth="0.9" />
              {/* Reagent bottle */}
              <rect x="-18" y="6" width="64" height="64" rx="5" fill="rgba(186,230,253,0.18)" stroke="#64748b" strokeWidth="1.4" />
              <rect x="-14" y="24" width="56" height="42" rx="2" fill="rgba(56,189,248,0.28)" />
              <rect x="-14" y="32" width="56" height="22" fill="#f5f2ea" stroke="#94a3b8" strokeWidth="0.8" />
              <text x="14" y="42" fill="#0f172a" fontSize="6.5" fontFamily="monospace" fontWeight="800" textAnchor="middle">
                GIVEN
              </text>
              <text x="14" y="50" fill="#0f172a" fontSize="6.5" fontFamily="monospace" fontWeight="800" textAnchor="middle">
                LIQUID
              </text>
            </g>

            {/* Falling droplet animation into lens-mirror interface */}
            {dropAnimating && (
              <circle cx={lensAxisX - lensApPx * 0.68} cy={mirrorTopSvgY - 12} r="3.5" fill="#38bdf8" />
            )}

            {/* PLANE MIRROR HORIZONTALLY ON TABLE */}
            {state.mirrorMounted && (
              <g>
                {/* Mirror backing casing */}
                <rect
                  x={lensAxisX - lensApPx * 1.18}
                  y={mirrorTopSvgY + 4}
                  width={lensApPx * 2.36}
                  height="8"
                  rx="2"
                  fill="#18181b"
                  stroke="#3f3f46"
                  strokeWidth="1"
                />
                {/* Silvered flat glass reflecting surface (top face exactly at mirrorTopSvgY) */}
                <rect
                  x={lensAxisX - lensApPx * 1.14}
                  y={mirrorTopSvgY}
                  width={lensApPx * 2.28}
                  height="4"
                  rx="1"
                  fill={`url(#mirror-edge-${uid})`}
                  stroke="#64748b"
                  strokeWidth="0.8"
                />
              </g>
            )}

            {/* PLANO-CONCAVE LIQUID LAYER FILLING CURVED WEDGE BENEATH LENS */}
            {state.mirrorMounted && state.lensMounted && fillFraction > 0 && (() => {
              const halfW = lensApPx * (0.42 + fillFraction * 0.56);
              const edgeDropY = mirrorTopSvgY - lensThickPx * 0.36 * (0.4 + fillFraction * 0.6);
              const dLiq = `M ${lensAxisX - halfW} ${mirrorTopSvgY} L ${lensAxisX + halfW} ${mirrorTopSvgY} L ${
                lensAxisX + halfW
              } ${edgeDropY} Q ${lensAxisX} ${mirrorTopSvgY + 1.5} ${lensAxisX - halfW} ${edgeDropY} Z`;
              return (
                <path
                  d={dLiq}
                  fill={`url(#liquid-fill-${uid})`}
                  stroke="#38bdf8"
                  strokeWidth="0.9"
                />
              );
            })()}

            {/* BICONVEX GLASS LENS RESTING ON PLANE MIRROR */}
            {state.lensMounted && (() => {
              const baseY = state.mirrorMounted ? mirrorTopSvgY : mirrorTopSvgY + 6;
              const edgeH = 4;
              const curveSag = (lensThickPx - edgeH) / 2;
              const midY = baseY - lensThickPx / 2;
              const dLens = `M ${lensAxisX - lensApPx} ${midY - edgeH / 2} Q ${lensAxisX} ${
                midY - edgeH / 2 - curveSag * 2
              } ${lensAxisX + lensApPx} ${midY - edgeH / 2} L ${lensAxisX + lensApPx} ${
                midY + edgeH / 2
              } Q ${lensAxisX} ${baseY} ${lensAxisX - lensApPx} ${midY + edgeH / 2} Z`;
              return (
                <g>
                  <path
                    d={dLens}
                    fill={`url(#lens-body-${uid})`}
                    stroke="#7dd3fc"
                    strokeWidth="1.4"
                  />
                  {/* Subtle curved glass reflection */}
                  <path
                    d={`M ${lensAxisX - lensApPx * 0.55} ${midY - 3} Q ${lensAxisX} ${
                      midY - curveSag * 1.4
                    } ${lensAxisX + lensApPx * 0.45} ${midY - 4}`}
                    fill="none"
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  {/* Small neutral lens specification plate on bench beside lens */}
                  <g transform={`translate(${lensAxisX}, ${mirrorTopSvgY + 26})`}>
                    <rect
                      x="-96"
                      y="-9"
                      width="192"
                      height="18"
                      rx="3"
                      fill="#0f1218"
                      stroke="#3f3f46"
                      strokeWidth="0.9"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fontSize="9.2"
                      fontFamily="monospace"
                      fill="#d4d4d8"
                    >
                      Radius of curvature: R = {specimen.radiusCurvatureCm.toFixed(1)} cm
                    </text>
                  </g>
                </g>
              );
            })()}

            {/* RETORT STAND, SLIDING CLAMP & HORIZONTAL OPTICAL NEEDLE */}
            {state.standMounted && (
              <g>
                {/* Heavy dark cast-iron stand base */}
                <rect
                  x={standAxisX - 58}
                  y={mirrorTopSvgY + 2}
                  width="116"
                  height="11"
                  rx="2"
                  fill="#27272a"
                  stroke="#09090b"
                  strokeWidth="1.2"
                />
                {/* Vertical steel pillar rod */}
                <rect
                  x={standAxisX - 4.5}
                  y="14"
                  width="9"
                  height={mirrorTopSvgY - 12}
                  fill={`url(#steel-rod-${uid})`}
                  stroke="#334155"
                  strokeWidth="0.7"
                />

                {/* Movable Bosshead Clamp & Horizontal Needle */}
                <g
                  onPointerDown={handleClampPointerDown}
                  onWheel={handleClampWheel}
                  style={{ cursor: state.clampLocked ? "not-allowed" : "ns-resize" }}
                >
                  {/* Generous vertical drag hitbox */}
                  <rect
                    x={standAxisX - 24}
                    y={needleSvgY - 22}
                    width="260"
                    height="44"
                    fill="transparent"
                  />

                  {/* Bosshead clamp block around vertical rod */}
                  <rect
                    x={standAxisX - 13}
                    y={needleSvgY - 10}
                    width="26"
                    height="20"
                    rx="2.5"
                    fill="#18181b"
                    stroke={state.clampLocked ? "#f59e0b" : "#52525b"}
                    strokeWidth="1.4"
                  />
                  {/* Knurled clamp locking screw */}
                  <circle
                    cx={standAxisX - 18}
                    cy={needleSvgY}
                    r="4.2"
                    fill={state.clampLocked ? "#f59e0b" : "#cbd5e1"}
                    stroke="#1e293b"
                    strokeWidth="1"
                  />

                  {/* Clamp support arm & horizontal metallic needle pointing RIGHT */}
                  <rect
                    x={standAxisX + 13}
                    y={needleSvgY - 3}
                    width={Math.max(24, needleTipSvgX - 90 - (standAxisX + 13))}
                    height="6"
                    fill="#3f3f46"
                    stroke="#18181b"
                    strokeWidth="0.7"
                  />
                  {/* Needle holder sleeve */}
                  <rect
                    x={needleTipSvgX - 98}
                    y={needleSvgY - 5}
                    width="20"
                    height="10"
                    rx="1.5"
                    fill="#27272a"
                    stroke="#71717a"
                    strokeWidth="0.8"
                  />
                  {/* Slender Horizontal Metallic Needle Body */}
                  <rect
                    x={needleTipSvgX - 78}
                    y={needleSvgY - 2.1}
                    width="60"
                    height="4.2"
                    fill="#cbd5e1"
                    stroke="#334155"
                    strokeWidth="0.5"
                  />
                  {/* Pointed Needle Tip Above Lens */}
                  <polygon
                    points={`${needleTipSvgX - 18},${needleSvgY - 2.1} ${needleTipSvgX - 18},${
                      needleSvgY + 2.1
                    } ${needleTipSvgX},${needleSvgY}`}
                    fill="#f8fafc"
                    stroke="#334155"
                    strokeWidth="0.5"
                  />
                </g>
              </g>
            )}

            {/* MOVABLE VERTICAL HALF-METRE SCALE (0-50 CM, 1 MM SUBDIVISIONS IN LOUPE) */}
            {scaleMounted && (
              <g
                onPointerDown={handleScalePointerDown}
                style={{ cursor: "ns-resize" }}
              >
                <rect
                  x={scaleLeftX - 4}
                  y="14"
                  width="44"
                  height={vh - 20}
                  fill="transparent"
                />
                {/* Wooden/acrylic half-metre ruler body */}
                <rect
                  x={scaleLeftX}
                  y={cmToSvgY(scaleZeroHeightCm + 42) - 8}
                  width="34"
                  height={cmToSvgY(scaleZeroHeightCm) - cmToSvgY(scaleZeroHeightCm + 42) + 16}
                  rx="2"
                  fill="#e7d7b8"
                  stroke="#927549"
                  strokeWidth="1.2"
                />
                {scaleTicks.map((t) => {
                  if (t.svgY < 16 || t.svgY > vh - 16) return null;
                  const len = t.major ? 14 : t.half ? 9 : 6;
                  return (
                    <g key={t.cm}>
                      <line
                        x1={scaleLeftX}
                        y1={t.svgY}
                        x2={scaleLeftX + len}
                        y2={t.svgY}
                        stroke="#1c1917"
                        strokeWidth={t.major ? 1.2 : t.half ? 0.85 : 0.55}
                      />
                      {t.major && (
                        <text
                          x={scaleLeftX + 17}
                          y={t.svgY + 2.5}
                          fill="#1c1917"
                          fontSize="7.5"
                          fontFamily="monospace"
                          fontWeight="700"
                        >
                          {t.cm}
                        </text>
                      )}
                    </g>
                  );
                })}
                {/* Subtle alignment guide wire from needle tip horizontally toward scale when scale active */}
                {state.standMounted && (
                  <line
                    x1={needleTipSvgX + 4}
                    y1={needleSvgY}
                    x2={scaleLeftX - 2}
                    y2={needleSvgY}
                    stroke="rgba(245, 158, 11, 0.35)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                )}
              </g>
            )}
          </svg>
        </div>

        {/* Close-Up Contact & Millimeter Scale Loupe Panel */}
        <div className="lg:col-span-4 bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1.5 border-b border-zinc-800 pb-1.5">
            <span className="text-[11px] font-mono font-bold text-amber-300 flex items-center gap-1">
              <Search className="w-3.5 h-3.5" />
              <span>Close-Up Inspection Loupe</span>
            </span>
          </div>

          {/* Loupe Target Selector */}
          <div className="grid grid-cols-3 gap-1 text-[10px] font-mono">
            {[
              { id: "needle" as const, label: "Needle Scale" },
              { id: "lens_top" as const, label: "Lens Top" },
              { id: "contact" as const, label: "Lens–Mirror" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLoupeFocus(item.id)}
                className={`py-1 px-1.5 rounded border transition ${
                  loupeFocus === item.id
                    ? "bg-amber-500 text-black border-amber-400 font-bold"
                    : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Magnified View SVG */}
          <svg
            viewBox="0 0 280 230"
            className="w-full flex-1 rounded border border-zinc-700 bg-[#12161d] block"
          >
            {loupeFocus === "contact" ? (
              <g>
                {/* Magnified 5x Cross-section of Convex Lens Bottom, Plane Mirror & Meniscus */}
                <rect x="0" y="176" width="280" height="54" fill="#18191e" />
                {state.mirrorMounted && (
                  <>
                    <rect x="20" y="166" width="240" height="10" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
                    <line x1="20" y1="166" x2="260" y2="166" stroke="#f8fafc" strokeWidth="1.5" />
                  </>
                )}

                {/* Magnified Liquid Filling Curved Gap */}
                {state.mirrorMounted && state.lensMounted && fillFraction > 0 && (() => {
                  const hw = 105 * (0.35 + fillFraction * 0.65);
                  const topEdgeY = 166 - 38 * (0.4 + fillFraction * 0.6);
                  return (
                    <path
                      d={`M ${140 - hw} 166 L ${140 + hw} 166 L ${140 + hw} ${topEdgeY} Q 140 168 ${
                        140 - hw
                      } ${topEdgeY} Z`}
                      fill="rgba(56, 189, 248, 0.48)"
                      stroke="#38bdf8"
                      strokeWidth="1.1"
                    />
                  );
                })()}

                {/* Magnified Curved Convex Glass Lens Resting on Mirror */}
                {state.lensMounted && (
                  <path
                    d="M 24 102 Q 140 52 256 102 L 256 122 Q 140 172 24 122 Z"
                    fill="rgba(186, 230, 253, 0.42)"
                    stroke="#7dd3fc"
                    strokeWidth="1.6"
                  />
                )}

                {/* Scale edge on right when mounted */}
                {scaleMounted && (
                  <g>
                    <rect x="225" y="0" width="55" height="230" fill="#e7d7b8" stroke="#927549" />
                    {loupeScaleWindow.ticks.map((t) => {
                      const y = t.frac * 230;
                      const len = t.isCm ? 24 : t.isHalfCm ? 16 : 9;
                      return (
                        <g key={t.mm}>
                          <line x1="225" y1={y} x2={225 + len} y2={y} stroke="#1c1917" strokeWidth={t.isCm ? 1.5 : 0.8} />
                          {t.isCm && (
                            <text x="254" y={y + 3} fill="#1c1917" fontSize="10" fontFamily="monospace" fontWeight="800">
                              {Math.round(t.mm / 10)}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                )}
              </g>
            ) : (
              /* Magnified 1 mm Scale Reading for Needle Height or Upper Lens Surface */
              <g>
                {/* Reference horizontal pointer line across center of loupe */}
                {loupeFocus === "needle" && state.standMounted && (
                  <g>
                    <line x1="16" y1="115" x2="178" y2="115" stroke="#f8fafc" strokeWidth="2.5" />
                    <polygon points="154,111 154,119 178,115" fill="#f8fafc" />
                    <line x1="178" y1="115" x2="210" y2="115" stroke="#f59e0b" strokeDasharray="3 2" strokeWidth="1" />
                  </g>
                )}

                {loupeFocus === "lens_top" && state.lensMounted && (
                  <g>
                    <path
                      d="M 10 155 Q 100 85 186 155 L 186 230 L 10 230 Z"
                      fill="rgba(186, 230, 253, 0.36)"
                      stroke="#7dd3fc"
                      strokeWidth="1.5"
                    />
                    <line x1="100" y1="115" x2="180" y2="115" stroke="#7dd3fc" strokeDasharray="3 2" strokeWidth="1" />
                  </g>
                )}

                {scaleMounted ? (
                  <g>
                    <rect x="180" y="0" width="100" height="230" fill="#e7d7b8" stroke="#927549" strokeWidth="1.5" />
                    {loupeScaleWindow.ticks.map((t) => {
                      const y = t.frac * 230;
                      const len = t.isCm ? 34 : t.isHalfCm ? 23 : 13;
                      return (
                        <g key={t.mm}>
                          <line
                            x1="180"
                            y1={y}
                            x2={180 + len}
                            y2={y}
                            stroke="#1c1917"
                            strokeWidth={t.isCm ? 1.8 : t.isHalfCm ? 1.2 : 0.75}
                          />
                          {t.isCm && (
                            <text
                              x="224"
                              y={y + 4}
                              fill="#0f172a"
                              fontSize="13"
                              fontFamily="monospace"
                              fontWeight="800"
                            >
                              {Math.round(t.mm / 10)}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                ) : (
                  <text x="140" y="115" fill="#71717a" fontSize="11" fontFamily="monospace" textAnchor="middle">
                    Enable Half-Metre Scale to read mm
                  </text>
                )}
              </g>
            )}
          </svg>

          {/* Scale Vertical Zero Adjust when Scale is Mounted */}
          {scaleMounted && (
            <div className="flex items-center justify-between gap-1 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-[10px] font-mono">
              <span className="text-zinc-400">Scale Pos:</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setScaleZeroHeightCm((s) => Number(Math.max(-5, s - 0.1).toFixed(2)))}
                  className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-200"
                >
                  Down
                </button>
                <button
                  type="button"
                  onClick={() => setScaleZeroHeightCm(0)}
                  className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded text-amber-300"
                >
                  Base
                </button>
                <button
                  type="button"
                  onClick={() => setScaleZeroHeightCm((s) => Number(Math.min(10, s + 0.1).toFixed(2)))}
                  className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-200"
                >
                  Up
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. FINE NEEDLE & CLAMP MECHANICAL ADJUSTMENT STRIP (Zero numeric distances!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-zinc-950 border border-zinc-800 rounded-lg p-2 items-center text-[11px] font-mono min-w-0">
        <div className="flex items-center justify-between gap-1 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 min-w-0">
          <span className="text-zinc-400 flex items-center gap-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
            <span>Vertical Screw:</span>
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              disabled={!state.standMounted || state.clampLocked}
              onClick={() =>
                onUpdateState({ needleHeightCm: Number(Math.max(1.2, state.needleHeightCm - 0.1).toFixed(2)) })
              }
              className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-35 rounded text-zinc-200"
              title="Move down coarse (-1 mm)"
            >
              ↓↓
            </button>
            <button
              type="button"
              disabled={!state.standMounted || state.clampLocked}
              onClick={() =>
                onUpdateState({ needleHeightCm: Number(Math.max(1.2, state.needleHeightCm - 0.01).toFixed(2)) })
              }
              className="p-0.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-35 rounded text-zinc-200"
              title="Fine down (-0.1 mm)"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!state.standMounted || state.clampLocked}
              onClick={() =>
                onUpdateState({ needleHeightCm: Number(Math.min(41.5, state.needleHeightCm + 0.01).toFixed(2)) })
              }
              className="p-0.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-35 rounded text-zinc-200"
              title="Fine up (+0.1 mm)"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!state.standMounted || state.clampLocked}
              onClick={() =>
                onUpdateState({ needleHeightCm: Number(Math.min(41.5, state.needleHeightCm + 0.1).toFixed(2)) })
              }
              className="px-1.5 py-0.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-35 rounded text-zinc-200"
              title="Move up coarse (+1 mm)"
            >
              ↑↑
            </button>
          </div>
        </div>

        {/* Horizontal Tip Position inside Clamp (X) */}
        <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 min-w-0">
          <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
          <span className="text-zinc-400 whitespace-nowrap">Needle X:</span>
          <input
            type="range"
            min={-2.5}
            max={2.5}
            step={0.05}
            disabled={!state.standMounted}
            value={state.needleTipXCm}
            onChange={(e) => onUpdateState({ needleTipXCm: parseFloat(e.target.value) })}
            aria-label="Needle Horizontal Alignment X"
            className="w-full min-w-0 accent-amber-500 h-1.5 cursor-pointer disabled:opacity-40"
          />
        </div>

        {/* Transverse Needle Offset (Z) */}
        <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 min-w-0">
          <ArrowLeftRight className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
          <span className="text-zinc-400 whitespace-nowrap">Needle Z:</span>
          <input
            type="range"
            min={-1.5}
            max={1.5}
            step={0.04}
            disabled={!state.standMounted}
            value={state.needleTipZCm}
            onChange={(e) => onUpdateState({ needleTipZCm: parseFloat(e.target.value) })}
            aria-label="Needle Transverse Alignment Z"
            className="w-full min-w-0 accent-amber-500 h-1.5 cursor-pointer disabled:opacity-40"
          />
        </div>

        {/* Clamp Lock Toggle */}
        <button
          type="button"
          disabled={!state.standMounted}
          onClick={() => onUpdateState({ clampLocked: !state.clampLocked })}
          className={`py-1.5 px-2.5 rounded border flex items-center justify-center gap-1.5 transition ${
            state.clampLocked
              ? "bg-amber-500/20 text-amber-300 border-amber-500/60"
              : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-800"
          } disabled:opacity-40`}
        >
          {state.clampLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          <span>{state.clampLocked ? "Clamp Locked" : "Clamp Unlocked"}</span>
        </button>
      </div>
    </div>
  );
}
