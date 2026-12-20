"use client";

import React, { useState, useRef, useMemo, useEffect, useId } from "react";
import {
  Pen,
  Slash,
  Eraser,
  Undo2,
  Trash2,
  Crosshair,
  Sparkles,
  Sliders,
  Spline,
  Pencil,
  Grid,
  Minus,
  Type,
} from "lucide-react";

export interface TableData {
  columns: string[];
  rows: string[][];
}

interface ManualGraphCanvasProps {
  tableData?: TableData;
  allowAutoPlot?: boolean;
  defaultAxisMode?: "q1" | "quadrants";
  defaultXTitle?: string;
  defaultYTitle?: string;
  defaultXScale?: string;
  defaultYScale?: string;
  defaultOrigin?: { x: number; y: number };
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
  dashed?: boolean;
}

interface PlotAnnotation {
  id: string;
  x: number;
  y: number;
  text: string;
}

interface PlotCurvePath {
  id: string;
  d: string;
  kind: "freehand" | "spline";
}

function freehandToSvgPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  if (pts.length === 2) return `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y}`;

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function catmullRomToSvgPath(pts: { x: number; y: number }[], tension = 0.5): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  if (pts.length === 2) return `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y}`;

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = i === 0 ? pts[0] : pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = i + 2 < pts.length ? pts[i + 2] : pts[i + 1];

    const cp1x = p1.x + ((p2.x - p0.x) / 6) * tension * 2;
    const cp1y = p1.y + ((p2.y - p0.y) / 6) * tension * 2;
    const cp2x = p2.x - ((p3.x - p1.x) / 6) * tension * 2;
    const cp2y = p2.y - ((p3.y - p1.y) / 6) * tension * 2;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export default function ManualGraphCanvas({
  tableData,
  allowAutoPlot = true,
  defaultAxisMode = "q1",
  defaultXTitle = "Current I (A)",
  defaultYTitle = "Potential Difference V (V)",
  defaultXScale = "0.1 A",
  defaultYScale = "0.2 V",
  defaultOrigin = { x: 80, y: 560 },
}: ManualGraphCanvasProps = {}) {
  const gridUid = useId().replace(/:/g, "");
  const [tool, setTool] = useState<"point" | "line" | "dashed" | "curve" | "freehand" | "text" | "eraser" | "origin">("point");
  const [axisMode, setAxisMode] = useState<"q1" | "quadrants">(defaultAxisMode);
  const [points, setPoints] = useState<PlotPoint[]>([]);
  const [lines, setLines] = useState<PlotLine[]>([]);
  const [paths, setPaths] = useState<PlotCurvePath[]>([]);
  const [annotations, setAnnotations] = useState<PlotAnnotation[]>([]);
  const [pendingNotePos, setPendingNotePos] = useState<{ x: number; y: number } | null>(null);
  const [pendingNoteText, setPendingNoteText] = useState<string>("");
  const [history, setHistory] = useState<("point" | "line" | "path" | "note")[]>([]);

  // In-progress freehand stroke & manual spline control points
  const [activeFreehand, setActiveFreehand] = useState<{ x: number; y: number }[] | null>(null);
  const [splinePoints, setSplinePoints] = useState<{ x: number; y: number }[]>([]);

  // Auto-Plot from Table State
  const [showAutoPlotPanel, setShowAutoPlotPanel] = useState<boolean>(false);
  const [selectedXCol, setSelectedXCol] = useState<number>(1);
  const [selectedYCol, setSelectedYCol] = useState<number>(2);
  const [autoSyncLive, setAutoSyncLive] = useState<boolean>(false);
  const [autoPlotMessage, setAutoPlotMessage] = useState<string | null>(null);

  // Origin position on the grid
  const [origin, setOrigin] = useState<{ x: number; y: number }>(defaultOrigin);

  // In-progress line creation
  const [lineStart, setLineStart] = useState<{ x: number; y: number } | null>(null);

  // Student manual scale & title declarations
  const [xAxisTitle, setXAxisTitle] = useState<string>(defaultXTitle);
  const [yAxisTitle, setYAxisTitle] = useState<string>(defaultYTitle);
  const [scaleXSmall, setScaleXSmall] = useState<string>("0.01");
  const [scaleXMajor, setScaleXMajor] = useState<string>(defaultXScale);
  const [scaleYSmall, setScaleYSmall] = useState<string>("0.02");
  const [scaleYMajor, setScaleYMajor] = useState<string>(defaultYScale);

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

  const handleFinishSpline = () => {
    if (splinePoints.length < 2) {
      setSplinePoints([]);
      return;
    }
    const newPath: PlotCurvePath = {
      id: `path_${Date.now()}_${Math.random()}`,
      d: catmullRomToSvgPath(splinePoints),
      kind: "spline",
    };
    setPaths((prev) => [...prev, newPath]);
    setHistory((prev) => [...prev, "path"]);
    setSplinePoints([]);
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
    } else if (tool === "line" || tool === "dashed") {
      if (!lineStart) {
        setLineStart(coords);
      } else {
        const newLine: PlotLine = {
          id: `ln_${Date.now()}_${Math.random()}`,
          x1: lineStart.x,
          y1: lineStart.y,
          x2: coords.x,
          y2: coords.y,
          dashed: tool === "dashed",
        };
        setLines((prev) => [...prev, newLine]);
        setHistory((prev) => [...prev, "line"]);
        setLineStart(null);
      }
    } else if (tool === "curve") {
      setSplinePoints((prev) => [...prev, coords]);
    } else if (tool === "text") {
      setPendingNotePos(coords);
      setPendingNoteText("");
    }
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (tool !== "freehand") return;
    const coords = getCanvasCoords(e);
    setActiveFreehand([coords]);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (tool !== "freehand" || !activeFreehand) return;
    const coords = getCanvasCoords(e);
    const prev = activeFreehand[activeFreehand.length - 1];
    const distSq = (coords.x - prev.x) ** 2 + (coords.y - prev.y) ** 2;
    if (distSq >= 9) {
      setActiveFreehand((cur) => (cur ? [...cur, coords] : null));
    }
  };

  const handleCanvasMouseUp = () => {
    if (tool !== "freehand" || !activeFreehand) return;
    if (activeFreehand.length >= 2) {
      const newPath: PlotCurvePath = {
        id: `path_${Date.now()}_${Math.random()}`,
        d: freehandToSvgPath(activeFreehand),
        kind: "freehand",
      };
      setPaths((prev) => [...prev, newPath]);
      setHistory((prev) => [...prev, "path"]);
    }
    setActiveFreehand(null);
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

  const handleErasePath = (id: string, e: React.MouseEvent) => {
    if (tool === "eraser") {
      e.stopPropagation();
      setPaths((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const handleEraseAnnotation = (id: string, e: React.MouseEvent) => {
    if (tool === "eraser") {
      e.stopPropagation();
      setAnnotations((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const handleCommitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingNotePos && pendingNoteText.trim()) {
      setAnnotations((prev) => [
        ...prev,
        {
          id: `note_${Date.now()}_${Math.random()}`,
          x: pendingNotePos.x,
          y: pendingNotePos.y,
          text: pendingNoteText.trim(),
        },
      ]);
      setHistory((prev) => [...prev, "note"]);
    }
    setPendingNotePos(null);
    setPendingNoteText("");
  };

  const handleUndo = () => {
    if (splinePoints.length > 0) {
      setSplinePoints((prev) => prev.slice(0, -1));
      return;
    }
    if (history.length === 0) return;
    const lastType = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));

    if (lastType === "point") {
      setPoints((prev) => prev.slice(0, -1));
    } else if (lastType === "line") {
      setLines((prev) => prev.slice(0, -1));
    } else if (lastType === "path") {
      setPaths((prev) => prev.slice(0, -1));
    } else if (lastType === "note") {
      setAnnotations((prev) => prev.slice(0, -1));
    }
    setLineStart(null);
  };

  const handleClearAll = () => {
    setPoints([]);
    setLines([]);
    setPaths([]);
    setAnnotations([]);
    setSplinePoints([]);
    setActiveFreehand(null);
    setPendingNotePos(null);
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
              {allowAutoPlot ? "NO AUTO-FIT • STUDENT DRAFTING" : "NO AUTO-FIT • NO AUTO-PLOT"}
            </span>
          </h3>
          <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
            Set axes & scale manually. Plot points and draw straight lines or smooth freehand / control-point curves.
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setTool("origin");
              setLineStart(null);
              setSplinePoints([]);
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              tool === "origin"
                ? "bg-amber-500 border-amber-400 text-black font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
            title="Click to reposition origin (0, 0) on the grid"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Origin (0,0)</span>
          </button>

          <button
            type="button"
            onClick={() => setAxisMode((m) => (m === "q1" ? "quadrants" : "q1"))}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              axisMode === "quadrants"
                ? "bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
            title="Toggle between Quadrant I only and Full 4-Quadrant (±X, ±Y) axes"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>{axisMode === "quadrants" ? "4-Quadrant (±)" : "Q1 Axes"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTool("point");
              setLineStart(null);
              setSplinePoints([]);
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
              setSplinePoints([]);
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
              setTool("dashed");
              setLineStart(null);
              setSplinePoints([]);
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              tool === "dashed"
                ? "bg-cyan-600 border-cyan-500 text-white font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
            title="Draw dashed construction lines"
          >
            <Minus className="w-3.5 h-3.5" />
            <span>Dashed</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTool("text");
              setLineStart(null);
              setSplinePoints([]);
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              tool === "text"
                ? "bg-teal-600 border-teal-500 text-white font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
            title="Add text annotation on graph paper"
          >
            <Type className="w-3.5 h-3.5" />
            <span>Text</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTool("curve");
              setLineStart(null);
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              tool === "curve"
                ? "bg-violet-600 border-violet-500 text-white font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
            title="Click points along your plotted readings, then click Finish Curve"
          >
            <Spline className="w-3.5 h-3.5" />
            <span>Curve (Points)</span>
          </button>

          {tool === "curve" && splinePoints.length >= 2 && (
            <button
              type="button"
              onClick={handleFinishSpline}
              className="px-2.5 py-1 text-xs font-mono rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold border border-emerald-400 animate-pulse"
            >
              Finish Curve ({splinePoints.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setTool("freehand");
              setLineStart(null);
              setSplinePoints([]);
            }}
            className={`px-2.5 py-1 text-xs font-mono rounded transition flex items-center gap-1 border ${
              tool === "freehand"
                ? "bg-amber-600 border-amber-500 text-white font-bold"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
            title="Drag directly on the grid to draw a freehand pencil curve"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Freehand</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTool("eraser");
              setLineStart(null);
              setSplinePoints([]);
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
            disabled={history.length === 0 && splinePoints.length === 0}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-zinc-300 transition"
            title="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            disabled={points.length === 0 && lines.length === 0 && paths.length === 0 && annotations.length === 0}
            className="p-1.5 rounded bg-zinc-800 hover:bg-rose-950 text-zinc-400 hover:text-rose-300 disabled:opacity-30 transition"
            title="Clear all"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* AUTO-PLOT FROM TABLE BUTTON (Only when allowAutoPlot is true) */}
          {allowAutoPlot && (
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
          )}
        </div>
      </div>

      {/* Auto-Plot from Table Configuration Panel */}
      {allowAutoPlot && showAutoPlotPanel && (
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
      <div className="relative bg-[#f2faf3] rounded border-2 border-[#15803d] overflow-x-auto shadow-inner select-none flex justify-center p-2">
        <svg
          ref={svgRef}
          width={canvasWidth}
          height={canvasHeight}
          onClick={handleCanvasClick}
          onDoubleClick={() => {
            if (tool === "curve" && splinePoints.length >= 2) handleFinishSpline();
          }}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
          className={`block ${tool === "origin" ? "cursor-move" : tool === "eraser" ? "cursor-not-allowed" : "cursor-crosshair"}`}
        >
          <defs>
            {/* 1 mm fine grid (5px) */}
            <pattern id={`grid-1mm-${gridUid}`} width="5" height="5" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="5" y2="0" stroke="#86efac" strokeWidth="0.35" opacity="0.55" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#86efac" strokeWidth="0.35" opacity="0.55" />
            </pattern>

            {/* 5 mm intermediate grid (25px) */}
            <pattern id={`grid-5mm-${gridUid}`} width="25" height="25" patternUnits="userSpaceOnUse">
              <rect width="25" height="25" fill={`url(#grid-1mm-${gridUid})`} />
              <line x1="0" y1="0" x2="25" y2="0" stroke="#22c55e" strokeWidth="0.75" opacity="0.7" />
              <line x1="0" y1="0" x2="0" y2="25" stroke="#22c55e" strokeWidth="0.75" opacity="0.7" />
            </pattern>

            {/* 1 cm major grid (50px) */}
            <pattern id={`grid-1cm-${gridUid}`} width="50" height="50" patternUnits="userSpaceOnUse">
              <rect width="50" height="50" fill={`url(#grid-5mm-${gridUid})`} />
              <line x1="0" y1="0" x2="50" y2="0" stroke="#15803d" strokeWidth="1.2" />
              <line x1="0" y1="0" x2="0" y2="50" stroke="#15803d" strokeWidth="1.2" />
            </pattern>
          </defs>

          {/* Graph sheet background with grid */}
          <rect width={canvasWidth} height={canvasHeight} fill={`url(#grid-1cm-${gridUid})`} />

          {/* Student Defined Cartesian Axes from origin point */}
          <g>
            {/* Origin indicator O (0, 0) */}
            <circle cx={origin.x} cy={origin.y} r="3" fill="#14532d" />
            <text
              x={origin.x - 36}
              y={origin.y + 15}
              fill="#14532d"
              fontSize="11"
              fontFamily="monospace"
              fontWeight="bold"
            >
              O(0,0)
            </text>

            {/* Vertical Y-Axis Line (+Y and optional -Y) */}
            <line
              x1={origin.x}
              y1="20"
              x2={origin.x}
              y2={axisMode === "quadrants" ? canvasHeight - 20 : origin.y}
              stroke="#14532d"
              strokeWidth="2.2"
            />
            <polygon
              points={`${origin.x},14 ${origin.x - 4},24 ${origin.x + 4},24`}
              fill="#14532d"
            />
            {axisMode === "quadrants" && (
              <polygon
                points={`${origin.x},${canvasHeight - 14} ${origin.x - 4},${canvasHeight - 24} ${origin.x + 4},${canvasHeight - 24}`}
                fill="#14532d"
              />
            )}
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

            {/* Horizontal X-Axis Line (+X and optional -X) */}
            <line
              x1={axisMode === "quadrants" ? 20 : origin.x}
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
            {axisMode === "quadrants" && (
              <polygon
                points={`14,${origin.y} 24,${origin.y - 4} 24,${origin.y + 4}`}
                fill="#14532d"
              />
            )}
            <text
              x={canvasWidth - 140}
              y={origin.y + 18}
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

          {/* Student Freehand & Spline Curves */}
          {paths.map((p) => (
            <g key={p.id} onClick={(e) => handleErasePath(p.id, e)}>
              <path
                d={p.d}
                fill="none"
                stroke="transparent"
                strokeWidth="14"
                className="cursor-pointer"
              />
              <path
                d={p.d}
                fill="none"
                stroke="#0f172a"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="cursor-pointer"
              />
            </g>
          ))}

          {/* Active Freehand Preview */}
          {activeFreehand && activeFreehand.length >= 2 && (
            <path
              d={freehandToSvgPath(activeFreehand)}
              fill="none"
              stroke="#b45309"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="3 2"
            />
          )}

          {/* Active Manual Spline Preview & Control Points */}
          {splinePoints.length >= 2 && (
            <path
              d={catmullRomToSvgPath(splinePoints)}
              fill="none"
              stroke="#7c3aed"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          )}
          {splinePoints.map((sp, i) => (
            <circle key={i} cx={sp.x} cy={sp.y} r="3.5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1" />
          ))}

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
                strokeDasharray={ln.dashed ? "6 4" : undefined}
                strokeLinecap="round"
                className="cursor-pointer"
              />
            </g>
          ))}

          {/* Text Annotations on Graph Paper */}
          {annotations.map((ann) => (
            <text
              key={ann.id}
              x={ann.x}
              y={ann.y}
              fill="#0f172a"
              fontSize="12"
              fontFamily="monospace"
              fontWeight="bold"
              onClick={(e) => handleEraseAnnotation(ann.id, e)}
              className={tool === "eraser" ? "cursor-pointer hover:fill-rose-600" : undefined}
            >
              {ann.text}
            </text>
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

        {pendingNotePos && (
          <form
            onSubmit={handleCommitNote}
            style={{ left: `${Math.min(540, Math.max(12, pendingNotePos.x))}px`, top: `${Math.max(16, pendingNotePos.y)}px` }}
            className="absolute z-20 flex items-center gap-1 bg-zinc-900 border border-amber-500 rounded px-1.5 py-1 shadow-xl"
          >
            <input
              autoFocus
              type="text"
              value={pendingNoteText}
              onChange={(e) => setPendingNoteText(e.target.value)}
              placeholder="Annotation..."
              className="w-28 bg-zinc-950 text-white text-xs font-mono px-1.5 py-0.5 rounded border border-zinc-700 focus:outline-none"
            />
            <button type="submit" className="px-2 py-0.5 bg-amber-500 text-black text-[10px] font-mono font-bold rounded">
              Add
            </button>
            <button type="button" onClick={() => setPendingNotePos(null)} className="px-1.5 py-0.5 bg-zinc-800 text-zinc-300 text-[10px] font-mono rounded">
              ×
            </button>
          </form>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
        <span>
          {tool === "origin"
            ? "Click on the graph paper to place the (0,0) axis origin"
            : tool === "point"
            ? "Click anywhere on the grid to drop a plotted point (×)"
            : tool === "line" || tool === "dashed"
            ? lineStart
              ? "Click second endpoint to complete line"
              : "Click first endpoint to start line"
            : tool === "text"
            ? "Click on the graph grid to place a text annotation"
            : tool === "curve"
            ? "Click along your points to trace a smooth manual curve (double-click or press Finish Curve)"
            : tool === "freehand"
            ? "Click and drag across the graph sheet to draw a freehand pencil curve"
            : "Click on any point, line, curve, or text note to erase it"}
        </span>
        <span>Points: {points.length} • Lines: {lines.length} • Curves: {paths.length}</span>
      </div>
    </div>
  );
}
