"use client";

import React, { useState, useRef } from "react";
import { Pen, Slash, Trash2, Undo } from "lucide-react";

interface GraphPoint {
  x: number;
  y: number;
}

interface GraphLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export default function GraphPaperCanvas() {
  const [tool, setTool] = useState<"point" | "line">("point");
  const [points, setPoints] = useState<GraphPoint[]>([]);
  const [lines, setLines] = useState<GraphLine[]>([]);
  const [activeLineStart, setActiveLineStart] = useState<GraphPoint | null>(null);

  // Student manual header annotations
  const [xAxisLabel, setXAxisLabel] = useState<string>("Current I (A)");
  const [yAxisLabel, setYAxisLabel] = useState<string>("Potential Difference V (V)");
  const [scaleX, setScaleX] = useState<string>("1 cm = 0.1 A");
  const [scaleY, setScaleY] = useState<string>("1 cm = 0.2 V");

  const svgRef = useRef<SVGSVGElement | null>(null);

  const canvasWidth = 650;
  const canvasHeight = 450;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    if (tool === "point") {
      setPoints((prev) => [...prev, { x: clickX, y: clickY }]);
    } else if (tool === "line") {
      if (!activeLineStart) {
        setActiveLineStart({ x: clickX, y: clickY });
      } else {
        setLines((prev) => [
          ...prev,
          {
            x1: activeLineStart.x,
            y1: activeLineStart.y,
            x2: clickX,
            y2: clickY,
          },
        ]);
        setActiveLineStart(null);
      }
    }
  };

  const handleUndo = () => {
    if (tool === "line" && lines.length > 0) {
      setLines((prev) => prev.slice(0, -1));
    } else if (points.length > 0) {
      setPoints((prev) => prev.slice(0, -1));
    }
    setActiveLineStart(null);
  };

  const handleClearAll = () => {
    setPoints([]);
    setLines([]);
    setActiveLineStart(null);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-xl w-full">
      {/* Tool Header */}
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
            Millimeter Graph Sheet (Raw Manual Canvas)
          </span>
          <span className="text-[10px] font-mono text-zinc-500 block">
            Click to plot points • Draw best-fit straight line manually with ruler
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTool("point");
              setActiveLineStart(null);
            }}
            className={`px-3 py-1 text-xs font-mono rounded transition flex items-center gap-1.5 ${
              tool === "point"
                ? "bg-emerald-600 text-white font-bold"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <Pen className="w-3.5 h-3.5" />
            <span>Plot Points</span>
          </button>

          <button
            type="button"
            onClick={() => setTool("line")}
            className={`px-3 py-1 text-xs font-mono rounded transition flex items-center gap-1.5 ${
              tool === "line"
                ? "bg-amber-600 text-black font-bold"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <Slash className="w-3.5 h-3.5" />
            <span>Ruler Line</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={points.length === 0 && lines.length === 0}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-zinc-300 transition"
            title="Undo last point / line"
          >
            <Undo className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            disabled={points.length === 0 && lines.length === 0}
            className="p-1.5 rounded bg-zinc-800 hover:bg-rose-900/60 disabled:opacity-30 text-zinc-300 transition"
            title="Clear Graph Sheet"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Student manual scale annotation strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-3 text-xs font-mono bg-zinc-950 p-2.5 rounded-lg border border-zinc-800">
        <div>
          <label className="text-[10px] text-zinc-500 block">X-Axis Title:</label>
          <input
            type="text"
            value={xAxisLabel}
            onChange={(e) => setXAxisLabel(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-zinc-200 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>
        <div>
          <label className="text-[10px] text-zinc-500 block">Y-Axis Title:</label>
          <input
            type="text"
            value={yAxisLabel}
            onChange={(e) => setYAxisLabel(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-zinc-200 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>
        <div>
          <label className="text-[10px] text-zinc-500 block">Scale on X-axis:</label>
          <input
            type="text"
            value={scaleX}
            onChange={(e) => setScaleX(e.target.value)}
            placeholder="e.g. 1 cm = 0.1 A"
            className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-zinc-200 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>
        <div>
          <label className="text-[10px] text-zinc-500 block">Scale on Y-axis:</label>
          <input
            type="text"
            value={scaleY}
            onChange={(e) => setScaleY(e.target.value)}
            placeholder="e.g. 1 cm = 0.2 V"
            className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-0.5 text-zinc-200 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Authentic Millimeter Graph Paper SVG Canvas */}
      <div className="bg-[#f7fff8] rounded border-2 border-[#166534] overflow-x-auto shadow-inner select-none">
        <svg
          ref={svgRef}
          width={canvasWidth}
          height={canvasHeight}
          onClick={handleSvgClick}
          className="cursor-crosshair block"
        >
          <defs>
            {/* 1 mm fine grid (10px) */}
            <pattern id="grid-1mm" width="10" height="10" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="10" y2="0" stroke="#86efac" strokeWidth="0.4" opacity="0.6" />
              <line x1="0" y1="0" x2="0" y2="10" stroke="#86efac" strokeWidth="0.4" opacity="0.6" />
            </pattern>

            {/* 5 mm intermediate grid (50px) */}
            <pattern id="grid-5mm" width="50" height="50" patternUnits="userSpaceOnUse">
              <rect width="50" height="50" fill="url(#grid-1mm)" />
              <line x1="0" y1="0" x2="50" y2="0" stroke="#22c55e" strokeWidth="0.75" opacity="0.7" />
              <line x1="0" y1="0" x2="0" y2="50" stroke="#22c55e" strokeWidth="0.75" opacity="0.7" />
            </pattern>

            {/* 1 cm (10 mm) major grid (100px) */}
            <pattern id="grid-1cm" width="100" height="100" patternUnits="userSpaceOnUse">
              <rect width="100" height="100" fill="url(#grid-5mm)" />
              <line x1="0" y1="0" x2="100" y2="0" stroke="#15803d" strokeWidth="1.2" />
              <line x1="0" y1="0" x2="0" y2="100" stroke="#15803d" strokeWidth="1.2" />
            </pattern>
          </defs>

          {/* Graph sheet background with grid */}
          <rect width={canvasWidth} height={canvasHeight} fill="url(#grid-1cm)" />

          {/* Main Cartesian Axes drawn by default from (60, 390) */}
          <g>
            {/* Origin indicator */}
            <text x="45" y="405" fill="#14532d" fontSize="11" fontFamily="monospace" fontWeight="bold">
              (0,0)
            </text>

            {/* Y-Axis Line */}
            <line x1="60" y1="30" x2="60" y2="390" stroke="#14532d" strokeWidth="2" />
            <polygon points="60,24 56,32 64,32" fill="#14532d" />
            <text
              x="50"
              y="20"
              fill="#14532d"
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              Y: {yAxisLabel}
            </text>

            {/* X-Axis Line */}
            <line x1="60" y1="390" x2="620" y2="390" stroke="#14532d" strokeWidth="2" />
            <polygon points="626,390 618,386 618,394" fill="#14532d" />
            <text
              x="530"
              y="410"
              fill="#14532d"
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              X: {xAxisLabel}
            </text>

            {/* Scale card in top right of paper */}
            <g transform="translate(420, 20)">
              <rect x="0" y="0" width="210" height="42" fill="#ffffff" stroke="#15803d" strokeWidth="1" rx="2" />
              <text x="8" y="16" fill="#14532d" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                SCALE:
              </text>
              <text x="8" y="28" fill="#166534" fontSize="8.5" fontFamily="monospace">
                X: {scaleX || "1 cm = ..."}
              </text>
              <text x="8" y="38" fill="#166534" fontSize="8.5" fontFamily="monospace">
                Y: {scaleY || "1 cm = ..."}
              </text>
            </g>
          </g>

          {/* Student Plotted Lines */}
          {lines.map((ln, idx) => (
            <line
              key={idx}
              x1={ln.x1}
              y1={ln.y1}
              x2={ln.x2}
              y2={ln.y2}
              stroke="#0f172a"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          ))}

          {/* In-progress line point start */}
          {activeLineStart && (
            <circle cx={activeLineStart.x} cy={activeLineStart.y} r="4" fill="#ef4444" />
          )}

          {/* Student Plotted Points: Dark pencil dot with encircling ring (standard CBSE exam format ⊙) */}
          {points.map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.x} cy={pt.y} r="2.5" fill="#0f172a" />
              <circle cx={pt.x} cy={pt.y} r="6" fill="none" stroke="#0f172a" strokeWidth="1" />
            </g>
          ))}
        </svg>
      </div>

      <div className="text-[11px] font-mono text-zinc-500 mt-2 flex justify-between">
        <span>
          {tool === "point"
            ? "Click on the grid to drop a pencil point ⊙"
            : activeLineStart
            ? "Click second endpoint to complete the ruler line"
            : "Click first endpoint to start the ruler line"}
        </span>
        <span>Points: {points.length} • Lines: {lines.length}</span>
      </div>
    </div>
  );
}
