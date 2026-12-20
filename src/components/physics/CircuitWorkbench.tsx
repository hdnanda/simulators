"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  CircuitWire,
  TerminalRef,
  ComponentBranch,
  DiodeParams,
  solveCircuit,
  SolverResult,
} from "@/lib/circuitEngine";
import AnalogMeter from "./AnalogMeter";
import ResistanceBoxControl, {
  STANDARD_PLUG_VALUES,
  HIGH_PLUG_VALUES,
  SHUNT_PLUG_VALUES,
  HIGH_CONVERSION_PLUG_VALUES,
  FRACTIONAL_SHUNT_PLUG_VALUES,
} from "./ResistanceBoxControl";
import ScrewGauge from "./ScrewGauge";
import {
  Trash2,
  Move,
  RotateCcw,
  Sliders,
  Scissors,
  Plus,
  PenTool,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export interface PlacedComponent {
  id: string;
  type:
    | "battery"
    | "key"
    | "rheostat"
    | "ammeter"
    | "voltmeter"
    | "galvanometer"
    | "wire_specimen"
    | "meter_bridge"
    | "jockey"
    | "resistance_box"
    | "shunt_box"
    | "shunt_wire"
    | "diode"
    | "resistor"
    | "screw_gauge";
  name: string;
  x: number;
  y: number;
  // Specific state
  state?: {
    isOpen?: boolean; // Key
    rheostatPosition?: number; // 0-100%
    rheostatMaxR?: number; // Ohms (default 30)
    pulledPlugs?: number[]; // indices of pulled plugs
    jockeyPosition?: number; // 0-100 cm
    shuntLengthCm?: number; // 0-100 cm for shunt wire
    resistancePerCm?: number; // Ohm/cm for shunt wire
    wireResistivity?: number;
    wireLengthCm?: number;
    wireDiameterMm?: number;
    resistance?: number;
    resistorLabel?: string;
    voltage?: number;
    isVariable?: boolean;
    minVoltage?: number;
    maxVoltage?: number;
    voltageStep?: number;
    galvResistance?: number;
    galvFigureOfMerit?: number;
    galvDivisions?: number;
    showSpecPlate?: boolean;
    isCenterZero?: boolean;
    boxType?: "standard" | "high" | "shunt" | "conversion_high" | "fractional_shunt";
    meterMin?: number;
    meterMax?: number;
    meterLeastCount?: number;
    meterUnit?: string;
    meterSymbol?: "V" | "A" | "mA" | "μA" | "G";
    meterMajorStep?: number;
    meterMinorStepCount?: number;
    meterScaleMultiplier?: number;
    meterInternalR?: number;
    diodeMaterial?: "Si" | "Ge";
    diodePartNo?: string;
    diodeParams?: DiodeParams;
    isExtra?: boolean; // plausible extra
  };
}

export interface BinItem {
  type: PlacedComponent["type"];
  name: string;
  defaultState?: PlacedComponent["state"];
  isExtra?: boolean;
}

interface CircuitWorkbenchProps {
  partsBin: BinItem[];
  wireDiameterMm?: number;
  screwGaugeZeroError?: number;
  onResetWorkbench?: () => void;
  galvZeroError?: number;
  meterZeroErrorA?: number;
  meterZeroErrorV?: number;
}

/**
 * Formats a small scientific number (like figure of merit k = 2.0e-5) using Unicode superscripts.
 */
function formatScientificSI(val: number): string {
  if (!val || val === 0) return "0";
  const exp = Math.floor(Math.log10(Math.abs(val)));
  const mant = val / Math.pow(10, exp);
  const supMap: Record<string, string> = {
    "-": "⁻",
    "0": "⁰",
    "1": "¹",
    "2": "²",
    "3": "³",
    "4": "⁴",
    "5": "⁵",
    "6": "⁶",
    "7": "⁷",
    "8": "⁸",
    "9": "⁹",
  };
  const supExp = String(exp)
    .split("")
    .map((ch) => supMap[ch] || ch)
    .join("");
  return `${mant.toFixed(1)}×10${supExp}`;
}

/**
 * Physical rotary voltage knob with radial scale marks and zero digital voltage readout.
 */
function RotaryVoltageKnob({
  value,
  min = 0,
  max = 3.0,
  step = 0.05,
  onChange,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (nextVal: number) => void;
}) {
  const knobRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);

  const range = max - min || 1;
  const fraction = Math.min(Math.max((value - min) / range, 0), 1);
  const angleDeg = -135 + fraction * 270;

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (!knobRef.current) return;
    const rect = knobRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2 + 4;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // Angle in degrees where 0 is straight up (-Y), -135 is bottom-left, +135 is bottom-right
    let deg = Math.atan2(dx, -dy) * (180 / Math.PI);
    deg = Math.max(-135, Math.min(135, deg));
    const f = (deg + 135) / 270;
    const rawVal = min + f * range;
    const snapped = Math.round(rawVal / step) * step;
    const clamped = Math.min(max, Math.max(min, Number(snapped.toFixed(4))));
    onChange(clamped);
  };

  // Scale ticks: 6 major intervals, 5 minor ticks per interval
  const majorCount = 6;
  const minorPerMajor = 5;
  const totalTicks = majorCount * minorPerMajor;

  return (
    <div className="no-comp-drag flex flex-col items-center pt-1 select-none">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange(Math.max(min, Number((value - step).toFixed(4))));
          }}
          className="w-5 h-5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-mono leading-none flex items-center justify-center"
          title="Decrease supply output"
        >
          −
        </button>

        <svg
          ref={knobRef}
          width="112"
          height="98"
          viewBox="0 0 112 98"
          className="cursor-pointer touch-none"
          onPointerDown={(e) => {
            e.stopPropagation();
            draggingRef.current = true;
            (e.currentTarget as SVGSVGElement).setPointerCapture?.(e.pointerId);
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            e.stopPropagation();
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            draggingRef.current = false;
            (e.currentTarget as SVGSVGElement).releasePointerCapture?.(e.pointerId);
          }}
        >
          {Array.from({ length: totalTicks + 1 }, (_, i) => {
            const frac = i / totalTicks;
            const deg = -135 + frac * 270;
            const rad = ((deg - 90) * Math.PI) / 180;
            const isMajor = i % minorPerMajor === 0;
            const rOuter = 38;
            const rInner = isMajor ? 31 : 34;
            const cx = 56;
            const cy = 53;
            const x1 = cx + rInner * Math.cos(rad);
            const y1 = cy + rInner * Math.sin(rad);
            const x2 = cx + rOuter * Math.cos(rad);
            const y2 = cy + rOuter * Math.sin(rad);
            const tickVal = min + frac * range;
            const labelR = 45;
            const lx = cx + labelR * Math.cos(rad);
            const ly = cy + labelR * Math.sin(rad);

            return (
              <g key={i}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isMajor ? "#f59e0b" : "#71717a"}
                  strokeWidth={isMajor ? 1.5 : 0.8}
                />
                {isMajor && (
                  <text
                    x={lx}
                    y={ly}
                    fill="#d4d4d8"
                    fontSize="7.5"
                    fontFamily="monospace"
                    fontWeight="600"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {Number(tickVal.toFixed(1))}
                  </text>
                )}
              </g>
            );
          })}

          {/* Physical Knurled Rotary Dial */}
          <g transform={`translate(56, 53) rotate(${angleDeg})`}>
            <circle cx="0" cy="0" r="24" fill="#18181b" stroke="#52525b" strokeWidth="2" />
            <circle cx="0" cy="0" r="19" fill="#27272a" stroke="#3f3f46" strokeWidth="1" />
            <line x1="0" y1="-4" x2="0" y2="-21" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="0" cy="0" r="3" fill="#52525b" />
          </g>
        </svg>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange(Math.min(max, Number((value + step).toFixed(4))));
          }}
          className="w-5 h-5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-mono leading-none flex items-center justify-center"
          title="Increase supply output"
        >
          +
        </button>
      </div>
      <div className="text-[8px] font-mono text-zinc-500 uppercase tracking-wider -mt-1">
        Rotate Voltage Dial (V)
      </div>
    </div>
  );
}

export default function CircuitWorkbench({
  partsBin,
  wireDiameterMm = 0.44,
  screwGaugeZeroError = 0.02,
  onResetWorkbench,
  galvZeroError = 0,
  meterZeroErrorA = 0,
  meterZeroErrorV = 0,
}: CircuitWorkbenchProps) {
  // Workbench placed components
  const [components, setComponents] = useState<PlacedComponent[]>([]);
  // Wires connecting terminals
  const [wires, setWires] = useState<CircuitWire[]>([]);
  // Wire creation state
  const [wiringStart, setWiringStart] = useState<TerminalRef | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  // Selected wire for deletion
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);

  // Dragging component state
  const [draggingCompId, setDraggingCompId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRafRef = useRef<number | null>(null);
  const componentsRef = useRef<PlacedComponent[]>([]);
  componentsRef.current = components;

  // Fullscreen mode, collapsible parts bin & uniform component scale ratio
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isBinCollapsed, setIsBinCollapsed] = useState<boolean>(false);
  const [benchScale, setBenchScale] = useState<number>(0.7);
  const [zoomedCompId, setZoomedCompId] = useState<string | null>(null);
  const workbenchContainerRef = useRef<HTMLDivElement | null>(null);

  // Workbench canvas ref
  const canvasRef = useRef<HTMLDivElement | null>(null);

  // Toggle fullscreen mode
  const toggleFullscreen = () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (workbenchContainerRef.current && !document.fullscreenElement) {
          workbenchContainerRef.current.requestFullscreen?.().catch(() => {});
        }
      } catch (_) {}
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
      } catch (_) {}
    }
  };

  // Sync fullscreen state with browser events and Esc key
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
        try {
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
        } catch (_) {}
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen]);

  // Terminal Definitions for each component type relative to component (x, y)
  const getTerminalOffsets = (type: PlacedComponent["type"]): Record<string, { x: number; y: number; label: string; color?: string }> => {
    switch (type) {
      case "battery":
        return {
          pos: { x: 20, y: 55, label: "+", color: "#ef4444" },
          neg: { x: 140, y: 55, label: "−", color: "#38bdf8" },
        };
      case "key":
        return {
          t1: { x: 20, y: 50, label: "1" },
          t2: { x: 110, y: 50, label: "2" },
        };
      case "rheostat":
        return {
          tA: { x: 20, y: 90, label: "A" },
          tB: { x: 180, y: 90, label: "B" },
          tSlider: { x: 100, y: 25, label: "Slider", color: "#f59e0b" },
        };
      case "ammeter":
      case "voltmeter":
        return {
          pos: { x: 40, y: 160, label: "+", color: "#ef4444" },
          neg: { x: 180, y: 160, label: "−", color: "#38bdf8" },
        };
      case "galvanometer":
        return {
          t1: { x: 40, y: 160, label: "+", color: "#ef4444" },
          t2: { x: 180, y: 160, label: "−", color: "#38bdf8" },
        };
      case "wire_specimen":
        return {
          t1: { x: 25, y: 50, label: "P" },
          t2: { x: 155, y: 50, label: "Q" },
        };
      case "resistor":
        return {
          t1: { x: 20, y: 52, label: "1" },
          t2: { x: 156, y: 52, label: "2" },
        };
      case "diode":
        return {
          anode: { x: 20, y: 54, label: "A (+)", color: "#f59e0b" },
          cathode: { x: 164, y: 54, label: "K (−)", color: "#e4e4e7" },
        };
      case "shunt_wire":
        return {
          t1: { x: 22, y: 82, label: "0 cm", color: "#f59e0b" },
          t2: { x: 298, y: 82, label: "Jockey", color: "#ef4444" },
        };
      case "meter_bridge":
        return {
          tLeft: { x: 30, y: 50, label: "A (0)", color: "#f59e0b" },
          tRight: { x: 570, y: 50, label: "B (100)", color: "#f59e0b" },
          tGap1A: { x: 75, y: 20, label: "G1-L" },
          tGap1B: { x: 195, y: 20, label: "G1-R" },
          tCenterD: { x: 300, y: 20, label: "Galv (D)", color: "#ef4444" },
          tGap2A: { x: 405, y: 20, label: "G2-L" },
          tGap2B: { x: 525, y: 20, label: "G2-R" },
        };
      case "jockey":
        return {
          tLead: { x: 40, y: 25, label: "Lead", color: "#ef4444" },
        };
      case "resistance_box":
      case "shunt_box":
        return {
          t1: { x: 25, y: 40, label: "In" },
          t2: { x: 245, y: 40, label: "Out" },
        };
      case "screw_gauge":
        return {};
    }
  };

  // Compute absolute terminal coordinates
  const getTerminalAbsolutePos = (comp: PlacedComponent, termId: string) => {
    const offsets = getTerminalOffsets(comp.type);
    const offset = offsets[termId] || { x: 0, y: 0 };
    return {
      x: comp.x + offset.x,
      y: comp.y + offset.y,
    };
  };

  // Add component from parts bin
  const handleAddComponent = (item: BinItem) => {
    const id = `${item.type}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newComp: PlacedComponent = {
      id,
      type: item.type,
      name: item.name,
      x: 30 + (components.length % 4) * 80,
      y: 30 + Math.floor(components.length / 4) * 60,
      state: {
        isOpen: item.type === "key" ? true : false,
        rheostatPosition: 40,
        pulledPlugs: [3],
        jockeyPosition: 50.0,
        ...item.defaultState,
      },
    };
    setComponents((prev) => [...prev, newComp]);
  };

  // Dragging components on canvas (mapped into logical unscaled stage coordinates)
  const handleCompMouseDown = (comp: PlacedComponent, e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest(".no-comp-drag")) return;
    e.stopPropagation();
    setDraggingCompId(comp.id);
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      setDragOffset({
        x: (e.clientX - rect.left) / benchScale - comp.x,
        y: (e.clientY - rect.top) / benchScale - comp.y,
      });
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const curX = (e.clientX - rect.left) / benchScale;
    const curY = (e.clientY - rect.top) / benchScale;

    // Only update mousePos if actively pulling a new wire (eliminates constant re-renders)
    if (wiringStart) {
      setMousePos({ x: curX, y: curY });
    }

    if (draggingCompId) {
      if (dragRafRef.current) cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = requestAnimationFrame(() => {
        setComponents((prev) =>
          prev.map((c) =>
            c.id === draggingCompId
              ? {
                  ...c,
                  x: Math.max(10, Math.min(rect.width / benchScale - 150, curX - dragOffset.x)),
                  y: Math.max(10, Math.min(rect.height / benchScale - 100, curY - dragOffset.y)),
                }
              : c
          )
        );
      });
    }
  };

  const handleCanvasMouseUp = () => {
    if (dragRafRef.current) {
      cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = null;
    }
    setDraggingCompId(null);
  };

  // Terminal mouse down (start wiring via click or drag)
  const handleTerminalMouseDown = (componentId: string, terminalId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!wiringStart) {
      // Start wire from this terminal
      setWiringStart({ componentId, terminalId });
    } else if (
      wiringStart.componentId !== componentId ||
      wiringStart.terminalId !== terminalId
    ) {
      // Completed via second click
      const newWire: CircuitWire = {
        id: `wire_${Date.now()}_${Math.random()}`,
        from: wiringStart,
        to: { componentId, terminalId },
      };
      setWires((prev) => [...prev, newWire]);
      setWiringStart(null);
    }
  };

  // Terminal mouse up (completes wire if user dragged from another terminal)
  const handleTerminalMouseUp = (componentId: string, terminalId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (
      wiringStart &&
      (wiringStart.componentId !== componentId || wiringStart.terminalId !== terminalId)
    ) {
      const newWire: CircuitWire = {
        id: `wire_${Date.now()}_${Math.random()}`,
        from: wiringStart,
        to: { componentId, terminalId },
      };
      setWires((prev) => [...prev, newWire]);
      setWiringStart(null);
    }
  };

  // Cancel wiring if clicked on empty canvas
  const handleCanvasClick = () => {
    setWiringStart(null);
    setSelectedWireId(null);
  };

  // Delete component & its attached wires
  const handleDeleteComponent = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (zoomedCompId === id) setZoomedCompId(null);
    setComponents((prev) => prev.filter((c) => c.id !== id));
    setWires((prev) =>
      prev.filter((w) => w.from.componentId !== id && w.to.componentId !== id)
    );
  };

  // Delete wire
  const handleDeleteWire = (wireId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setWires((prev) => prev.filter((w) => w.id !== wireId));
    setSelectedWireId(null);
  };

  // Keyboard shortcut (Delete/Backspace) to delete selected wire
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === "Delete" || e.key === "Backspace") && selectedWireId) {
        setWires((prev) => prev.filter((w) => w.id !== selectedWireId));
        setSelectedWireId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedWireId]);

  // -------------------------------------------------------------
  // REAL-TIME CIRCUIT SOLVER PIPELINE
  // -------------------------------------------------------------
  // Stable key of electrical attributes only (ignores x, y drag movement)
  const electricalKey = useMemo(() => {
    return components
      .map(
        (c) =>
          `${c.id}:${c.type}:${c.state?.isOpen ?? ""}:${c.state?.voltage ?? ""}:${c.state?.rheostatPosition ?? ""}:${c.state?.rheostatMaxR ?? ""}:${c.state?.jockeyPosition ?? ""}:${c.state?.shuntLengthCm ?? ""}:${c.state?.resistancePerCm ?? ""}:${c.state?.galvResistance ?? ""}:${c.state?.meterInternalR ?? ""}:${c.state?.resistance ?? ""}:${c.state?.boxType ?? ""}:${(c.state?.pulledPlugs || []).join(",")}`
      )
      .join("|");
  }, [components]);

  const solverBranches = useMemo(() => {
    const branches: ComponentBranch[] = [];
    const comps = componentsRef.current;

    // Find meter bridge and jockey if placed
    const meterBridge = comps.find((c) => c.type === "meter_bridge");
    const jockey = comps.find((c) => c.type === "jockey");
    const jockeyCm = meterBridge?.state?.jockeyPosition ?? 50.0;

    comps.forEach((c) => {
      switch (c.type) {
        case "battery":
          branches.push({
            id: c.id,
            type: "voltage_source",
            termA: `${c.id}:pos`,
            termB: `${c.id}:neg`,
            voltage: c.state?.voltage ?? 3.0,
            internalR: 0.4,
          });
          break;

        case "key":
          branches.push({
            id: c.id,
            type: "switch",
            termA: `${c.id}:t1`,
            termB: `${c.id}:t2`,
            isOpen: c.state?.isOpen ?? true,
          });
          break;

        case "rheostat": {
          const p = (c.state?.rheostatPosition ?? 40) / 100;
          const rMax = c.state?.rheostatMaxR ?? 30.0;
          // Resistor between A and Slider
          branches.push({
            id: `${c.id}_rAC`,
            type: "resistor",
            termA: `${c.id}:tA`,
            termB: `${c.id}:tSlider`,
            resistance: Math.max(0.01, rMax * p),
          });
          // Resistor between Slider and B
          branches.push({
            id: `${c.id}_rCB`,
            type: "resistor",
            termA: `${c.id}:tSlider`,
            termB: `${c.id}:tB`,
            resistance: Math.max(0.01, rMax * (1 - p)),
          });
          break;
        }

        case "ammeter":
          branches.push({
            id: c.id,
            type: "meter_ammeter",
            termA: `${c.id}:pos`,
            termB: `${c.id}:neg`,
            resistance: c.state?.meterInternalR ?? 0.05,
          });
          break;

        case "voltmeter":
          branches.push({
            id: c.id,
            type: "meter_voltmeter",
            termA: `${c.id}:pos`,
            termB: `${c.id}:neg`,
            resistance: c.state?.meterInternalR ?? 10000,
          });
          break;

        case "galvanometer":
          branches.push({
            id: c.id,
            type: "meter_galvanometer",
            termA: `${c.id}:t1`,
            termB: `${c.id}:t2`,
            resistance: c.state?.galvResistance || 80,
          });
          break;

        case "wire_specimen":
        case "resistor": {
          const r = c.state?.resistance ?? 5.0;
          branches.push({
            id: c.id,
            type: "resistor",
            termA: `${c.id}:t1`,
            termB: `${c.id}:t2`,
            resistance: r,
          });
          break;
        }

        case "diode": {
          branches.push({
            id: c.id,
            type: "diode",
            termA: `${c.id}:anode`,
            termB: `${c.id}:cathode`,
            diodeParams: c.state?.diodeParams,
          });
          break;
        }

        case "shunt_wire": {
          const len = c.state?.shuntLengthCm ?? 30.0;
          const rPerCm = c.state?.resistancePerCm ?? 0.05;
          branches.push({
            id: c.id,
            type: "resistor",
            termA: `${c.id}:t1`,
            termB: `${c.id}:t2`,
            resistance: Math.max(0.005, len * rPerCm),
          });
          break;
        }

        case "resistance_box": {
          const resolvedBoxType =
            c.state?.boxType ??
            (c.name.toLowerCase().includes("high") ? "high" : "standard");
          const plugValues =
            resolvedBoxType === "conversion_high"
              ? HIGH_CONVERSION_PLUG_VALUES
              : resolvedBoxType === "high"
              ? HIGH_PLUG_VALUES
              : resolvedBoxType === "fractional_shunt"
              ? FRACTIONAL_SHUNT_PLUG_VALUES
              : resolvedBoxType === "shunt"
              ? SHUNT_PLUG_VALUES
              : STANDARD_PLUG_VALUES;
          const pulled = c.state?.pulledPlugs || [];
          let sumR = 0;
          pulled.forEach((idx) => {
            sumR += plugValues[idx] || 0;
          });
          branches.push({
            id: c.id,
            type: "resistor",
            termA: `${c.id}:t1`,
            termB: `${c.id}:t2`,
            resistance: Math.max(0.005, sumR),
          });
          break;
        }

        case "shunt_box": {
          const resolvedBoxType = c.state?.boxType ?? "shunt";
          const plugValues =
            resolvedBoxType === "fractional_shunt"
              ? FRACTIONAL_SHUNT_PLUG_VALUES
              : SHUNT_PLUG_VALUES;
          const pulled = c.state?.pulledPlugs || [];
          let sumR = 0;
          pulled.forEach((idx) => {
            sumR += plugValues[idx] || 0;
          });
          branches.push({
            id: c.id,
            type: "resistor",
            termA: `${c.id}:t1`,
            termB: `${c.id}:t2`,
            resistance: Math.max(0.005, sumR),
          });
          break;
        }

        case "meter_bridge": {
          // Wire is divided into 2 arms by the jockey contact
          const totalWireR = 3.5; // ~3.5 Ohm for 1m manganin wire
          const rLeft = Math.max(0.01, (totalWireR * jockeyCm) / 100);
          const rRight = Math.max(0.01, (totalWireR * (100 - jockeyCm)) / 100);

          branches.push({
            id: `${c.id}_wireLeft`,
            type: "resistor",
            termA: `${c.id}:tLeft`,
            termB: `${c.id}:tJockeyContact`,
            resistance: rLeft,
          });
          branches.push({
            id: `${c.id}_wireRight`,
            type: "resistor",
            termA: `${c.id}:tJockeyContact`,
            termB: `${c.id}:tRight`,
            resistance: rRight,
          });
          break;
        }
      }
    });

    return branches;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [electricalKey]);

  const meterBridgeId = useMemo(
    () => components.find((c) => c.type === "meter_bridge")?.id,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [electricalKey]
  );
  const jockeyId = useMemo(
    () => components.find((c) => c.type === "jockey")?.id,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [electricalKey]
  );

  // Translate component terminal mappings to actual MNA solver
  const simulationResult: SolverResult = useMemo(() => {
    const effectiveWires = [...wires];

    // Copper strips & jockey contacts for meter bridge
    if (meterBridgeId) {
      effectiveWires.push(
        { id: `${meterBridgeId}_stripL`, from: { componentId: meterBridgeId, terminalId: "tLeft" }, to: { componentId: meterBridgeId, terminalId: "tGap1A" } },
        { id: `${meterBridgeId}_stripC1`, from: { componentId: meterBridgeId, terminalId: "tGap1B" }, to: { componentId: meterBridgeId, terminalId: "tCenterD" } },
        { id: `${meterBridgeId}_stripC2`, from: { componentId: meterBridgeId, terminalId: "tCenterD" }, to: { componentId: meterBridgeId, terminalId: "tGap2A" } },
        { id: `${meterBridgeId}_stripR`, from: { componentId: meterBridgeId, terminalId: "tGap2B" }, to: { componentId: meterBridgeId, terminalId: "tRight" } }
      );
    }

    if (meterBridgeId && jockeyId) {
      // Virtual internal contact between jockey probe and meter bridge wire contact
      effectiveWires.push({
        id: "virtual_jockey_contact",
        from: { componentId: jockeyId, terminalId: "tLead" },
        to: { componentId: meterBridgeId, terminalId: "tJockeyContact" },
      });
    }

    return solveCircuit(effectiveWires, solverBranches);
  }, [wires, solverBranches, meterBridgeId, jockeyId]);

  // Wire routing path generator (clean right-angle orthogonal / curved step routing)
  const renderWirePath = (wire: CircuitWire) => {
    const compFrom = components.find((c) => c.id === wire.from.componentId);
    const compTo = components.find((c) => c.id === wire.to.componentId);
    if (!compFrom || !compTo) return null;

    const p1 = getTerminalAbsolutePos(compFrom, wire.from.terminalId);
    const p2 = getTerminalAbsolutePos(compTo, wire.to.terminalId);

    // Stepped orthogonal bezier curve
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const midX = p1.x + dx / 2;
    const midY = p1.y + dy / 2;

    const isSelected = selectedWireId === wire.id;

    return (
      <g
        key={wire.id}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedWireId(wire.id);
        }}
        className="cursor-pointer group"
      >
        {/* Invisible wider stroke for easier clicking */}
        <path
          d={`M ${p1.x} ${p1.y} C ${midX} ${p1.y}, ${midX} ${p2.y}, ${p2.x} ${p2.y}`}
          fill="none"
          stroke="transparent"
          strokeWidth="16"
        />

        {/* Wire shadow */}
        <path
          d={`M ${p1.x} ${p1.y} C ${midX} ${p1.y + 3}, ${midX} ${p2.y + 3}, ${p2.x} ${p2.y + 3}`}
          fill="none"
          stroke="rgba(0,0,0,0.5)"
          strokeWidth="3.5"
        />

        {/* Copper / PVC insulated wire stroke */}
        <path
          d={`M ${p1.x} ${p1.y} C ${midX} ${p1.y}, ${midX} ${p2.y}, ${p2.x} ${p2.y}`}
          fill="none"
          stroke={isSelected ? "#38bdf8" : "#f59e0b"}
          strokeWidth={isSelected ? 3.5 : 2.5}
          strokeLinecap="round"
          className="transition-colors group-hover:stroke-cyan-400"
        />

        {/* Terminal lugs at ends */}
        <circle cx={p1.x} cy={p1.y} r="4.5" fill="#f59e0b" stroke="#000" strokeWidth="1" />
        <circle cx={p2.x} cy={p2.y} r="4.5" fill="#f59e0b" stroke="#000" strokeWidth="1" />

        {/* Delete button badge when selected */}
        {isSelected && (
          <g
            transform={`translate(${midX - 10}, ${midY - 10})`}
            onClick={(e) => handleDeleteWire(wire.id, e)}
            className="cursor-pointer"
          >
            <rect width="20" height="20" rx="4" fill="#ef4444" stroke="#fff" strokeWidth="1" />
            <text x="10" y="14" fill="#fff" fontSize="12" fontWeight="bold" textAnchor="middle">
              ×
            </text>
          </g>
        )}
      </g>
    );
  };

  return (
    <div
      ref={workbenchContainerRef}
      className={
        isFullscreen
          ? "fixed inset-0 z-50 w-screen h-screen bg-[#08090c] p-4 flex flex-col gap-3 overflow-hidden shadow-2xl"
          : "bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-2xl w-full flex flex-col gap-4"
      }
    >
      {/* Workshop Control Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-3 flex-wrap gap-2 flex-shrink-0">
        <div>
          <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-zinc-100 flex items-center gap-2">
            <span>Circuit Assembly Workbench</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded border font-semibold ${
                isFullscreen
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30 animate-pulse"
                  : "bg-amber-500/20 text-amber-300 border-amber-500/30"
              }`}
            >
              {isFullscreen ? "FULLSCREEN LAB (ESC TO EXIT)" : "PHYSICAL LAB TABLE"}
            </span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Drag components from the parts bin onto the bench. Click a terminal and drag to another to connect wires.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {wiringStart && (
            <span className="text-xs font-mono text-amber-400 bg-amber-950/60 px-2.5 py-1 rounded border border-amber-800 animate-pulse">
              Click destination terminal to wire (or click bench to cancel)
            </span>
          )}

          {selectedWireId && (
            <button
              type="button"
              onClick={(e) => handleDeleteWire(selectedWireId, e)}
              className="px-2.5 py-1 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded font-mono text-xs flex items-center gap-1 transition"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Cut Selected Wire</span>
            </button>
          )}

          <div className="flex items-center gap-1 bg-zinc-950 px-1.5 py-1 rounded border border-zinc-800 text-[10px] font-mono text-zinc-400">
            <span className="px-1">Scale:</span>
            {[
              { label: "60%", val: 0.6 },
              { label: "70%", val: 0.7 },
              { label: "85%", val: 0.85 },
              { label: "100%", val: 1.0 },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setBenchScale(opt.val)}
                className={`px-1.5 py-0.5 rounded transition ${
                  benchScale === opt.val
                    ? "bg-amber-500 text-black font-bold"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                }`}
                title="Uniform component scale ratio (preserved in Fullscreen)"
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setComponents([]);
              setWires([]);
              setWiringStart(null);
              setSelectedWireId(null);
              if (onResetWorkbench) onResetWorkbench();
            }}
            className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-mono text-xs rounded transition flex items-center gap-1.5 border border-zinc-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear Workbench</span>
          </button>

          {/* FULLSCREEN TOGGLE BUTTON */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className={`px-3 py-1 font-mono text-xs rounded transition flex items-center gap-1.5 border ${
              isFullscreen
                ? "bg-amber-500 hover:bg-amber-400 text-black font-bold border-amber-400 shadow-lg"
                : "bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border-zinc-700 hover:border-zinc-500"
            }`}
            title={isFullscreen ? "Exit Fullscreen Mode (ESC)" : "Enter Fullscreen Mode"}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Fullscreen Mode</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className={`flex flex-col lg:flex-row gap-4 ${isFullscreen ? "flex-1 min-h-0" : ""}`}>
        {/* ── LEFT: APPARATUS PARTS BIN ──────────────────────────────── */}
        <div
          className={`${
            isBinCollapsed ? "w-full lg:w-12 items-center p-2" : "w-full lg:w-64 p-3"
          } bg-zinc-950 border border-zinc-800 rounded-xl flex flex-col gap-2 flex-shrink-0 transition-all duration-200 ${
            isFullscreen ? "h-full overflow-hidden" : ""
          }`}
        >
          <div className="flex items-center justify-between pb-1 border-b border-zinc-800 w-full">
            {!isBinCollapsed && (
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400 flex items-center justify-between w-full pr-1">
                <span>Parts Bin</span>
                <span className="text-[10px] text-zinc-500 font-normal">Click to Place</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsBinCollapsed(!isBinCollapsed)}
              className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800 transition mx-auto lg:mx-0"
              title={isBinCollapsed ? "Expand Parts Bin" : "Collapse Parts Bin"}
            >
              {isBinCollapsed ? (
                <ChevronRight className="w-4 h-4 text-amber-400" />
              ) : (
                <ChevronLeft className="w-4 h-4 text-zinc-400" />
              )}
            </button>
          </div>

          {!isBinCollapsed ? (
            <div
              className={`grid grid-cols-2 lg:grid-cols-1 gap-2 overflow-y-auto ${
                isFullscreen ? "flex-1 min-h-0 max-h-none" : "max-h-[520px]"
              } pr-1`}
            >
              {partsBin.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleAddComponent(item)}
                  className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/50 rounded-lg text-left transition flex items-center justify-between group"
                >
                  <div>
                    <div className="text-xs font-mono font-semibold text-zinc-200 group-hover:text-amber-300">
                      {item.name}
                    </div>
                    <div className="text-[9px] font-mono text-zinc-500 uppercase mt-0.5">
                      {item.type.replace("_", " ")}
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-zinc-500 group-hover:text-amber-400" />
                </button>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-start gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsBinCollapsed(false)}
                className="text-[10px] font-mono tracking-widest text-zinc-400 hover:text-amber-300 uppercase py-2 transition"
                style={{ writingMode: "vertical-rl" }}
              >
                + Expand Parts
              </button>
            </div>
          )}
        </div>

        {/* ── RIGHT: INTERACTIVE WORKBENCH CANVAS ─────────────────────── */}
        <div
          ref={canvasRef}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onClick={handleCanvasClick}
          className={`flex-1 ${
            isFullscreen ? "h-full min-h-0" : "h-[600px]"
          } bg-[#0c0d10] border-2 border-zinc-800 rounded-xl relative overflow-hidden select-none shadow-inner`}
          style={{
            backgroundImage:
              "radial-gradient(#1e222d 1px, transparent 1px), radial-gradient(#1e222d 1px, #0c0d10 1px)",
            backgroundSize: "24px 24px",
            backgroundPosition: "0 0, 12px 12px",
          }}
        >
          {/* Empty workbench guidance */}
          {components.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-600 font-mono text-xs pointer-events-none p-6 text-center z-0">
              <span className="text-sm font-bold text-zinc-500 mb-1">Workbench is Empty</span>
              <span>Click items in the Parts Bin on the left to place components onto your lab table.</span>
              <span className="text-[11px] text-zinc-600 mt-1">Wire terminals together to form a conducting circuit.</span>
            </div>
          )}

          {/* Uniformly Scaled Stage Wrapper (Maintains consistent compact component ratio in normal & fullscreen modes) */}
          <div
            style={{
              width: `${100 / benchScale}%`,
              height: `${100 / benchScale}%`,
              transform: `scale(${benchScale})`,
              transformOrigin: "top left",
            }}
            className="relative"
          >
            {/* Canvas SVG overlay for connecting wires & rubberband */}
            <svg className="absolute inset-0 w-full h-full pointer-events-auto">
              {/* Render all established wires */}
              {wires.map(renderWirePath)}

              {/* In-progress rubberband wire */}
              {wiringStart && (
                <line
                  x1={(() => {
                    const comp = components.find((c) => c.id === wiringStart.componentId);
                    return comp ? getTerminalAbsolutePos(comp, wiringStart.terminalId).x : 0;
                  })()}
                  y1={(() => {
                    const comp = components.find((c) => c.id === wiringStart.componentId);
                    return comp ? getTerminalAbsolutePos(comp, wiringStart.terminalId).y : 0;
                  })()}
                  x2={mousePos.x}
                  y2={mousePos.y}
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                  className="animate-pulse"
                />
              )}
            </svg>

            {/* Render Placed Components */}
          {components.map((comp) => {
            const offsets = getTerminalOffsets(comp.type);
            const isZoomedComp = zoomedCompId === comp.id;

            return (
              <div
                key={comp.id}
                onMouseDown={(e) => handleCompMouseDown(comp, e)}
                style={{ left: comp.x, top: comp.y }}
                className={`absolute cursor-move ${isZoomedComp ? "z-50" : "z-10"}`}
              >
                {/* 1. BATTERY / DC SOURCE */}
                {comp.type === "battery" && (
                  <div className="w-44 bg-[#1b1e24] border-2 border-zinc-700 rounded-lg p-2.5 shadow-2xl relative">
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300 font-bold mb-2">
                      <span>
                        {comp.state?.isVariable
                          ? `DC Supply (0–${comp.state?.maxVoltage ?? 3.0} V)`
                          : `DC Cell (${comp.state?.voltage ?? 3.0} V)`}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>
                    {/* Visual Cell graphic */}
                    <div className="flex items-center justify-between px-2 py-1 bg-zinc-950 rounded border border-zinc-800 text-xs font-mono">
                      <span className="text-rose-400 font-bold">(+) POS</span>
                      <div className="h-4 w-12 bg-amber-500/20 border border-amber-500/40 rounded flex items-center justify-center text-[9px] text-amber-300">
                        {comp.state?.isVariable ? "DC VAR" : "LECLANCHÉ"}
                      </div>
                      <span className="text-sky-400 font-bold">(−) NEG</span>
                    </div>

                    {comp.state?.isVariable && (
                      <RotaryVoltageKnob
                        value={comp.state?.voltage ?? 0}
                        min={comp.state?.minVoltage ?? 0}
                        max={comp.state?.maxVoltage ?? 3.0}
                        step={comp.state?.voltageStep ?? 0.05}
                        onChange={(nextV) => {
                          setComponents((prev) =>
                            prev.map((c) =>
                              c.id === comp.id
                                ? { ...c, state: { ...c.state, voltage: nextV } }
                                : c
                            )
                          );
                        }}
                      />
                    )}
                  </div>
                )}

                {/* 2. PLUG KEY */}
                {comp.type === "key" && (
                  <div className="w-36 bg-[#1f1710] border-2 border-[#543821] rounded-lg p-2.5 shadow-2xl relative">
                    <div className="flex items-center justify-between text-[11px] font-mono text-amber-200 font-bold mb-2">
                      <span>Plug Key</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setComponents((prev) =>
                          prev.map((c) =>
                            c.id === comp.id
                              ? { ...c, state: { ...c.state, isOpen: !c.state?.isOpen } }
                              : c
                          )
                        )
                      }
                      className="w-full py-1.5 px-2 bg-zinc-950 rounded border border-[#543821] font-mono text-xs font-bold transition flex items-center justify-center gap-2 no-comp-drag"
                    >
                      <span
                        className={`w-3 h-3 rounded-full ${
                          !comp.state?.isOpen
                            ? "bg-amber-400 border border-amber-200"
                            : "bg-black border border-zinc-600"
                        }`}
                      />
                      <span>{comp.state?.isOpen ? "Plug OUT" : "Plug IN"}</span>
                    </button>
                  </div>
                )}

                {/* 3. RHEOSTAT */}
                {comp.type === "rheostat" && (
                  <div className="w-56 bg-[#18191f] border-2 border-zinc-700 rounded-lg p-2.5 shadow-2xl relative">
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300 font-bold mb-1">
                      <span>Rheostat (Rh{comp.state?.rheostatMaxR ? `, ${comp.state.rheostatMaxR} Ω` : ""})</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>
                    {/* Slider control */}
                    <div className="no-comp-drag pt-1">
                      <input
                        type="range"
                        min="2"
                        max="98"
                        step="1"
                        value={comp.state?.rheostatPosition ?? 40}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setComponents((prev) =>
                            prev.map((c) =>
                              c.id === comp.id
                                ? { ...c, state: { ...c.state, rheostatPosition: val } }
                                : c
                            )
                          );
                        }}
                        className="w-full accent-amber-500 cursor-pointer h-2 bg-zinc-800 rounded"
                      />
                      <div className="flex justify-between text-[8px] font-mono text-zinc-500 mt-0.5">
                        <span>A</span>
                        <span>Slider Contact</span>
                        <span>B</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. AMMETER (A / mA / μA) */}
                {comp.type === "ammeter" && (() => {
                  const unit = comp.state?.meterUnit ?? "A";
                  const symbol = comp.state?.meterSymbol ?? "A";
                  const max = comp.state?.meterMax ?? 1.5;
                  const min = comp.state?.meterMin ?? 0;
                  const leastCount = comp.state?.meterLeastCount ?? 0.01;
                  const majorStep = comp.state?.meterMajorStep ?? 0.25;
                  const minorStepCount = comp.state?.meterMinorStepCount ?? 5;
                  const scaleMult = comp.state?.meterScaleMultiplier ?? 1;
                  const rawAmps = simulationResult.meterReadings.ammeterCurrents[comp.id] || 0;
                  const headerLabel =
                    unit === "μA" ? "Microammeter" : unit === "mA" ? "Milliammeter" : "Ammeter";

                  return (
                    <div className="w-60 bg-zinc-900 border-2 border-zinc-700 rounded-xl p-2 shadow-2xl relative">
                      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300 font-bold mb-1">
                        <span>{headerLabel}</span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteComponent(comp.id, e)}
                          className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                        >
                          ×
                        </button>
                      </div>
                      <AnalogMeter
                        title={headerLabel}
                        symbol={symbol}
                        min={min}
                        max={max}
                        leastCount={leastCount}
                        unit={unit}
                        trueValue={rawAmps * scaleMult}
                        zeroError={meterZeroErrorA * (scaleMult === 1 ? 1 : 0)}
                        majorStep={majorStep}
                        minorStepCount={minorStepCount}
                        compact={true}
                        onZoomChange={(z) => setZoomedCompId(z ? comp.id : null)}
                      />
                    </div>
                  );
                })()}

                {/* 5. VOLTMETER */}
                {comp.type === "voltmeter" && (() => {
                  const unit = comp.state?.meterUnit ?? "V";
                  const symbol = comp.state?.meterSymbol ?? "V";
                  const max = comp.state?.meterMax ?? 3.0;
                  const min = comp.state?.meterMin ?? 0;
                  const leastCount = comp.state?.meterLeastCount ?? 0.01;
                  const majorStep = comp.state?.meterMajorStep ?? 0.5;
                  const minorStepCount = comp.state?.meterMinorStepCount ?? 5;
                  const scaleMult = comp.state?.meterScaleMultiplier ?? 1;
                  const rawVolts = simulationResult.meterReadings.voltmeterVoltages[comp.id] || 0;

                  return (
                    <div className="w-60 bg-zinc-900 border-2 border-zinc-700 rounded-xl p-2 shadow-2xl relative">
                      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300 font-bold mb-1">
                        <span>Voltmeter (0–{max} {unit})</span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteComponent(comp.id, e)}
                          className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                        >
                          ×
                        </button>
                      </div>
                      <AnalogMeter
                        title="Voltmeter"
                        symbol={symbol}
                        min={min}
                        max={max}
                        leastCount={leastCount}
                        unit={unit}
                        trueValue={rawVolts * scaleMult}
                        zeroError={meterZeroErrorV * (max === 3.0 ? 1 : 0)}
                        majorStep={majorStep}
                        minorStepCount={minorStepCount}
                        compact={true}
                        onZoomChange={(z) => setZoomedCompId(z ? comp.id : null)}
                      />
                    </div>
                  );
                })()}

                {/* 6. GALVANOMETER */}
                {comp.type === "galvanometer" && (
                  <div className="w-60 bg-zinc-900 border-2 border-zinc-700 rounded-xl p-2 shadow-2xl relative">
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300 font-bold mb-1">
                      <span>Galvanometer</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>
                    {/* Deflection: Amps / k */}
                    {(() => {
                      const ig = simulationResult.meterReadings.galvanometerCurrents[comp.id] || 0;
                      const k = comp.state?.galvFigureOfMerit || 2.0e-5;
                      const defl = ig / k;
                      const isCenterZero = comp.state?.isCenterZero !== false;
                      const maxDiv = comp.state?.galvDivisions ?? 30;
                      const minorStep = comp.state?.showSpecPlate && isCenterZero ? 10 : 5;
                      return (
                        <>
                          <AnalogMeter
                            title="Galvanometer"
                            symbol="G"
                            min={isCenterZero ? -maxDiv : 0}
                            max={maxDiv}
                            leastCount={1}
                            unit="div"
                            trueValue={defl}
                            zeroError={galvZeroError}
                            isCenterZero={isCenterZero}
                            majorStep={isCenterZero ? 10 : 5}
                            minorStepCount={minorStep}
                            compact={true}
                            onZoomChange={(z) => setZoomedCompId(z ? comp.id : null)}
                          />
                          {comp.state?.showSpecPlate && (
                            <div className="mt-1.5 bg-gradient-to-b from-zinc-800 to-zinc-900 border border-amber-500/40 rounded px-2 py-1 flex items-center justify-between text-[9.5px] font-mono shadow-inner">
                              <span className="text-amber-300 font-bold">
                                G = {(comp.state.galvResistance ?? 80).toFixed(1)} Ω
                              </span>
                              <span className="text-zinc-600">|</span>
                              <span className="text-amber-200 font-bold">
                                k = {formatScientificSI(k)} A/div
                              </span>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* 7. TEST WIRE SPECIMEN */}
                {comp.type === "wire_specimen" && (
                  <div className="w-48 bg-[#1f1710] border-2 border-[#543821] rounded-lg p-2.5 shadow-2xl relative">
                    <div className="flex items-center justify-between text-[11px] font-mono text-amber-200 font-bold mb-1">
                      <span>{comp.name}</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>
                    <div className="w-full h-2 bg-gradient-to-r from-amber-600 via-amber-300 to-amber-700 rounded-full my-2 border border-amber-900" />
                    <div className="text-[9px] font-mono text-zinc-400 text-center">
                      L = {comp.state?.wireLengthCm || 75.0} cm on Mount
                    </div>
                  </div>
                )}

                {/* 8. METER BRIDGE */}
                {comp.type === "meter_bridge" && (
                  <div className="w-[600px] bg-[#1a140f] border-2 border-[#3d2716] rounded-xl p-3 shadow-2xl relative">
                    <div className="flex items-center justify-between text-xs font-mono text-amber-300 font-bold mb-2">
                      <span>1-Meter Bridge (100.0 cm Wire on Meter Scale)</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>

                    {/* Scale & Stretched Wire */}
                    <div className="relative bg-[#e8d8b8] text-black rounded px-3 py-2 border border-[#b89f72]">
                      <div className="relative h-4 flex items-center">
                        <div className="w-full h-1 bg-gradient-to-r from-zinc-700 via-zinc-400 to-zinc-700 rounded-full" />
                        {/* Jockey contact pin position */}
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-4 bg-red-600 rounded-t-sm pointer-events-none"
                          style={{ left: `${comp.state?.jockeyPosition ?? 50}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[8px] font-mono font-bold text-[#4a3b22] pt-0.5 border-t border-[#8c734b]">
                        <span>0 cm</span>
                        <span>25 cm</span>
                        <span>50 cm</span>
                        <span>75 cm</span>
                        <span>100 cm</span>
                      </div>
                    </div>

                    {/* Draggable jockey slider along the wire */}
                    <div className="no-comp-drag mt-2 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-zinc-400">
                        Slide Jockey: {(comp.state?.jockeyPosition ?? 50).toFixed(1)} cm
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="0.1"
                        value={comp.state?.jockeyPosition ?? 50}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setComponents((prev) =>
                            prev.map((c) =>
                              c.id === comp.id
                                ? { ...c, state: { ...c.state, jockeyPosition: val } }
                                : c
                            )
                          );
                        }}
                        className="w-72 accent-amber-500 cursor-pointer h-2 bg-zinc-800 rounded"
                      />
                    </div>
                  </div>
                )}

                {/* 9. JOCKEY PROBE */}
                {comp.type === "jockey" && (
                  <div className="w-24 bg-[#1f1710] border-2 border-amber-600 rounded-lg p-2 shadow-2xl relative text-center">
                    <div className="flex items-center justify-between text-[10px] font-mono text-amber-300 font-bold mb-1">
                      <span>Jockey</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>
                    <PenTool className="w-5 h-5 text-amber-400 mx-auto" />
                    <div className="text-[8px] font-mono text-zinc-400 mt-1">Lead Terminal</div>
                  </div>
                )}

                {/* 10. RESISTANCE BOX & SHUNT BOX */}
                {(comp.type === "resistance_box" || comp.type === "shunt_box") && (
                  <div className="w-72 cursor-move">
                    <ResistanceBoxControl
                      label={comp.name}
                      type={
                        comp.state?.boxType ??
                        (comp.type === "shunt_box"
                          ? "shunt"
                          : comp.name.toLowerCase().includes("high")
                          ? "high"
                          : "standard")
                      }
                      activePlugs={new Set(comp.state?.pulledPlugs || [])}
                      onTogglePlug={(idx) => {
                        setComponents((prev) =>
                          prev.map((c) => {
                            if (c.id !== comp.id) return c;
                            const cur = new Set(c.state?.pulledPlugs || []);
                            if (cur.has(idx)) cur.delete(idx);
                            else cur.add(idx);
                            return {
                              ...c,
                              state: { ...c.state, pulledPlugs: Array.from(cur) },
                            };
                          })
                        );
                      }}
                      onDelete={() =>
                        handleDeleteComponent(comp.id, { stopPropagation: () => {} } as any)
                      }
                    />
                  </div>
                )}

                {/* 10B. SHUNT WIRE WITH MOVABLE CONTACT & GRADUATED SCALE */}
                {comp.type === "shunt_wire" && (
                  <div className="w-80 bg-[#1a140f] border-2 border-[#422c1b] rounded-xl p-2.5 shadow-2xl relative">
                    <div className="flex items-center justify-between text-[11px] font-mono text-amber-200 font-bold mb-1.5">
                      <span>Shunt Wire Apparatus</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>

                    {/* Wire Spec Tag */}
                    <div className="bg-zinc-900 border border-amber-500/30 rounded px-2 py-0.5 mb-2 flex items-center justify-between text-[9.5px] font-mono text-amber-300">
                      <span>Manganin Alloy</span>
                      <span>r/L = {(comp.state?.resistancePerCm ?? 0.05).toFixed(3)} Ω/cm</span>
                    </div>

                    {/* Graduated Scale & Movable Contact */}
                    <div className="relative bg-[#e8d8b8] text-black rounded px-2.5 py-1.5 border border-[#b89f72]">
                      <div className="relative h-4 flex items-center">
                        <div className="w-full h-1 bg-gradient-to-r from-zinc-700 via-zinc-400 to-zinc-700 rounded-full" />
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-4 bg-red-600 rounded-t-sm pointer-events-none"
                          style={{ left: `${comp.state?.shuntLengthCm ?? 30}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[8px] font-mono font-bold text-[#4a3b22] pt-0.5 border-t border-[#8c734b]">
                        <span>0</span>
                        <span>25</span>
                        <span>50</span>
                        <span>75</span>
                        <span>100 cm</span>
                      </div>
                    </div>

                    <div className="no-comp-drag mt-2 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-zinc-300 whitespace-nowrap">
                        l = {(comp.state?.shuntLengthCm ?? 30).toFixed(1)} cm
                      </span>
                      <input
                        type="range"
                        min="0.5"
                        max="100.0"
                        step="0.1"
                        value={comp.state?.shuntLengthCm ?? 30}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setComponents((prev) =>
                            prev.map((c) =>
                              c.id === comp.id
                                ? { ...c, state: { ...c.state, shuntLengthCm: val } }
                                : c
                            )
                          );
                        }}
                        className="flex-1 accent-amber-500 cursor-pointer h-1.5 bg-zinc-800 rounded"
                      />
                    </div>
                  </div>
                )}

                {/* 10C. P-N JUNCTION DIODE COMPONENT */}
                {comp.type === "diode" && (
                  <div className="w-[184px] bg-[#181a20] border-2 border-zinc-700 rounded-lg p-2.5 shadow-2xl relative">
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-200 font-bold mb-1.5">
                      <span>{comp.state?.diodePartNo || comp.name}</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>
                    <div className="bg-zinc-950 border border-zinc-800 rounded px-2 py-2 flex flex-col items-center gap-1">
                      <div className="w-full flex items-center justify-center">
                        {/* Left lead */}
                        <div className="flex-1 h-0.5 bg-zinc-400" />
                        {/* Physical Diode Package Body */}
                        {comp.state?.diodeMaterial === "Ge" ? (
                          <div className="w-16 h-5 rounded-sm bg-gradient-to-b from-amber-700/80 via-amber-800/70 to-amber-950/90 border border-amber-500/50 relative flex items-center justify-between px-1 shadow-inner">
                            <span className="text-[7px] font-mono text-amber-200/80">Ge</span>
                            {/* Silver/Dark Cathode Band on Right */}
                            <div className="w-2.5 h-full bg-zinc-200 border-l border-zinc-500 -mr-1" />
                          </div>
                        ) : (
                          <div className="w-16 h-5 rounded-sm bg-gradient-to-b from-zinc-700 via-zinc-900 to-black border border-zinc-600 relative flex items-center justify-between px-1.5 shadow-inner">
                            <span className="text-[7px] font-mono text-zinc-400">Si</span>
                            {/* Silver Cathode Identification Band on Right */}
                            <div className="w-2.5 h-full bg-zinc-300 border-l border-zinc-500 -mr-1.5" />
                          </div>
                        )}
                        {/* Right lead */}
                        <div className="flex-1 h-0.5 bg-zinc-400" />
                      </div>
                      {/* Subtle schematic etching for polarity identification */}
                      <div className="w-full flex items-center justify-between text-[9px] font-mono text-zinc-400 px-1 pt-0.5">
                        <span className="text-amber-300 font-bold">A (+)</span>
                        <span className="text-zinc-500 tracking-tighter">──▷|──</span>
                        <span className="text-zinc-200 font-bold">K (−)</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 10D. FIXED RESISTOR */}
                {comp.type === "resistor" && (
                  <div className="w-44 bg-[#1c1a17] border-2 border-zinc-700 rounded-lg p-2.5 shadow-2xl relative">
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-300 font-bold mb-1.5">
                      <span>Resistor ({comp.state?.resistorLabel ?? `${comp.state?.resistance ?? 100} Ω`})</span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag"
                      >
                        ×
                      </button>
                    </div>
                    <div className="bg-zinc-950 border border-zinc-800 rounded px-2 py-2 flex items-center justify-center">
                      <div className="flex-1 h-0.5 bg-zinc-400" />
                      <div className="w-16 h-4 rounded-full bg-gradient-to-b from-amber-200/80 to-amber-300/60 border border-amber-700 flex items-center justify-evenly px-1.5">
                        <span className="w-1.5 h-full bg-amber-900" />
                        <span className="w-1.5 h-full bg-black" />
                        <span className={`w-1.5 h-full ${(comp.state?.resistance ?? 100) >= 1000 ? "bg-red-600" : "bg-amber-900"}`} />
                        <span className="w-1 h-full bg-amber-500" />
                      </div>
                      <div className="flex-1 h-0.5 bg-zinc-400" />
                    </div>
                  </div>
                )}

                {/* 11. SCREW GAUGE */}
                {comp.type === "screw_gauge" && (
                  <div className="w-80 cursor-move relative">
                    <div className="flex justify-end mb-1">
                      <button
                        type="button"
                        onClick={(e) => handleDeleteComponent(comp.id, e)}
                        className="text-zinc-500 hover:text-rose-400 no-comp-drag px-1 text-xs font-mono font-bold"
                        title="Remove from workbench"
                      >
                        ×
                      </button>
                    </div>
                    <ScrewGauge
                      wireDiameterMm={wireDiameterMm}
                      zeroErrorMm={screwGaugeZeroError}
                    />
                  </div>
                )}

                {/* Render Visible Connection Terminals for this Component */}
                {Object.entries(offsets).map(([termId, off]) => {
                  const isStarted =
                    wiringStart?.componentId === comp.id &&
                    wiringStart?.terminalId === termId;
                  const isAvailableTarget =
                    wiringStart !== null &&
                    (wiringStart.componentId !== comp.id || wiringStart.terminalId !== termId);

                  return (
                    <div
                      key={termId}
                      onMouseDown={(e) => handleTerminalMouseDown(comp.id, termId, e)}
                      onMouseUp={(e) => handleTerminalMouseUp(comp.id, termId, e)}
                      style={{ left: off.x - 9, top: off.y - 9 }}
                      className={`no-comp-drag absolute w-[18px] h-[18px] rounded-full border-2 transition-all cursor-pointer z-30 flex items-center justify-center group/term ${
                        isStarted
                          ? "bg-amber-400 border-white scale-125 shadow-[0_0_12px_#f59e0b]"
                          : isAvailableTarget
                          ? "bg-zinc-900 border-amber-400 animate-pulse hover:scale-125 hover:bg-amber-500"
                          : "bg-zinc-950 border-zinc-400 hover:border-amber-400 hover:scale-125"
                      }`}
                      title={`Terminal ${off.label}`}
                    >
                      <div
                        className="w-2 h-2 rounded-full shadow-inner"
                        style={{ backgroundColor: off.color || "#e2e8f0" }}
                      />
                      {/* Tooltip badge on hover */}
                      <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 bg-black/90 text-[9px] font-mono text-amber-300 px-1.5 py-0.5 rounded border border-zinc-700 whitespace-nowrap opacity-0 group-hover/term:opacity-100 transition-opacity z-40">
                        {off.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
          </div>
        </div>
      </div>
    </div>
  );
}
