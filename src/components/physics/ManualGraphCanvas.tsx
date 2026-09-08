"use client";

import React, { useState, useRef, useMemo, useEffect } from "react";
import {
  Pen,
  Slash,
  Eraser,
  Undo2,
  Trash2,
  Crosshair,
  Maximize2,
  Sparkles,
  Sliders,
} from "lucide-react";

export interface TableData {
  columns: string[];
  rows: string[][];
}

interface ManualGraphCanvasProps {
  tableData?: TableData;
}

interface PlotPoint {
  id: string;
  x: number;
  y: number;
  dataX?: number;
  dataY?: number;
  isAuto?: boolean;
  rowIdx?: number;
}

interface PlotLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export default function ManualGraphCanvas({ tableData }: ManualGraphCanvasProps = {}) {
  const [tool, setTool] = useState<"point" | "line" | "eraser" | "origin">("point");
  const [points, setPoints] = useState<PlotPoint[]>([]);
  const [lines, setLines] = useState<PlotLine[]>([]);
  const [history, setHistory] = useState<("point" | "line")[]>([]);

  // Auto-Plot from Table State
  const [showAutoPlotPanel, setShowAutoPlotPanel] = useState<boolean>(false);
  const [selectedXCol, setSelectedXCol] = useState<number>(1);
  const [selectedYCol, setSelectedYCol] = useState<number>(2);
  const [autoSyncLive, setAutoSyncLive] = useState<boolean>(false);
  const [autoPlotMessage, setAutoPlotMessage] = useState<string | null>(null);

  // Origin position on the grid (default (80, 560))
  const [origin, setOrigin] = useState<{ x: number; y: number }>({ x: 80, y: 560 });

  // In-progress line creation
  const [lineStart, setLineStart] = useState<{ x: number; y: number } | null>(null);

  // Student manual scale & title declarations
  const [xAxisTitle, setXAxisTitle] = useState<string>("Current I (A)");
  const [yAxisTitle, setYAxisTitle] = useState<string>("Potential Difference V (V)");
  const [scaleXSmall, setScaleXSmall] = useState<string>("0.01 A");
  const [scaleXMajor, setScaleXMajor] = useState<string>("0.1 A");
  const [scaleYSmall, setScaleYSmall] = useState<string>("0.02 V");
  const [scaleYMajor, setScaleYMajor] = useState<string>("0.2 V");

  // Automatically detect sensible default X and Y columns
  useEffect(() => {
    if (!tableData || !tableData.columns || tableData.columns.length === 0) return;
    const xIdx = tableData.columns.findIndex((c) =>
      /current|ammeter|\bi\b/i.test(c)
    );
    const yIdx = tableData.columns.findIndex((c) =>
      /potential|voltage|voltmeter|\bv\b/i.test(c)
    );
    if (xIdx !== -1) setSelectedXCol(xIdx);
    else if (tableData.columns.length > 1) setSelectedXCol(1);

    if (yIdx !== -1) setSelectedYCol(yIdx);
    else if (tableData.columns.length > 2) setSelectedYCol(2);
  }, [tableData?.columns]);

  // Extract numerical points from selected table columns
  const detectedPoints = useMemo(() => {
    if (!tableData || !tableData.rows || tableData.rows.length === 0) return [];
    const pts: { rowIdx: number; xVal: number; yVal: number; rawX: string; rawY: string }[] = [];
    tableData.rows.forEach((row, idx) => {
      const rawX = row[selectedXCol];
      const rawY = row[selectedYCol];
      if (rawX !== undefined && rawY !== undefined && String(rawX).trim() !== "" && String(rawY).trim() !== "") {
        const cleanX = parseFloat(String(rawX).replace(/[^0-9.-]/g, ""));
        const cleanY = parseFloat(String(rawY).replace(/[^0-9.-]/g, ""));
        if (!isNaN(cleanX) && !isNaN(cleanY)) {
          pts.push({ rowIdx: idx, xVal: cleanX, yVal: cleanY, rawX: String(rawX), rawY: String(rawY) });
        }
      }
    });
    return pts;
  }, [tableData, selectedXCol, selectedYCol]);

  // Parse scale value per 1 cm
  const parseScale = (str: string, fallback: number): number => {
    const match = str.match(/([0-9]*\.?[0-9]+)/);
    if (!match) return fallback;
    const clean = parseFloat(match[1]);
    return !isNaN(clean) && clean > 0 ? clean : fallback;
  };

  const currentScaleX = parseScale(scaleXMajor, 0.1);
  const currentScaleY = parseScale(scaleYMajor, 0.2);

  // Convert physical value (xVal, yVal) to pixel coordinates on SVG canvas
  const calculatePixelCoords = (xVal: number, yVal: number, scaleX: number, scaleY: number) => {
    // 50 pixels per 1 cm (1 mm = 5px, 1 cm = 50px)
    const pxPerUnitX = 50 / scaleX;
    const pxPerUnitY = 50 / scaleY;
    const pxX = origin.x + xVal * pxPerUnitX;
    const pxY = origin.y - yVal * pxPerUnitY;
    return {
      x: Math.round(pxX * 10) / 10,
      y: Math.round(pxY * 10) / 10,
    };
  };

  // Plot points from table onto the canvas
  const plotPointsFromTable = () => {
    if (detectedPoints.length === 0) {
      setAutoPlotMessage("No numerical readings found in selected columns. Enter readings into the table first.");
      setTimeout(() => setAutoPlotMessage(null), 4000);
      return;
    }

    const newPoints: PlotPoint[] = detectedPoints.map((dp) => {
      const coords = calculatePixelCoords(dp.xVal, dp.yVal, currentScaleX, currentScaleY);
      return {
        id: `auto_${dp.rowIdx}_${Date.now()}_${Math.random()}`,
        x: coords.x,
        y: coords.y,
        dataX: dp.xVal,
        dataY: dp.yVal,
        isAuto: true,
        rowIdx: dp.rowIdx,
      };
    });

    setPoints((prev) => {
      const manualOnly = prev.filter((p) => !p.isAuto);
      return [...manualOnly, ...newPoints];
    });

    setAutoPlotMessage(`Plotted ${newPoints.length} point(s) from table onto millimeter grid.`);
    setTimeout(() => setAutoPlotMessage(null), 3500);
  };

  // Live sync with table data when autoSyncLive is true
  useEffect(() => {
    if (!autoSyncLive) return;
    if (detectedPoints.length === 0) {
      setPoints((prev) => prev.filter((p) => !p.isAuto));
      return;
    }

    const newPoints: PlotPoint[] = detectedPoints.map((dp) => {
      const coords = calculatePixelCoords(dp.xVal, dp.yVal, currentScaleX, currentScaleY);
      return {
        id: `auto_sync_${dp.rowIdx}`,
        x: coords.x,
        y: coords.y,
        dataX: dp.xVal,
        dataY: dp.yVal,
        isAuto: true,
        rowIdx: dp.rowIdx,
      };
    });

    setPoints((prev) => {
      const manualOnly = prev.filter((p) => !p.isAuto);
      return [...manualOnly, ...newPoints];
    });
  }, [autoSyncLive, detectedPoints, currentScaleX, currentScaleY, origin.x, origin.y]);

  // Nice scale calculator for laboratory millimeter graphs
  const calculateNiceScale = (maxVal: number, targetCm: number = 8): number => {
    if (maxVal <= 0) return 1;
    const raw = maxVal / targetCm;
    const exponent = Math.floor(Math.log10(raw));
    const fraction = raw / Math.pow(10, exponent);
    let niceFraction = 1;
    if (fraction <= 1) niceFraction = 1;
    else if (fraction <= 2) niceFraction = 2;
    else if (fraction <= 2.5) niceFraction = 2.5;
    else if (fraction <= 5) niceFraction = 5;
    else niceFraction = 10;
    return Number((niceFraction * Math.pow(10, exponent)).toFixed(4));
  };

  // Auto-calibrate scale to fit points comfortably within the grid
  const handleAutoScaleToFit = () => {
    if (detectedPoints.length === 0) {
      setAutoPlotMessage("Enter table readings first to auto-calibrate scale.");
      setTimeout(() => setAutoPlotMessage(null), 3500);
      return;
    }
    const maxX = Math.max(...detectedPoints.map((p) => p.xVal));
    const maxY = Math.max(...detectedPoints.map((p) => p.yVal));

    const niceX = calculateNiceScale(maxX, 8);
    const niceY = calculateNiceScale(maxY, 8);

    const xColName = tableData?.columns[selectedXCol] || "";
    const yColName = tableData?.columns[selectedYCol] || "";

    const xUnit = xColName.match(/\(([^)]+)\)/)?.[1] || "";
    const yUnit = yColName.match(/\(([^)]+)\)/)?.[1] || "";

    setScaleXMajor(`${niceX}${xUnit ? " " + xUnit : ""}`);
    setScaleYMajor(`${niceY}${yUnit ? " " + yUnit : ""}`);
    setScaleXSmall(`${Number((niceX / 10).toFixed(4))}${xUnit ? " " + xUnit : ""}`);
    setScaleYSmall(`${Number((niceY / 10).toFixed(4))}${yUnit ? " " + yUnit : ""}`);

    if (xColName) setXAxisTitle(xColName);
    if (yColName) setYAxisTitle(yColName);

    setAutoPlotMessage(
      `Scale auto-set: 1 cm = ${niceX} ${xUnit} (X), 1 cm = ${niceY} ${yUnit} (Y)`
    );
    setTimeout(() => setAutoPlotMessage(null), 3500);
  };

  const canvasWidth = 720;
  const canvasHeight = 650;
  const svgRef = useRef<SVGSVGElement | null>(null);

  const getCanvasCoords = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getCanvasCoords(e);

    if (tool === "origin") {
      setOrigin({ x: Math.round(coords.x / 5) * 5, y: Math.round(coords.y / 5) * 5 });
      setTool("point");
    } else if (tool === "point") {
      const newPt: PlotPoint = {
        id: `pt_${Date.now()}_${Math.random()}`,
        x: coords.x,
        y: coords.y,
      };
      setPoints((prev) => [...prev, newPt]);
      setHistory((prev) => [...prev, "point"]);
    } else if (tool === "line") {
      if (!lineStart) {
        setLineStart(coords);
      } else {
        const newLine: PlotLine = {
          id: `ln_${Date.now()}_${Math.random()}`,
          x1: lineStart.x,
          y1: lineStart.y,
          x2: coords.x,
          y2: coords.y,
        };
        setLines((prev) => [...prev, newLine]);
        setHistory((prev) => [...prev, "line"]);
        setLineStart(null);
      }
    }
  };

  const handleErasePoint = (id: string, e: React.MouseEvent) => {
    if (tool === "eraser") {
      e.stopPropagation();
      setPoints((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const handleEraseLine = (id: string, e: React.MouseEvent) => {
    if (tool === "eraser") {
      e.stopPropagation();
      setLines((prev) => prev.filter((l) => l.id !== id));
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const lastType = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));

    if (lastType === "point") {
      setPoints((prev) => prev.slice(0, -1));
    } else if (lastType === "line") {
      setLines((prev) => prev.slice(0, -1));
    }
    setLineStart(null);
  };

  const handleClearAll = () => {
    setPoints([]);
    setLines([]);
    setHistory([]);
    setLineStart(null);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-2xl w-full flex flex-col gap-3 select-none">
      {/* Drafting Toolbar */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3 flex-wrap gap-2">
        <div>
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-100 flex items-center gap-2">
            <span>Millimeter Graph Paper (Manual Drafting Tool)</span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
              NO AUTO-FIT • STUDENT DRAFTING
            </span>
          </h3>
          <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
            Set axes & scale manually. Drop points at calculated coordinates and draw best-fit line with virtual ruler.
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setTool("origin");
              setLineStart(null);
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              tool === "origin"
                ? "bg-amber-500 border-amber-400 text-black font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
            title="Click to reposition origin (0, 0) on the grid"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Set Origin (0,0)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTool("point");
              setLineStart(null);
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              tool === "point"
                ? "bg-emerald-600 border-emerald-500 text-white font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <Pen className="w-3.5 h-3.5" />
            <span>Plot Point (×)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTool("line");
              setLineStart(null);
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              tool === "line"
                ? "bg-sky-600 border-sky-500 text-white font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <Slash className="w-3.5 h-3.5" />
            <span>Ruler Line</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTool("eraser");
              setLineStart(null);
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              tool === "eraser"
                ? "bg-rose-600 border-rose-500 text-white font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Eraser</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-zinc-300 transition"
            title="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            disabled={points.length === 0 && lines.length === 0}
            className="p-1.5 rounded bg-zinc-800 hover:bg-rose-950 text-zinc-400 hover:text-rose-300 disabled:opacity-30 transition"
            title="Clear all"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* AUTO-PLOT FROM TABLE BUTTON */}
          <button
            type="button"
            onClick={() => setShowAutoPlotPanel((prev) => !prev)}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1.5 border ml-1 ${
              showAutoPlotPanel
                ? "bg-indigo-600 border-indigo-500 text-white font-bold shadow-md"
                : "bg-zinc-800 border-zinc-700 text-indigo-300 hover:bg-zinc-700 hover:border-indigo-500/50"
            }`}
            title="Auto-plot points from observation table columns"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Auto-Plot from Table</span>
            {detectedPoints.length > 0 && (
              <span className="px-1.5 py-0.2 bg-indigo-950 text-indigo-200 text-[10px] rounded-full border border-indigo-500 font-bold">
                {detectedPoints.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Auto-Plot from Table Configuration Panel */}
      {showAutoPlotPanel && (
        <div className="bg-indigo-950/40 border border-indigo-500/40 rounded-lg p-3.5 text-xs font-mono text-zinc-200 space-y-3 shadow-2xl">
          <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span className="font-bold text-indigo-200 uppercase tracking-wide">
                Auto-Plot Table Readings onto Millimeter Grid
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowAutoPlotPanel(false)}
              className="text-zinc-400 hover:text-white text-xs px-1.5 py-0.5 rounded hover:bg-zinc-800 transition"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Column selector for X */}
            <div>
              <label className="text-[10px] uppercase text-indigo-300 block mb-1">
                Select X-Axis Column:
              </label>
              <select
                value={selectedXCol}
                onChange={(e) => setSelectedXCol(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                {tableData?.columns && tableData.columns.length > 0 ? (
                  tableData.columns.map((col, idx) => (
                    <option key={idx} value={idx}>
                      {col || `Col ${idx + 1}`}
                    </option>
                  ))
                ) : (
                  <option value={1}>Column 2</option>
                )}
              </select>
            </div>

            {/* Column selector for Y */}
            <div>
              <label className="text-[10px] uppercase text-indigo-300 block mb-1">
                Select Y-Axis Column:
              </label>
              <select
                value={selectedYCol}
                onChange={(e) => setSelectedYCol(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                {tableData?.columns && tableData.columns.length > 0 ? (
                  tableData.columns.map((col, idx) => (
                    <option key={idx} value={idx}>
                      {col || `Col ${idx + 1}`}
                    </option>
                  ))
                ) : (
                  <option value={2}>Column 3</option>
                )}
              </select>
            </div>

            {/* Scale Helper */}
            <div>
              <label className="text-[10px] uppercase text-indigo-300 block mb-1">
                Current Scale (1 cm = 50px):
              </label>
              <div className="flex items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-zinc-300 bg-zinc-900 px-2 py-1 rounded border border-zinc-800 flex-1 truncate">
                  X: {currentScaleX} • Y: {currentScaleY}
                </span>
                <button
                  type="button"
                  onClick={handleAutoScaleToFit}
                  className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700 rounded text-[11px] font-bold whitespace-nowrap transition flex items-center gap-1"
                  title="Automatically calculate best 1cm scale to frame points on the grid"
                >
                  <Sliders className="w-3 h-3" />
                  <span>Auto-Scale</span>
                </button>
              </div>
            </div>

            {/* Plot Trigger & Live Sync */}
            <div className="flex flex-col justify-between">
              <label className="text-[10px] uppercase text-indigo-300 block mb-1">
                Sync Mode:
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={plotPointsFromTable}
                  className="flex-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded shadow transition text-xs flex items-center justify-center gap-1.5"
                >
                  <Pen className="w-3.5 h-3.5" />
                  <span>Plot Points ({detectedPoints.length})</span>
                </button>

                <label
                  className="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer select-none bg-zinc-900 px-2 py-1 rounded border border-zinc-800 hover:border-zinc-700 transition"
                  title="Automatically plot and update points whenever table column cells are edited"
                >
                  <input
                    type="checkbox"
                    checked={autoSyncLive}
                    onChange={(e) => setAutoSyncLive(e.target.checked)}
                    className="accent-indigo-500 cursor-pointer rounded"
                  />
                  <span>Live Sync</span>
                </label>
              </div>
            </div>
          </div>

          {/* Info Status / Notification */}
          <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1 border-t border-indigo-500/10 flex-wrap gap-2">
            <span>
              {detectedPoints.length > 0 ? (
                <span className="text-emerald-400">
                  ✓ {detectedPoints.length} valid coordinate pair(s) ready:{" "}
                  {detectedPoints.slice(0, 4).map((p) => `(${p.xVal}, ${p.yVal})`).join(", ")}
                  {detectedPoints.length > 4 ? ` + ${detectedPoints.length - 4} more` : ""}
                </span>
              ) : (
                <span className="text-zinc-400">
                  Enter numeric readings into the selected columns in the table above to plot them.
                </span>
              )}
            </span>

            {autoPlotMessage && (
              <span className="text-amber-300 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-700 animate-pulse font-bold">
                {autoPlotMessage}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Student Axis & Scale Calibration Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 bg-zinc-950 p-3 rounded-lg border border-zinc-800 text-xs font-mono">
        <div>
          <label className="text-[10px] text-zinc-400 uppercase block mb-0.5">
            X-Axis Label:
          </label>
          <input
            type="text"
            value={xAxisTitle}
            onChange={(e) => setXAxisTitle(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-100 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="text-[10px] text-zinc-400 uppercase block mb-0.5">
            Y-Axis Label:
          </label>
          <input
            type="text"
            value={yAxisTitle}
            onChange={(e) => setYAxisTitle(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-100 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="text-[10px] text-zinc-400 uppercase block mb-0.5">
            Scale on X-Axis:
          </label>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-zinc-500">1 cm =</span>
            <input
              type="text"
              value={scaleXMajor}
              onChange={(e) => setScaleXMajor(e.target.value)}
              placeholder="e.g. 0.1 A"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div>
          <label className="text-[10px] text-zinc-400 uppercase block mb-0.5">
            Scale on Y-Axis:
          </label>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-zinc-500">1 cm =</span>
            <input
              type="text"
              value={scaleYMajor}
              onChange={(e) => setScaleYMajor(e.target.value)}
              placeholder="e.g. 0.2 V"
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Real Millimeter-Ruled Graph Canvas (SVG Grid) */}
      <div className="bg-[#f2faf3] rounded border-2 border-[#15803d] overflow-x-auto shadow-inner select-none flex justify-center p-2">
        <svg
          ref={svgRef}
          width={canvasWidth}
          height={canvasHeight}
          onClick={handleCanvasClick}
          className={`block ${tool === "origin" ? "cursor-move" : tool === "eraser" ? "cursor-not-allowed" : "cursor-crosshair"}`}
        >
          <defs>
            {/* 1 mm fine grid (5px) */}
            <pattern id="raw-grid-1mm" width="5" height="5" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="5" y2="0" stroke="#86efac" strokeWidth="0.35" opacity="0.55" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#86efac" strokeWidth="0.35" opacity="0.55" />
            </pattern>

            {/* 5 mm intermediate grid (25px) */}
            <pattern id="raw-grid-5mm" width="25" height="25" patternUnits="userSpaceOnUse">
              <rect width="25" height="25" fill="url(#raw-grid-1mm)" />
              <line x1="0" y1="0" x2="25" y2="0" stroke="#22c55e" strokeWidth="0.75" opacity="0.7" />
              <line x1="0" y1="0" x2="0" y2="25" stroke="#22c55e" strokeWidth="0.75" opacity="0.7" />
            </pattern>

            {/* 1 cm major grid (50px) */}
            <pattern id="raw-grid-1cm" width="50" height="50" patternUnits="userSpaceOnUse">
              <rect width="50" height="50" fill="url(#raw-grid-5mm)" />
              <line x1="0" y1="0" x2="50" y2="0" stroke="#15803d" strokeWidth="1.2" />
              <line x1="0" y1="0" x2="0" y2="50" stroke="#15803d" strokeWidth="1.2" />
            </pattern>
          </defs>

          {/* Graph sheet background with grid */}
          <rect width={canvasWidth} height={canvasHeight} fill="url(#raw-grid-1cm)" />

          {/* Student Defined Cartesian Axes from origin point */}
          <g>
            {/* Origin indicator O (0, 0) */}
            <circle cx={origin.x} cy={origin.y} r="3" fill="#14532d" />
            <text
              x={origin.x - 15}
              y={origin.y + 15}
              fill="#14532d"
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              O (0,0)
            </text>

            {/* Vertical Y-Axis Line */}
            <line x1={origin.x} y1="20" x2={origin.x} y2={origin.y} stroke="#14532d" strokeWidth="2.2" />
            <polygon
              points={`${origin.x},14 ${origin.x - 4},24 ${origin.x + 4},24`}
              fill="#14532d"
            />
            <text
              x={origin.x + 10}
              y="22"
              fill="#14532d"
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              Y: {yAxisTitle}
            </text>

            {/* Horizontal X-Axis Line */}
            <line
              x1={origin.x}
              y1={origin.y}
              x2={canvasWidth - 20}
              y2={origin.y}
              stroke="#14532d"
              strokeWidth="2.2"
            />
            <polygon
              points={`${canvasWidth - 14},${origin.y} ${canvasWidth - 24},${origin.y - 4} ${canvasWidth - 24},${origin.y + 4}`}
              fill="#14532d"
            />
            <text
              x={canvasWidth - 120}
              y={origin.y + 20}
              fill="#14532d"
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              X: {xAxisTitle}
            </text>

            {/* Scale Box Stamp in Top-Right Corner */}
            <g transform={`translate(${canvasWidth - 220}, 20)`}>
              <rect width="200" height="46" fill="#ffffff" stroke="#15803d" strokeWidth="1.2" rx="2" />
              <text x="8" y="15" fill="#14532d" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                SCALE:
              </text>
              <text x="8" y="28" fill="#166534" fontSize="8.5" fontFamily="monospace">
                X: 1 cm = {scaleXMajor || "____"}
              </text>
              <text x="8" y="40" fill="#166534" fontSize="8.5" fontFamily="monospace">
                Y: 1 cm = {scaleYMajor || "____"}
              </text>
            </g>
          </g>

          {/* Student Ruler Straight Lines */}
          {lines.map((ln) => (
            <g key={ln.id} onClick={(e) => handleEraseLine(ln.id, e)}>
              {/* Thicker transparent stroke for easy click-erasing */}
              <line
                x1={ln.x1}
                y1={ln.y1}
                x2={ln.x2}
                y2={ln.y2}
                stroke="transparent"
                strokeWidth="14"
                className="cursor-pointer"
              />
              <line
                x1={ln.x1}
                y1={ln.y1}
                x2={ln.x2}
                y2={ln.y2}
                stroke="#0f172a"
                strokeWidth="2"
                strokeLinecap="round"
                className="cursor-pointer"
              />
            </g>
          ))}

          {/* Line in progress indicator */}
          {lineStart && (
            <circle cx={lineStart.x} cy={lineStart.y} r="5" fill="#ef4444" className="animate-pulse" />
          )}

          {/* Student Plotted Points (Standard Lab Small Cross × & Dot ⊙) */}
          {points.map((pt) => {
            const pointStroke = pt.isAuto ? "#047857" : "#0f172a";
            return (
              <g
                key={pt.id}
                onClick={(e) => handleErasePoint(pt.id, e)}
                className="cursor-pointer group"
              >
                <title>
                  {pt.dataX !== undefined && pt.dataY !== undefined
                    ? `Plotted Point: (${pt.dataX}, ${pt.dataY}) [Grid: x=${Math.round(pt.x)}, y=${Math.round(pt.y)}]`
                    : `Plotted Point: (Grid: x=${Math.round(pt.x)}, y=${Math.round(pt.y)})`}
                </title>
                <circle cx={pt.x} cy={pt.y} r="8" fill="transparent" />
                {/* Fine pencil cross */}
                <line x1={pt.x - 4} y1={pt.y - 4} x2={pt.x + 4} y2={pt.y + 4} stroke={pointStroke} strokeWidth="1.6" />
                <line x1={pt.x - 4} y1={pt.y + 4} x2={pt.x + 4} y2={pt.y - 4} stroke={pointStroke} strokeWidth="1.6" />
                {/* Center point ring */}
                <circle cx={pt.x} cy={pt.y} r="5" fill="none" stroke={pointStroke} strokeWidth="1.0" />
                {pt.isAuto && (
                  <circle cx={pt.x} cy={pt.y} r="1.5" fill="#047857" />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
        <span>
          {tool === "origin"
            ? "Click on the graph paper to place the (0,0) axis origin"
            : tool === "point"
            ? "Click anywhere on the grid to drop a plotted point (×)"
            : tool === "line"
            ? lineStart
              ? "Click second endpoint to complete ruler line"
              : "Click first endpoint to start ruler line"
            : "Click on any point or line to erase it"}
        </span>
        <span>Plotted Points: {points.length} • Lines: {lines.length}</span>
      </div>
    </div>
  );
}
