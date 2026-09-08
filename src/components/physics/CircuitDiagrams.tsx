"use client";

import React from "react";
import { ExperimentId } from "@/types/physics";

interface CircuitDiagramProps {
  experimentId: ExperimentId;
  activeCurrent?: number; // Amps or status
  keyClosed?: boolean;
  shuntKeyClosed?: boolean;
}

export default function CircuitDiagrams({
  experimentId,
  activeCurrent = 0.5,
  keyClosed = true,
  shuntKeyClosed = false,
}: CircuitDiagramProps) {
  const isCurrentFlowing = keyClosed && activeCurrent > 0;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-lg w-full">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isCurrentFlowing ? "bg-emerald-400 animate-pulse" : "bg-zinc-600"}`} />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-300">
            Section 1: Standard CBSE / ISC Circuit Schematic
          </span>
        </div>
        <span className="text-[10px] font-mono text-zinc-500">
          Schematic Symbols: Battery ( | ı ), Key ( • ), Rheostat ( Rh ), Meters ( Ⓐ Ⓥ Ⓖ )
        </span>
      </div>

      <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 flex items-center justify-center overflow-x-auto shadow-inner">
        {/* Render appropriate schematic based on experimentId */}
        {experimentId === "exp1_resistivity" && (
          <svg width="600" height="220" viewBox="0 0 600 220" className="overflow-visible select-none">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f59e0b" />
              </marker>
            </defs>

            {/* Main Series Loop: Battery -> Key -> Rheostat -> Ammeter -> Test Wire -> return */}
            <path
              d="M 60 160 L 60 70 L 160 70"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="2"
            />
            {/* Current Arrow on top left */}
            {isCurrentFlowing && (
              <line x1="100" y1="70" x2="115" y2="70" stroke="#f59e0b" strokeWidth="2" markerEnd="url(#arrow)" />
            )}

            {/* Battery Symbol at bottom (Left = +, Right = -) */}
            <g transform="translate(60, 160)">
              <line x1="0" y1="0" x2="40" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              {/* Long thin line (+) */}
              <line x1="40" y1="-14" x2="40" y2="14" stroke="#f59e0b" strokeWidth="2.5" />
              <text x="35" y="-18" fill="#f59e0b" fontSize="10" fontFamily="monospace">+</text>
              {/* Short thick line (-) */}
              <line x1="50" y1="-8" x2="50" y2="8" stroke="#cbd5e1" strokeWidth="4" />
              {/* Second cell */}
              <line x1="50" y1="0" x2="65" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              <line x1="65" y1="-14" x2="65" y2="14" stroke="#f59e0b" strokeWidth="2.5" />
              <line x1="75" y1="-8" x2="75" y2="8" stroke="#cbd5e1" strokeWidth="4" />
              <text x="78" y="-18" fill="#94a3b8" fontSize="10" fontFamily="monospace">-</text>
              <line x1="75" y1="0" x2="120" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              <text x="58" y="30" fill="#94a3b8" fontSize="11" fontFamily="monospace" textAnchor="middle">Battery (E)</text>
            </g>

            {/* One-way Plug Key K */}
            <g transform="translate(180, 160)">
              <line x1="0" y1="0" x2="20" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              {/* Key brackets */}
              <path d="M 25 -8 C 21 -4 21 4 25 8" fill="none" stroke="#cbd5e1" strokeWidth="2" />
              {/* Plug dot */}
              <circle cx="28" cy="0" r="3" fill={keyClosed ? "#10b981" : "none"} stroke="#10b981" strokeWidth="1.5" />
              <path d="M 31 -8 C 35 -4 35 4 31 8" fill="none" stroke="#cbd5e1" strokeWidth="2" />
              <line x1="36" y1="0" x2="60" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              <text x="28" y="24" fill="#94a3b8" fontSize="11" fontFamily="monospace" textAnchor="middle">Key (K)</text>
            </g>

            {/* Rheostat (Rh) */}
            <g transform="translate(240, 160)">
              <line x1="0" y1="0" x2="30" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              {/* Resistor zig-zag */}
              <path d="M 30 0 L 35 -6 L 45 6 L 55 -6 L 65 6 L 75 -6 L 85 6 L 95 -6 L 100 0" fill="none" stroke="#cbd5e1" strokeWidth="2" />
              {/* Arrow slider on rheostat */}
              <line x1="50" y1="18" x2="75" y2="2" stroke="#f59e0b" strokeWidth="1.8" markerEnd="url(#arrow)" />
              <line x1="100" y1="0" x2="300" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              <line x1="540" y1="160" x2="540" y2="70" stroke="#cbd5e1" strokeWidth="2" />
              <text x="65" y="32" fill="#94a3b8" fontSize="11" fontFamily="monospace" textAnchor="middle">Rheostat (Rh)</text>
            </g>

            {/* Ammeter Circle (A) */}
            <g transform="translate(200, 70)">
              <circle cx="0" cy="0" r="18" fill="#18181b" stroke="#38bdf8" strokeWidth="2" />
              <text x="0" y="5" fill="#38bdf8" fontSize="14" fontWeight="bold" fontFamily="monospace" textAnchor="middle">A</text>
              <text x="-25" y="-6" fill="#f59e0b" fontSize="10" fontFamily="monospace">+</text>
              <text x="20" y="-6" fill="#94a3b8" fontSize="10" fontFamily="monospace">-</text>
              <line x1="18" y1="0" x2="60" y2="0" stroke="#cbd5e1" strokeWidth="2" />
            </g>

            {/* Test Resistance Wire (R) between terminals P and Q */}
            <g transform="translate(260, 70)">
              {/* Terminal P */}
              <circle cx="0" cy="0" r="4" fill="#f59e0b" />
              <text x="0" y="-10" fill="#f59e0b" fontSize="10" fontFamily="monospace" textAnchor="middle">P</text>

              {/* Wire Zigzag */}
              <path d="M 0 0 L 15 0 L 25 -10 L 45 10 L 65 -10 L 85 10 L 105 -10 L 125 10 L 135 0 L 150 0" fill="none" stroke="#f59e0b" strokeWidth="2.5" />
              <text x="75" y="-16" fill="#f59e0b" fontSize="11" fontFamily="monospace" textAnchor="middle" fontWeight="bold">Test Wire (Resistance R)</text>

              {/* Terminal Q */}
              <circle cx="150" cy="0" r="4" fill="#f59e0b" />
              <text x="150" y="-10" fill="#f59e0b" fontSize="10" fontFamily="monospace" textAnchor="middle">Q</text>
              <line x1="150" y1="0" x2="280" y2="0" stroke="#cbd5e1" strokeWidth="2" />
            </g>

            {/* Voltmeter Connected in Parallel across P and Q */}
            <g transform="translate(260, 70)">
              {/* Left drop wire from P */}
              <line x1="0" y1="0" x2="0" y2="-40" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="0" y1="-40" x2="55" y2="-40" stroke="#cbd5e1" strokeWidth="1.8" />

              {/* Voltmeter Circle (V) */}
              <circle cx="75" cy="-40" r="18" fill="#18181b" stroke="#34d399" strokeWidth="2" />
              <text x="75" y="-35" fill="#34d399" fontSize="14" fontWeight="bold" fontFamily="monospace" textAnchor="middle">V</text>
              <text x="50" y="-46" fill="#f59e0b" fontSize="10" fontFamily="monospace">+</text>
              <text x="96" y="-46" fill="#94a3b8" fontSize="10" fontFamily="monospace">-</text>

              {/* Right return wire to Q */}
              <line x1="95" y1="-40" x2="150" y2="-40" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="150" y1="-40" x2="150" y2="0" stroke="#cbd5e1" strokeWidth="1.8" />
            </g>
          </svg>
        )}

        {experimentId === "exp2_meter_bridge" && (
          <svg width="600" height="230" viewBox="0 0 600 230" className="overflow-visible select-none">
            <defs>
              <marker id="jockey-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
              </marker>
            </defs>

            {/* Meter Bridge Wooden Board & 1-meter wire */}
            <rect x="50" y="90" width="500" height="40" fill="#2d1c13" rx="4" stroke="#5c3a21" strokeWidth="1.5" />
            {/* Stretched Wire A to B */}
            <line x1="80" y1="110" x2="520" y2="110" stroke="#e2e8f0" strokeWidth="2" />
            <text x="65" y="114" fill="#fbbf24" fontSize="12" fontFamily="monospace" fontWeight="bold">A (0)</text>
            <text x="525" y="114" fill="#fbbf24" fontSize="12" fontFamily="monospace" fontWeight="bold">B (100)</text>

            {/* Left Gap: Unknown Resistor X */}
            <g transform="translate(130, 45)">
              <rect x="0" y="0" width="80" height="26" fill="#18181b" stroke="#f59e0b" strokeWidth="1.5" rx="3" />
              <text x="40" y="17" fill="#f59e0b" fontSize="11" fontFamily="monospace" fontWeight="bold" textAnchor="middle">Unknown (X)</text>
              {/* Connecting leads */}
              <line x1="0" y1="13" x2="-50" y2="13" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="-50" y1="13" x2="-50" y2="65" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="80" y1="13" x2="130" y2="13" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="130" y1="13" x2="130" y2="65" stroke="#cbd5e1" strokeWidth="1.8" />
            </g>

            {/* Right Gap: Known Resistance Box R */}
            <g transform="translate(390, 45)">
              <rect x="0" y="0" width="80" height="26" fill="#18181b" stroke="#38bdf8" strokeWidth="1.5" rx="3" />
              <text x="40" y="17" fill="#38bdf8" fontSize="11" fontFamily="monospace" fontWeight="bold" textAnchor="middle">Box (R)</text>
              {/* Connecting leads */}
              <line x1="0" y1="13" x2="-50" y2="13" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="-50" y1="13" x2="-50" y2="65" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="80" y1="13" x2="130" y2="13" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="130" y1="13" x2="130" y2="65" stroke="#cbd5e1" strokeWidth="1.8" />
            </g>

            {/* Central Terminal D connected to Galvanometer and Jockey */}
            <circle cx="300" cy="110" r="5" fill="#f59e0b" />
            <text x="300" y="100" fill="#f59e0b" fontSize="11" fontFamily="monospace" textAnchor="middle">D</text>

            {/* Galvanometer Circle (G) */}
            <g transform="translate(300, 150)">
              <line x1="0" y1="-40" x2="0" y2="-15" stroke="#cbd5e1" strokeWidth="1.8" />
              <circle cx="0" cy="0" r="16" fill="#18181b" stroke="#a78bfa" strokeWidth="2" />
              <text x="0" y="4" fill="#a78bfa" fontSize="13" fontWeight="bold" fontFamily="monospace" textAnchor="middle">G</text>
              {/* Flexible wire to jockey */}
              <path d="M 0 16 Q -20 30 -40 10" fill="none" stroke="#cbd5e1" strokeWidth="1.8" />
              {/* Jockey Arrow tapping on wire at point J */}
              <line x1="-40" y1="10" x2="-60" y2="-30" stroke="#ef4444" strokeWidth="2" markerEnd="url(#jockey-arrow)" />
              <text x="-65" y="-35" fill="#ef4444" fontSize="10" fontFamily="monospace" fontWeight="bold">Jockey (J)</text>
            </g>

            {/* External Battery & Key connected across A and B */}
            <path d="M 80 110 L 80 190 L 250 190" fill="none" stroke="#cbd5e1" strokeWidth="1.8" />
            {/* Battery */}
            <g transform="translate(250, 190)">
              <line x1="0" y1="-10" x2="0" y2="10" stroke="#f59e0b" strokeWidth="2" />
              <line x1="8" y1="-6" x2="8" y2="6" stroke="#cbd5e1" strokeWidth="3.5" />
              <line x1="8" y1="0" x2="40" y2="0" stroke="#cbd5e1" strokeWidth="1.8" />
              <text x="20" y="22" fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="middle">Battery (E)</text>
            </g>
            {/* Key */}
            <g transform="translate(320, 190)">
              <circle cx="10" cy="0" r="2.5" fill="#10b981" />
              <circle cx="20" cy="0" r="2.5" fill="#10b981" />
              <line x1="0" y1="0" x2="30" y2="0" stroke="#cbd5e1" strokeWidth="1.8" />
              <text x="15" y="22" fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="middle">Key (K)</text>
            </g>
            <path d="M 350 190 L 520 190 L 520 110" fill="none" stroke="#cbd5e1" strokeWidth="1.8" />
          </svg>
        )}

        {experimentId === "exp3_series_parallel" && (
          <svg width="600" height="230" viewBox="0 0 600 230" className="overflow-visible select-none">
            <defs>
              <marker id="jockey-arrow3" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#ef4444" />
              </marker>
            </defs>

            {/* Meter Bridge Body */}
            <rect x="50" y="90" width="500" height="40" fill="#2d1c13" rx="4" stroke="#5c3a21" strokeWidth="1.5" />
            <line x1="80" y1="110" x2="520" y2="110" stroke="#e2e8f0" strokeWidth="2" />
            <text x="65" y="114" fill="#fbbf24" fontSize="12" fontFamily="monospace" fontWeight="bold">A</text>
            <text x="525" y="114" fill="#fbbf24" fontSize="12" fontFamily="monospace" fontWeight="bold">B</text>

            {/* Left Gap: Combination or Individual Resistors R1 / R2 */}
            <g transform="translate(130, 45)">
              <rect x="0" y="0" width="85" height="26" fill="#18181b" stroke="#f59e0b" strokeWidth="1.5" rx="3" />
              <text x="42" y="17" fill="#f59e0b" fontSize="11" fontFamily="monospace" fontWeight="bold" textAnchor="middle">R₁ / R₂ / Comb.</text>
              <line x1="0" y1="13" x2="-50" y2="13" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="-50" y1="13" x2="-50" y2="65" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="85" y1="13" x2="130" y2="13" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="130" y1="13" x2="130" y2="65" stroke="#cbd5e1" strokeWidth="1.8" />
            </g>

            {/* Right Gap: Known Resistance Box R */}
            <g transform="translate(390, 45)">
              <rect x="0" y="0" width="80" height="26" fill="#18181b" stroke="#38bdf8" strokeWidth="1.5" rx="3" />
              <text x="40" y="17" fill="#38bdf8" fontSize="11" fontFamily="monospace" fontWeight="bold" textAnchor="middle">Box (R)</text>
              <line x1="0" y1="13" x2="-50" y2="13" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="-50" y1="13" x2="-50" y2="65" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="80" y1="13" x2="130" y2="13" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="130" y1="13" x2="130" y2="65" stroke="#cbd5e1" strokeWidth="1.8" />
            </g>

            {/* Central Terminal to Galvanometer */}
            <g transform="translate(300, 150)">
              <line x1="0" y1="-40" x2="0" y2="-15" stroke="#cbd5e1" strokeWidth="1.8" />
              <circle cx="0" cy="0" r="16" fill="#18181b" stroke="#a78bfa" strokeWidth="2" />
              <text x="0" y="4" fill="#a78bfa" fontSize="13" fontWeight="bold" fontFamily="monospace" textAnchor="middle">G</text>
              <line x1="0" y1="16" x2="-50" y2="-30" stroke="#ef4444" strokeWidth="2" markerEnd="url(#jockey-arrow3)" />
              <text x="-60" y="-35" fill="#ef4444" fontSize="10" fontFamily="monospace" fontWeight="bold">Jockey</text>
            </g>

            {/* External Battery Loop */}
            <path d="M 80 110 L 80 190 L 520 190 L 520 110" fill="none" stroke="#cbd5e1" strokeWidth="1.8" />
            <g transform="translate(270, 190)">
              <line x1="0" y1="-10" x2="0" y2="10" stroke="#f59e0b" strokeWidth="2" />
              <line x1="8" y1="-6" x2="8" y2="6" stroke="#cbd5e1" strokeWidth="3.5" />
              <text x="4" y="24" fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="middle">Cell + Key</text>
            </g>
          </svg>
        )}

        {experimentId === "exp4_galvanometer" && (
          <svg width="600" height="230" viewBox="0 0 600 230" className="overflow-visible select-none">
            {/* Primary Series Circuit: Battery E -> Key K1 -> High Res R -> Galvanometer G */}
            <path d="M 60 140 L 60 70 L 160 70" fill="none" stroke="#cbd5e1" strokeWidth="2" />

            {/* Battery (E) */}
            <g transform="translate(60, 140)">
              <line x1="0" y1="-12" x2="0" y2="12" stroke="#f59e0b" strokeWidth="2.5" />
              <line x1="10" y1="-6" x2="10" y2="6" stroke="#cbd5e1" strokeWidth="4" />
              <line x1="10" y1="0" x2="60" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              <text x="5" y="28" fill="#94a3b8" fontSize="11" fontFamily="monospace" textAnchor="middle">Cell (E)</text>
            </g>

            {/* Key K1 (Main Key) */}
            <g transform="translate(140, 140)">
              <circle cx="10" cy="0" r="3" fill={keyClosed ? "#10b981" : "none"} stroke="#10b981" strokeWidth="1.5" />
              <circle cx="25" cy="0" r="3" fill={keyClosed ? "#10b981" : "none"} stroke="#10b981" strokeWidth="1.5" />
              <line x1="0" y1="0" x2="35" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              <line x1="35" y1="0" x2="420" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              <text x="18" y="28" fill="#94a3b8" fontSize="11" fontFamily="monospace" textAnchor="middle">Key (K₁)</text>
            </g>

            {/* High Resistance Box R in Series */}
            <g transform="translate(180, 70)">
              <rect x="0" y="-14" width="90" height="28" fill="#18181b" stroke="#f59e0b" strokeWidth="1.8" rx="4" />
              <text x="45" y="4" fill="#f59e0b" fontSize="11" fontFamily="monospace" fontWeight="bold" textAnchor="middle">High R (R.B.)</text>
              <line x1="90" y1="0" x2="160" y2="0" stroke="#cbd5e1" strokeWidth="2" />
            </g>

            {/* Galvanometer G */}
            <g transform="translate(370, 70)">
              <circle cx="0" cy="0" r="20" fill="#18181b" stroke="#a78bfa" strokeWidth="2.5" />
              <text x="0" y="5" fill="#a78bfa" fontSize="15" fontWeight="bold" fontFamily="monospace" textAnchor="middle">G</text>
              <line x1="20" y1="0" x2="50" y2="0" stroke="#cbd5e1" strokeWidth="2" />
              <line x1="50" y1="0" x2="50" y2="70" stroke="#cbd5e1" strokeWidth="2" />
            </g>

            {/* Parallel Shunt Branch across Galvanometer: Shunt Resistor S + Key K2 */}
            <g transform="translate(300, 70)">
              {/* Branch off point before G */}
              <circle cx="0" cy="0" r="3.5" fill="#38bdf8" />
              <line x1="0" y1="0" x2="0" y2="-45" stroke="#cbd5e1" strokeWidth="1.8" />
              <line x1="0" y1="-45" x2="40" y2="-45" stroke="#cbd5e1" strokeWidth="1.8" />

              {/* Shunt Box S */}
              <rect x="40" y="-58" width="60" height="26" fill="#18181b" stroke="#38bdf8" strokeWidth="1.5" rx="3" />
              <text x="70" y="-42" fill="#38bdf8" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">Shunt (S)</text>

              {/* Shunt Key K2 */}
              <line x1="100" y1="-45" x2="115" y2="-45" stroke="#cbd5e1" strokeWidth="1.8" />
              <circle cx="120" cy="-45" r="2.5" fill={shuntKeyClosed ? "#10b981" : "none"} stroke="#10b981" strokeWidth="1.5" />
              <circle cx="130" cy="-45" r="2.5" fill={shuntKeyClosed ? "#10b981" : "none"} stroke="#10b981" strokeWidth="1.5" />
              <line x1="135" y1="-45" x2="140" y2="-45" stroke="#cbd5e1" strokeWidth="1.8" />
              <text x="125" y="-28" fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="middle">Key (K₂)</text>

              {/* Join back after G */}
              <line x1="140" y1="-45" x2="140" y2="0" stroke="#cbd5e1" strokeWidth="1.8" />
              <circle cx="140" cy="0" r="3.5" fill="#38bdf8" />
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
