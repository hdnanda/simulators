"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  CircuitWire,
  ComponentBranch,
  DiodeParams,
  SolverResult,
  TerminalRef,
  solveCircuit,
} from "@/lib/circuitEngine";
import DiodeApparatusMeter from "./DiodeApparatusMeter";
import { Maximize2, Minimize2, Scissors, Unplug, X } from "lucide-react";

export interface ApparatusModelConfig {
  diodeFwdParams: DiodeParams;
  diodeRevParams: DiodeParams;
  fwdSupplyInternalR?: number; // Default ~130 Ohm
  revSupplyInternalR?: number; // Default ~4700 Ohm
  ammeterR10mA?: number;       // Default 5.0 Ohm
  ammeterR1mA?: number;        // Default 50.0 Ohm
  voltmeterR2V?: number;       // Default 20000 Ohm
  voltmeterR100V?: number;     // Default 250000 Ohm
  amZeroErrFrac?: number;      // Deterministic mechanical needle zero offset fraction
  vmZeroErrFrac?: number;
}

interface ApparatusTerminalSpec {
  id: string;
  componentId: string;
  terminalId: string;
  x: number; // Logical 920x560 coordinate
  y: number;
  polarity: "pos" | "neg";
  panelLabel: string;
  ariaLabel: string;
}

// Physical panel coordinates (920 x 560) mapped cleanly to separate electrical node identifiers
export const APPARATUS_TERMINALS: ApparatusTerminalSpec[] = [
  // Voltmeter (Upper Left)
  {
    id: "vm_pos",
    componentId: "voltmeter",
    terminalId: "pos",
    x: 170,
    y: 326,
    polarity: "pos",
    panelLabel: "+",
    ariaLabel: "Voltmeter Positive Terminal (+)",
  },
  {
    id: "vm_neg",
    componentId: "voltmeter",
    terminalId: "neg",
    x: 270,
    y: 326,
    polarity: "neg",
    panelLabel: "−",
    ariaLabel: "Voltmeter Negative Terminal (−)",
  },
  // Ammeter (Upper Right)
  {
    id: "am_pos",
    componentId: "ammeter",
    terminalId: "pos",
    x: 650,
    y: 326,
    polarity: "pos",
    panelLabel: "+",
    ariaLabel: "Ammeter Positive Terminal (+)",
  },
  {
    id: "am_neg",
    componentId: "ammeter",
    terminalId: "neg",
    x: 750,
    y: 326,
    polarity: "neg",
    panelLabel: "−",
    ariaLabel: "Ammeter Negative Terminal (−)",
  },
  // 0-2V DC Supply (Lower Left)
  {
    id: "fwd_pos",
    componentId: "fwd_supply",
    terminalId: "pos",
    x: 92,
    y: 368,
    polarity: "pos",
    panelLabel: "+",
    ariaLabel: "0–2V DC Output Positive (+)",
  },
  {
    id: "fwd_neg",
    componentId: "fwd_supply",
    terminalId: "neg",
    x: 92,
    y: 476,
    polarity: "neg",
    panelLabel: "−",
    ariaLabel: "0–2V DC Output Negative (−)",
  },
  // Upper Diode Pair (labeled FORWARD BIAS)
  {
    id: "df_a",
    componentId: "diode_fwd",
    terminalId: "anode",
    x: 382,
    y: 378,
    polarity: "pos",
    panelLabel: "A",
    ariaLabel: "Upper Diode Anode (A)",
  },
  {
    id: "df_k",
    componentId: "diode_fwd",
    terminalId: "cathode",
    x: 538,
    y: 378,
    polarity: "neg",
    panelLabel: "K",
    ariaLabel: "Upper Diode Cathode (K)",
  },
  // Lower Diode Pair (labeled REVERSE BIAS)
  {
    id: "dr_a",
    componentId: "diode_rev",
    terminalId: "anode",
    x: 382,
    y: 466,
    polarity: "pos",
    panelLabel: "A",
    ariaLabel: "Lower Diode Anode (A)",
  },
  {
    id: "dr_k",
    componentId: "diode_rev",
    terminalId: "cathode",
    x: 538,
    y: 466,
    polarity: "neg",
    panelLabel: "K",
    ariaLabel: "Lower Diode Cathode (K)",
  },
  // 0-100V DC Supply (Lower Right)
  {
    id: "rev_pos",
    componentId: "rev_supply",
    terminalId: "pos",
    x: 828,
    y: 368,
    polarity: "pos",
    panelLabel: "+",
    ariaLabel: "0–100V DC Output Positive (+)",
  },
  {
    id: "rev_neg",
    componentId: "rev_supply",
    terminalId: "neg",
    x: 828,
    y: 476,
    polarity: "neg",
    panelLabel: "−",
    ariaLabel: "0–100V DC Output Negative (−)",
  },
];

interface PatchCable extends CircuitWire {
  color: string;
}

const CABLE_COLORS = [
  { name: "Red Lead", hex: "#dc2626" },
  { name: "Black Lead", hex: "#1f2937" },
  { name: "Blue Lead", hex: "#2563eb" },
];

interface RotaryPanelKnobProps {
  value: number;
  max: number;
  coarseStep: number;
  fineStep: number;
  label: string;
  onChange: (nextVal: number) => void;
}

/**
 * Physical fluted black rotary knob with off-white center cap, surrounding tapered arc,
 * vertical or circular pointer dragging, and mouse wheel / Shift fine control.
 * Zero digital voltage tooltips or numbers are ever shown.
 */
function PhysicalRotaryKnob({
  value,
  max,
  coarseStep,
  fineStep,
  label,
  onChange,
}: RotaryPanelKnobProps) {
  const knobRef = useRef<SVGSVGElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startY: number;
    startValue: number;
    lastAngle: number | null;
    mode: "pending" | "vertical" | "circular";
  }>({
    active: false,
    startY: 0,
    startValue: 0,
    lastAngle: null,
    mode: "pending",
  });

  const fraction = Math.min(Math.max(value / (max || 1), 0), 1);
  // -135 deg (min) to +135 deg (max)
  const angleDeg = -135 + fraction * 270;

  const snapClamp = (raw: number, stepSize: number) => {
    const snapped = Math.round(raw / stepSize) * stepSize;
    return Math.min(max, Math.max(0, Number(snapped.toFixed(4))));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation();
    if (!knobRef.current) return;
    const rect = knobRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2 + 4;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);

    dragStateRef.current = {
      active: true,
      startY: e.clientY,
      startValue: value,
      lastAngle: dist > 16 ? Math.atan2(dx, -dy) * (180 / Math.PI) : null,
      mode: dist > 20 ? "circular" : "vertical",
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const st = dragStateRef.current;
    if (!st.active || !knobRef.current) return;
    e.stopPropagation();

    const stepSize = e.shiftKey ? fineStep : coarseStep;

    if (st.mode === "circular") {
      const rect = knobRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2 + 4;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      if (Math.hypot(dx, dy) > 12) {
        let deg = Math.atan2(dx, -dy) * (180 / Math.PI);
        deg = Math.max(-135, Math.min(135, deg));
        const f = (deg + 135) / 270;
        const target = e.shiftKey
          ? value + ((f * max - value) * 0.25)
          : f * max;
        onChange(snapClamp(target, stepSize));
        return;
      }
    }

    // Smooth vertical dragging fallback
    const deltaY = st.startY - e.clientY;
    const sensitivity = e.shiftKey ? 520 : 180;
    const nextRaw = st.startValue + (deltaY / sensitivity) * max;
    onChange(snapClamp(nextRaw, stepSize));
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    dragStateRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const dir = e.deltaY < 0 ? 1 : -1;
    const step = e.shiftKey ? fineStep : coarseStep;
    onChange(snapClamp(value + dir * step, fineStep));
  };

  return (
    <div className="w-full flex flex-col items-center select-none">
      <svg
        ref={knobRef}
        viewBox="0 0 108 100"
        className="w-full h-auto block cursor-grab active:cursor-grabbing touch-none overflow-visible"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        aria-label={`${label} Rotary Voltage Control`}
      >
        {/* Signature Tapered Black Crescent Arc Matching Photograph */}
        <path
          d="M 16 48 A 39 39 0 0 1 92 48 L 87 51 A 33 33 0 0 0 21 48 Z"
          fill="#111827"
          opacity="0.92"
        />

        {/* Subtle Mechanical Travel Graduation Notches Around Outer Arc (No Numbers) */}
        {Array.from({ length: 13 }, (_, idx) => {
          const deg = -135 + (idx / 12) * 270;
          const rad = ((deg - 90) * Math.PI) / 180;
          const isEnd = idx === 0 || idx === 6 || idx === 12;
          const r1 = 36;
          const r2 = isEnd ? 41 : 39;
          return (
            <line
              key={idx}
              x1={54 + r1 * Math.cos(rad)}
              y1={56 + r1 * Math.sin(rad)}
              x2={54 + r2 * Math.cos(rad)}
              y2={56 + r2 * Math.sin(rad)}
              stroke="#1f2937"
              strokeWidth={isEnd ? 1.5 : 0.9}
              opacity="0.7"
            />
          );
        })}

        {/* Drop Shadow */}
        <circle cx="56" cy="59" r="30" fill="rgba(0,0,0,0.35)" />

        {/* Rotating Fluted Black Knob + Light-Grey Center Cap */}
        <g transform={`translate(54, 56) rotate(${angleDeg})`}>
          {/* Outer Fluted Grips */}
          {Array.from({ length: 10 }, (_, idx) => {
            const rad = (idx * 36 * Math.PI) / 180;
            return (
              <circle
                key={idx}
                cx={27 * Math.cos(rad)}
                cy={27 * Math.sin(rad)}
                r="5.5"
                fill="#111317"
                stroke="#27272a"
                strokeWidth="0.7"
              />
            );
          })}
          {/* Main Black Knob Body */}
          <circle cx="0" cy="0" r="27" fill="#181a1f" stroke="#09090b" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="22" fill="#202228" stroke="#32363e" strokeWidth="1" />
          {/* Light-Colored Center Insert Cap Matching Photo */}
          <circle cx="0" cy="0" r="14.5" fill="#e5e7eb" stroke="#9ca3af" strokeWidth="1" />
          {/* Engraved Pointer Notch */}
          <rect x="-1.6" y="-26.5" width="3.2" height="12" rx="1" fill="#f8fafc" />
          <line x1="0" y1="-14" x2="0" y2="-24" stroke="#111827" strokeWidth="1.4" />
        </g>
      </svg>

      {/* Fine Step Nudges + Engraved Panel Label */}
      <div className="flex items-center gap-1.5 -mt-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange(snapClamp(value - fineStep, fineStep));
          }}
          className="w-4 h-4 rounded bg-zinc-300 hover:bg-zinc-400 text-zinc-900 font-mono text-[10px] font-bold flex items-center justify-center border border-zinc-500 leading-none"
          title="Fine decrease"
        >
          −
        </button>
        <span className="text-[9.5px] md:text-[11px] font-sans font-extrabold tracking-tight text-zinc-900 uppercase whitespace-nowrap">
          {label}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange(snapClamp(value + fineStep, fineStep));
          }}
          className="w-4 h-4 rounded bg-zinc-300 hover:bg-zinc-400 text-zinc-900 font-mono text-[10px] font-bold flex items-center justify-center border border-zinc-500 leading-none"
          title="Fine increase"
        >
          +
        </button>
      </div>
    </div>
  );
}

interface RangeToggleSwitchProps {
  topLabel: string;
  bottomLabel: string;
  value: "top" | "bottom";
  onToggle: () => void;
}

function RangeToggleSwitch({ topLabel, bottomLabel, value, onToggle }: RangeToggleSwitchProps) {
  const isTop = value === "top";
  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <span className="text-[11px] font-sans font-bold text-zinc-900 tracking-tight">
        {topLabel}
      </span>
      <button
        type="button"
        onClick={onToggle}
        className="relative w-8 h-10 flex items-center justify-center cursor-pointer group"
        aria-label={`Toggle between ${topLabel} and ${bottomLabel}`}
      >
        {/* Threaded brass/chrome bushing nut */}
        <span className="w-6 h-6 rounded-full bg-gradient-to-b from-zinc-300 to-zinc-500 border border-zinc-700 shadow-inner flex items-center justify-center">
          <span className="w-3.5 h-3.5 rounded-full bg-zinc-800" />
        </span>
        {/* Red toggle bat matching photograph */}
        <span
          className={`absolute w-2.5 h-6 rounded-full bg-gradient-to-r from-red-500 via-red-600 to-red-800 border border-red-950 shadow-md transition-transform duration-150 ${
            isTop ? "-translate-y-2.5 -rotate-6" : "translate-y-2.5 rotate-6"
          }`}
        />
      </button>
      <span className="text-[11px] font-sans font-bold text-zinc-900 tracking-tight">
        {bottomLabel}
      </span>
    </div>
  );
}

interface DiodeCharacteristicApparatusProps {
  modelConfig: ApparatusModelConfig;
  sessionSeed: number;
}

export default function DiodeCharacteristicApparatus({
  modelConfig,
  sessionSeed,
}: DiodeCharacteristicApparatusProps) {
  const uid = useId().replace(/:/g, "");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Apparatus hardware state (reset on new sessionSeed)
  const [powerOn, setPowerOn] = useState<boolean>(false);
  const [ammeterRange, setAmmeterRange] = useState<"10mA" | "1mA">("10mA");
  const [voltmeterRange, setVoltmeterRange] = useState<"2V" | "100V">("2V");
  const [fwdVoltage, setFwdVoltage] = useState<number>(0);
  const [revVoltage, setRevVoltage] = useState<number>(0);

  // Patch cables & wiring interaction
  const [cables, setCables] = useState<PatchCable[]>([]);
  const [selectedCableId, setSelectedCableId] = useState<string | null>(null);
  const [selectedColorIdx, setSelectedColorIdx] = useState<number>(0);
  const [wiringOrigin, setWiringOrigin] = useState<{
    terminal: ApparatusTerminalSpec;
    downX: number;
    downY: number;
    hasDragged: boolean;
    fixedColor?: string;
  } | null>(null);
  const [cursorLogical, setCursorLogical] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Meter enlarged view & fullscreen
  const [inspectedMeter, setInspectedMeter] = useState<"ammeter" | "voltmeter" | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Reset apparatus state whenever a new trial sessionSeed arrives
  useEffect(() => {
    setPowerOn(false);
    setAmmeterRange("10mA");
    setVoltmeterRange("2V");
    setFwdVoltage(0);
    setRevVoltage(0);
    setCables([]);
    setSelectedCableId(null);
    setWiringOrigin(null);
    setInspectedMeter(null);
  }, [sessionSeed]);

  // Fullscreen management (matching CircuitWorkbench conventions)
  const toggleFullscreen = () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (containerRef.current && !document.fullscreenElement) {
          containerRef.current.requestFullscreen?.().catch(() => {});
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

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) setIsFullscreen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (wiringOrigin) setWiringOrigin(null);
        else if (inspectedMeter) setInspectedMeter(null);
        else if (isFullscreen) {
          setIsFullscreen(false);
          try {
            if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
          } catch (_) {}
        }
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedCableId) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          setCables((prev) => prev.filter((c) => c.id !== selectedCableId));
          setSelectedCableId(null);
        }
      }
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isFullscreen, wiringOrigin, inspectedMeter, selectedCableId]);

  // Convert client pointer position to logical 920 x 560 panel coordinates
  const toLogicalCoords = (clientX: number, clientY: number) => {
    if (!panelRef.current) return { x: 0, y: 0 };
    const rect = panelRef.current.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * 920,
      y: ((clientY - rect.top) / (rect.height || 1)) * 560,
    };
  };

  const findNearestTerminal = (lx: number, ly: number, maxDist = 26): ApparatusTerminalSpec | null => {
    let best: ApparatusTerminalSpec | null = null;
    let bestD = maxDist;
    for (const t of APPARATUS_TERMINALS) {
      const d = Math.hypot(t.x - lx, t.y - ly);
      if (d <= bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  };

  const handleTerminalPointerDown = (term: ApparatusTerminalSpec, e: React.PointerEvent) => {
    e.stopPropagation();
    const pos = toLogicalCoords(e.clientX, e.clientY);

    if (wiringOrigin) {
      if (wiringOrigin.terminal.id !== term.id) {
        // Complete via click-click
        const color =
          wiringOrigin.fixedColor ||
          CABLE_COLORS[(selectedColorIdx + cables.length) % CABLE_COLORS.length].hex;
        const newCable: PatchCable = {
          id: `cable_${Date.now()}_${Math.random()}`,
          from: { componentId: wiringOrigin.terminal.componentId, terminalId: wiringOrigin.terminal.terminalId },
          to: { componentId: term.componentId, terminalId: term.terminalId },
          color,
        };
        setCables((prev) => [...prev, newCable]);
        setWiringOrigin(null);
        setSelectedCableId(null);
      } else {
        setWiringOrigin(null);
      }
      return;
    }

    setCursorLogical(pos);
    setWiringOrigin({
      terminal: term,
      downX: pos.x,
      downY: pos.y,
      hasDragged: false,
    });
  };

  const handlePanelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wiringOrigin) return;
    const pos = toLogicalCoords(e.clientX, e.clientY);
    setCursorLogical(pos);
    if (!wiringOrigin.hasDragged && Math.hypot(pos.x - wiringOrigin.downX, pos.y - wiringOrigin.downY) > 10) {
      setWiringOrigin((prev) => (prev ? { ...prev, hasDragged: true } : null));
    }
  };

  const handlePanelPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wiringOrigin) return;
    const pos = toLogicalCoords(e.clientX, e.clientY);
    if (wiringOrigin.hasDragged) {
      const target = findNearestTerminal(pos.x, pos.y, 28);
      if (target && target.id !== wiringOrigin.terminal.id) {
        const color =
          wiringOrigin.fixedColor ||
          CABLE_COLORS[(selectedColorIdx + cables.length) % CABLE_COLORS.length].hex;
        const newCable: PatchCable = {
          id: `cable_${Date.now()}_${Math.random()}`,
          from: { componentId: wiringOrigin.terminal.componentId, terminalId: wiringOrigin.terminal.terminalId },
          to: { componentId: target.componentId, terminalId: target.terminalId },
          color,
        };
        setCables((prev) => [...prev, newCable]);
        setSelectedCableId(null);
      }
      setWiringOrigin(null);
    }
  };

  // Detach one end of a selected cable to move it cleanly to a new terminal
  const handleRelocateCableEnd = (cable: PatchCable, endToMove: "from" | "to", e: React.MouseEvent) => {
    e.stopPropagation();
    const anchoredRef = endToMove === "from" ? cable.to : cable.from;
    const anchoredTerm = APPARATUS_TERMINALS.find(
      (t) => t.componentId === anchoredRef.componentId && t.terminalId === anchoredRef.terminalId
    );
    if (!anchoredTerm) return;

    const movingRef = endToMove === "from" ? cable.from : cable.to;
    const movingTerm = APPARATUS_TERMINALS.find(
      (t) => t.componentId === movingRef.componentId && t.terminalId === movingRef.terminalId
    );

    setCables((prev) => prev.filter((c) => c.id !== cable.id));
    setSelectedCableId(null);
    setCursorLogical(movingTerm ? { x: movingTerm.x, y: movingTerm.y } : { x: anchoredTerm.x, y: anchoredTerm.y });
    setWiringOrigin({
      terminal: anchoredTerm,
      downX: anchoredTerm.x,
      downY: anchoredTerm.y,
      hasDragged: false,
      fixedColor: cable.color,
    });
  };

  // Internal Electrical Network for Real-Time MNA Solver
  const simulationResult: SolverResult = useMemo(() => {
    const ammeterR =
      ammeterRange === "10mA"
        ? modelConfig.ammeterR10mA ?? 5.0
        : modelConfig.ammeterR1mA ?? 50.0;
    const voltmeterR =
      voltmeterRange === "2V"
        ? modelConfig.voltmeterR2V ?? 20000
        : modelConfig.voltmeterR100V ?? 250000;

    const branches: ComponentBranch[] = [
      {
        id: "fwd_supply",
        type: "voltage_source",
        termA: "fwd_supply:pos",
        termB: "fwd_supply:neg",
        voltage: powerOn ? fwdVoltage : 0,
        internalR: modelConfig.fwdSupplyInternalR ?? 130,
        isOpen: !powerOn,
      },
      {
        id: "rev_supply",
        type: "voltage_source",
        termA: "rev_supply:pos",
        termB: "rev_supply:neg",
        voltage: powerOn ? revVoltage : 0,
        internalR: modelConfig.revSupplyInternalR ?? 4700,
        isOpen: !powerOn,
      },
      {
        id: "ammeter",
        type: "meter_ammeter",
        termA: "ammeter:pos",
        termB: "ammeter:neg",
        resistance: ammeterR,
      },
      {
        id: "voltmeter",
        type: "meter_voltmeter",
        termA: "voltmeter:pos",
        termB: "voltmeter:neg",
        resistance: voltmeterR,
      },
      {
        id: "diode_fwd",
        type: "diode",
        termA: "diode_fwd:anode",
        termB: "diode_fwd:cathode",
        diodeParams: modelConfig.diodeFwdParams,
      },
      {
        id: "diode_rev",
        type: "diode",
        termA: "diode_rev:anode",
        termB: "diode_rev:cathode",
        diodeParams: modelConfig.diodeRevParams,
      },
    ];

    return solveCircuit(cables, branches);
  }, [cables, powerOn, fwdVoltage, revVoltage, ammeterRange, voltmeterRange, modelConfig]);

  const ammeterCurrentSI = simulationResult.meterReadings.ammeterCurrents["ammeter"] || 0;
  const voltmeterVoltageSI = simulationResult.meterReadings.voltmeterVoltages["voltmeter"] || 0;
  const amFullScaleSI = ammeterRange === "10mA" ? 0.01 : 0.001;
  const vmFullScaleSI = voltmeterRange === "2V" ? 2.0 : 100.0;

  // Count stacked banana plugs at each terminal
  const terminalConnectionsMap = useMemo(() => {
    const map: Record<string, PatchCable[]> = {};
    APPARATUS_TERMINALS.forEach((t) => {
      map[t.id] = [];
    });
    cables.forEach((c) => {
      const fromT = APPARATUS_TERMINALS.find(
        (t) => t.componentId === c.from.componentId && t.terminalId === c.from.terminalId
      );
      const toT = APPARATUS_TERMINALS.find(
        (t) => t.componentId === c.to.componentId && t.terminalId === c.to.terminalId
      );
      if (fromT) map[fromT.id].push(c);
      if (toT) map[toT.id].push(c);
    });
    return map;
  }, [cables]);

  // Compute flexible drooping cable Bezier geometry
  const getCableGeometry = (p1: { x: number; y: number }, p2: { x: number; y: number }, idx: number) => {
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const sag = Math.min(115, 38 + dist * 0.22 + (idx % 3) * 14);
    const sway = ((idx % 2 === 0 ? 1 : -1) * (idx % 4)) * 7;
    const c1x = p1.x + (p2.x - p1.x) * 0.28 + sway;
    const c1y = p1.y + sag;
    const c2x = p1.x + (p2.x - p1.x) * 0.72 + sway;
    const c2y = p2.y + sag;
    // Cubic bezier midpoint (t = 0.5)
    const midX = 0.125 * p1.x + 0.375 * c1x + 0.375 * c2x + 0.125 * p2.x;
    const midY = 0.125 * p1.y + 0.375 * c1y + 0.375 * c2y + 0.125 * p2.y;
    return {
      d: `M ${p1.x} ${p1.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`,
      midX,
      midY,
    };
  };

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? "fixed inset-0 z-50 w-screen h-screen bg-[#08090c] p-3 md:p-4 flex flex-col gap-2.5 overflow-hidden select-none"
          : "bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-2xl w-full flex flex-col gap-3 select-none"
      }
    >
      {/* Instrument Workspace Bar (Outer Black & Amber Simulator Shell) */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5 flex-wrap gap-2 flex-shrink-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-xs md:text-sm font-mono font-bold uppercase tracking-wider text-zinc-100">
            Semiconductor Diode Trainer Bench
          </h3>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
            12 TERMINALS • EXAM MODE
          </span>
          {wiringOrigin && (
            <span className="text-[11px] font-mono text-amber-300 bg-amber-950/70 px-2.5 py-0.5 rounded border border-amber-700 animate-pulse">
              Select destination terminal (or ESC to cancel)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Cable Color Selector (Cosmetic laboratory lead spool choice only) */}
          <div className="flex items-center gap-1 bg-zinc-950 px-2 py-1 rounded-lg border border-zinc-800 text-[10px] font-mono text-zinc-400">
            <span className="mr-1">Lead:</span>
            {CABLE_COLORS.map((col, idx) => (
              <button
                key={col.name}
                type="button"
                onClick={() => setSelectedColorIdx(idx)}
                className={`w-4 h-4 rounded-full border-2 transition ${
                  selectedColorIdx === idx ? "border-amber-400 scale-110" : "border-zinc-700 opacity-75 hover:opacity-100"
                }`}
                style={{ backgroundColor: col.hex }}
                title={`${col.name} (cosmetic color only)`}
              />
            ))}
          </div>

          {selectedCableId && (
            <button
              type="button"
              onClick={() => {
                setCables((prev) => prev.filter((c) => c.id !== selectedCableId));
                setSelectedCableId(null);
              }}
              className="px-2.5 py-1 bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 rounded font-mono text-xs flex items-center gap-1 transition"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Remove Selected Lead</span>
            </button>
          )}

          {/* Clear Connections Button (Preserves power, ranges, knobs, diode parameters, tables & graphs) */}
          <button
            type="button"
            onClick={() => {
              setCables([]);
              setSelectedCableId(null);
              setWiringOrigin(null);
            }}
            disabled={cables.length === 0}
            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-200 font-mono text-xs rounded transition flex items-center gap-1.5 border border-zinc-700"
            title="Clear all connected patch cables without resetting apparatus settings"
          >
            <Unplug className="w-3.5 h-3.5 text-amber-400" />
            <span>Clear Connections ({cables.length})</span>
          </button>

          {/* Fullscreen Mode Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className={`px-3 py-1 font-mono text-xs rounded transition flex items-center gap-1.5 border ${
              isFullscreen
                ? "bg-amber-500 hover:bg-amber-400 text-black font-bold border-amber-400"
                : "bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border-zinc-700"
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Fullscreen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Physical Instrument Chassis Area */}
      <div
        className={`relative w-full flex items-center justify-center ${
          isFullscreen ? "flex-1 min-h-0" : "py-1"
        }`}
      >
        {/* Rectangular Grey Metallic Enclosure + Straight-On Light-Grey Recessed Front Panel */}
        <div
          ref={panelRef}
          onPointerMove={handlePanelPointerMove}
          onPointerUp={handlePanelPointerUp}
          onClick={() => {
            setSelectedCableId(null);
            setWiringOrigin(null);
          }}
          className={`relative aspect-[920/560] bg-gradient-to-b from-[#adb1b6] via-[#9b9fa4] to-[#878b90] rounded-xl p-[2.2%] shadow-[0_24px_60px_rgba(0,0,0,0.85)] border-2 border-[#5b5e63] ${
            isFullscreen
              ? "w-[min(100%,calc((100vh-125px)*920/560))]"
              : "w-full max-w-[980px]"
          }`}
        >
          {/* Recessed Matte Off-White / Light-Grey Aluminum Front Panel */}
          <div className="relative w-full h-full bg-gradient-to-b from-[#eaecf0] via-[#e2e5ea] to-[#d6dade] rounded-lg border-2 border-[#71757a] shadow-[inset_0_2px_10px_rgba(0,0,0,0.22)] overflow-hidden">
            {/* Static Engraved Panel Markings, Trace Lines, Screws, Diode Symbols & Title Strip (920x560) */}
            <svg
              viewBox="0 0 920 560"
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
            >
              {/* Subtle panel screws matching the reference photograph */}
              {[
                { x: 204, y: 18 },
                { x: 716, y: 18 },
                { x: 196, y: 542 },
                { x: 724, y: 542 },
                { x: 344, y: 422 },
                { x: 576, y: 422 },
              ].map((s, i) => (
                <g key={i}>
                  <circle cx={s.x} cy={s.y} r="5.5" fill="#71717a" stroke="#3f3f46" strokeWidth="1" />
                  <circle cx={s.x} cy={s.y} r="4" fill="#a1a1aa" />
                  <line x1={s.x - 2.6} y1={s.y - 1.2} x2={s.x + 2.6} y2={s.y + 1.2} stroke="#27272a" strokeWidth="1.1" />
                </g>
              ))}

              {/* Red Title Banner Strip Along Upper Edge */}
              <rect x="46" y="26" width="828" height="31" rx="12" fill="#991b1b" stroke="#7f1d1d" strokeWidth="1.2" />
              <text
                x="460"
                y="42.5"
                fill="#ffffff"
                fontSize="16.5"
                fontFamily="sans-serif"
                fontWeight="800"
                letterSpacing="0.8"
                textAnchor="middle"
                dominantBaseline="central"
              >
                P–N JUNCTION DIODE CHARACTERISTIC APPARATUS
              </text>

              {/* Small Traditional Maker Stamp Under Banner Center */}
              <rect x="422" y="64" width="76" height="19" rx="7" fill="none" stroke="#991b1b" strokeWidth="1.2" />
              <text x="460" y="74" fill="#991b1b" fontSize="6.5" fontFamily="sans-serif" fontWeight="700" textAnchor="middle" dominantBaseline="central">
                LAB SERIES
              </text>

              {/* Engraved Lead Traces From Upper Left Voltmeter Down to (+ / −) Binding Posts */}
              <polyline points="170,275 170,326" fill="none" stroke="#18181b" strokeWidth="1.6" />
              <polyline points="270,275 270,326" fill="none" stroke="#18181b" strokeWidth="1.6" />

              {/* Engraved Lead Traces From Upper Right Ammeter Down to (+ / −) Binding Posts */}
              <polyline points="650,275 650,326" fill="none" stroke="#18181b" strokeWidth="1.6" />
              <polyline points="750,275 750,326" fill="none" stroke="#18181b" strokeWidth="1.6" />

              {/* Polarity Labels Around Voltmeter & Ammeter Terminals */}
              <text x="148" y="326" fill="#18181b" fontSize="14" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">+</text>
              <text x="292" y="326" fill="#18181b" fontSize="15" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">−</text>
              <text x="628" y="326" fill="#18181b" fontSize="14" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">+</text>
              <text x="772" y="326" fill="#18181b" fontSize="15" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">−</text>

              {/* Lower Left: 0-2V DC OUTPUT Label & +/- */}
              <text x="68" y="368" fill="#18181b" fontSize="14" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">+</text>
              <text x="92" y="416" fill="#18181b" fontSize="11.5" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">0–2V DC</text>
              <text x="92" y="431" fill="#18181b" fontSize="11.5" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">OUTPUT</text>
              <text x="68" y="476" fill="#18181b" fontSize="15" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">−</text>

              {/* Lower Right: 0-100V DC OUTPUT Label & +/- */}
              <text x="852" y="368" fill="#18181b" fontSize="14" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">+</text>
              <text x="828" y="416" fill="#18181b" fontSize="11.5" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">0–100V DC</text>
              <text x="828" y="431" fill="#18181b" fontSize="11.5" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">OUTPUT</text>
              <text x="852" y="476" fill="#18181b" fontSize="15" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">−</text>

              {/* Upper Diode Schematic Symbol (Anode A on left -> Cathode K on right) */}
              <g>
                <text x="415" y="355" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">A</text>
                <text x="505" y="355" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">K</text>
                <line x1="382" y1="378" x2="444" y2="378" stroke="#18181b" strokeWidth="2.2" />
                <polygon points="444,363 444,393 474,378" fill="none" stroke="#18181b" strokeWidth="2.2" strokeLinejoin="round" />
                <line x1="474" y1="363" x2="474" y2="393" stroke="#18181b" strokeWidth="2.8" />
                <line x1="474" y1="378" x2="538" y2="378" stroke="#18181b" strokeWidth="2.2" />
                <text x="460" y="407" fill="#18181b" fontSize="11" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">
                  FORWARD BIAS
                </text>
              </g>

              {/* Lower Diode Schematic Symbol (Anode A on left -> Cathode K on right) */}
              <g>
                <text x="415" y="443" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">A</text>
                <text x="505" y="443" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">K</text>
                <line x1="382" y1="466" x2="444" y2="466" stroke="#18181b" strokeWidth="2.2" />
                <polygon points="444,451 444,481 474,466" fill="none" stroke="#18181b" strokeWidth="2.2" strokeLinejoin="round" />
                <line x1="474" y1="451" x2="474" y2="481" stroke="#18181b" strokeWidth="2.8" />
                <line x1="474" y1="466" x2="538" y2="466" stroke="#18181b" strokeWidth="2.2" />
                <text x="460" y="496" fill="#18181b" fontSize="11" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">
                  REVERSE BIAS
                </text>
              </g>
            </svg>

            {/* ── INTERACTIVE CONTROLS MOUNTED ON FACEPLATE ──────────────────── */}

            {/* 1. UPPER-LEFT ANALOG VOLTMETER */}
            <div
              style={{ left: "23.9%", top: "33.0%", width: "22.6%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => {
                e.stopPropagation();
                setInspectedMeter((cur) => (cur === "voltmeter" ? null : "voltmeter"));
              }}
            >
              <DiodeApparatusMeter
                kind="voltmeter"
                measuredSI={voltmeterVoltageSI}
                fullScaleSI={vmFullScaleSI}
                selectedRangeLabel={voltmeterRange}
                zeroErrorFraction={modelConfig.vmZeroErrFrac ?? 0}
                responsive={true}
                isSelected={inspectedMeter === "voltmeter"}
              />
            </div>

            {/* 2. UPPER-RIGHT ANALOG AMMETER */}
            <div
              style={{ left: "76.1%", top: "33.0%", width: "22.6%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => {
                e.stopPropagation();
                setInspectedMeter((cur) => (cur === "ammeter" ? null : "ammeter"));
              }}
            >
              <DiodeApparatusMeter
                kind="ammeter"
                measuredSI={ammeterCurrentSI}
                fullScaleSI={amFullScaleSI}
                selectedRangeLabel={ammeterRange}
                zeroErrorFraction={modelConfig.amZeroErrFrac ?? 0}
                responsive={true}
                isSelected={inspectedMeter === "ammeter"}
              />
            </div>

            {/* 3. UPPER-CENTER RANGE SELECTORS (Left: 2V/100V Voltmeter, Right: 10mA/1mA Ammeter) */}
            <div
              style={{ left: "44.8%", top: "28.5%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <RangeToggleSwitch
                topLabel="2V"
                bottomLabel="100V"
                value={voltmeterRange === "2V" ? "top" : "bottom"}
                onToggle={() => setVoltmeterRange((r) => (r === "2V" ? "100V" : "2V"))}
              />
            </div>

            <div
              style={{ left: "55.2%", top: "28.5%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <RangeToggleSwitch
                topLabel="10mA"
                bottomLabel="1mA"
                value={ammeterRange === "10mA" ? "top" : "bottom"}
                onToggle={() => setAmmeterRange((r) => (r === "10mA" ? "1mA" : "10mA"))}
              />
            </div>

            {/* 4. CENTER MAIN POWER ON/OFF SWITCH + PILOT LAMP */}
            <div
              style={{ left: "50%", top: "47.5%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex items-center gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-[11px] font-sans font-extrabold text-zinc-900">OFF</span>
              <button
                type="button"
                onClick={() => setPowerOn((p) => !p)}
                className="relative w-10 h-10 flex items-center justify-center cursor-pointer"
                aria-label={`Main Power Switch (${powerOn ? "ON" : "OFF"})`}
              >
                <span className="w-8 h-8 rounded-full bg-gradient-to-b from-zinc-300 to-zinc-500 border-2 border-zinc-700 shadow-md flex items-center justify-center">
                  <span className="w-4 h-4 rounded-full bg-zinc-900" />
                </span>
                {/* Chrome toggle bat */}
                <span
                  className={`absolute w-3 h-7 rounded-full bg-gradient-to-r from-zinc-100 via-zinc-300 to-zinc-500 border border-zinc-700 shadow-md transition-transform duration-150 ${
                    powerOn ? "translate-x-2 rotate-[28deg]" : "-translate-x-2 -rotate-[28deg]"
                  }`}
                />
              </button>
              <span className="text-[11px] font-sans font-extrabold text-zinc-900">ON</span>

              {/* Small Jewel Pilot Indicator Lamp (Communicates ONLY power state) */}
              <div
                className={`ml-1 w-5 h-5 rounded-full border-2 border-zinc-600 flex items-center justify-center transition-all ${
                  powerOn
                    ? "bg-gradient-to-b from-red-400 to-red-600 shadow-[0_0_12px_rgba(239,68,68,0.9)]"
                    : "bg-gradient-to-b from-zinc-500 to-zinc-700 shadow-inner"
                }`}
                title={powerOn ? "Apparatus Power: ON" : "Apparatus Power: OFF"}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    powerOn ? "bg-amber-200/90" : "bg-zinc-400/30"
                  }`}
                />
              </div>
            </div>

            {/* 5. LOWER-LEFT FORWARD BIAS ROTARY KNOB (0–2 V) */}
            <div
              style={{ left: "25.4%", top: "79%", width: "12.5%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <PhysicalRotaryKnob
                value={fwdVoltage}
                max={2.0}
                coarseStep={0.02}
                fineStep={0.005}
                label="FORWARD BIAS"
                onChange={setFwdVoltage}
              />
            </div>

            {/* 6. LOWER-RIGHT REVERSE BIAS ROTARY KNOB (0–100 V) */}
            <div
              style={{ left: "74.6%", top: "79%", width: "12.5%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <PhysicalRotaryKnob
                value={revVoltage}
                max={100.0}
                coarseStep={1.0}
                fineStep={0.25}
                label="REVERSE BIAS"
                onChange={setRevVoltage}
              />
            </div>

            {/* 7. FLEXIBLE PATCH CABLES SVG LAYER (Rendered above faceplate, below enlarged meter view) */}
            <svg
              viewBox="0 0 920 560"
              className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible"
            >
              <defs>
                <filter id={`cable-shadow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="4" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.45" />
                </filter>
              </defs>

              {cables.map((cable, idx) => {
                const fromT = APPARATUS_TERMINALS.find(
                  (t) => t.componentId === cable.from.componentId && t.terminalId === cable.from.terminalId
                );
                const toT = APPARATUS_TERMINALS.find(
                  (t) => t.componentId === cable.to.componentId && t.terminalId === cable.to.terminalId
                );
                if (!fromT || !toT) return null;

                const geom = getCableGeometry(fromT, toT, idx);
                const isSel = selectedCableId === cable.id;

                return (
                  <g
                    key={cable.id}
                    className="pointer-events-auto cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCableId((prev) => (prev === cable.id ? null : cable.id));
                    }}
                  >
                    {/* Wide invisible click hitbox */}
                    <path d={geom.d} fill="none" stroke="transparent" strokeWidth="18" />

                    {/* Selection halo */}
                    {isSel && (
                      <path
                        d={geom.d}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="8.5"
                        strokeLinecap="round"
                        opacity="0.85"
                      />
                    )}

                    {/* Insulated flexible cable body */}
                    <path
                      d={geom.d}
                      fill="none"
                      stroke={cable.color}
                      strokeWidth="4.8"
                      strokeLinecap="round"
                      filter={`url(#cable-shadow-${uid})`}
                    />
                    {/* Subtle specular sheen along lead */}
                    <path
                      d={geom.d}
                      fill="none"
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />

                    {/* Banana plug collars at endpoints */}
                    <circle cx={fromT.x} cy={fromT.y} r="6" fill={cable.color} stroke="#111827" strokeWidth="1.2" />
                    <circle cx={toT.x} cy={toT.y} r="6" fill={cable.color} stroke="#111827" strokeWidth="1.2" />

                    {/* Selected Cable Action Controls: Move End 1, Delete, Move End 2 */}
                    {isSel && (
                      <g>
                        {/* Relocate From-End Handle */}
                        <g
                          transform={`translate(${fromT.x}, ${fromT.y - 18})`}
                          onClick={(e) => handleRelocateCableEnd(cable, "from", e)}
                          className="cursor-grab"
                        >
                          <rect x="-22" y="-9" width="44" height="16" rx="4" fill="#18181b" stroke="#f59e0b" strokeWidth="1" />
                          <text x="0" y="-1" fill="#fde68a" fontSize="8" fontFamily="monospace" fontWeight="bold" textAnchor="middle" dominantBaseline="central">
                            MOVE END
                          </text>
                        </g>
                        {/* Relocate To-End Handle */}
                        <g
                          transform={`translate(${toT.x}, ${toT.y - 18})`}
                          onClick={(e) => handleRelocateCableEnd(cable, "to", e)}
                          className="cursor-grab"
                        >
                          <rect x="-22" y="-9" width="44" height="16" rx="4" fill="#18181b" stroke="#f59e0b" strokeWidth="1" />
                          <text x="0" y="-1" fill="#fde68a" fontSize="8" fontFamily="monospace" fontWeight="bold" textAnchor="middle" dominantBaseline="central">
                            MOVE END
                          </text>
                        </g>
                        {/* Delete Badge at Midpoint */}
                        <g
                          transform={`translate(${geom.midX}, ${geom.midY})`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setCables((prev) => prev.filter((c) => c.id !== cable.id));
                            setSelectedCableId(null);
                          }}
                          className="cursor-pointer"
                        >
                          <circle cx="0" cy="0" r="10.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                          <text x="0" y="0.5" fill="#ffffff" fontSize="13" fontWeight="bold" textAnchor="middle" dominantBaseline="central">
                            ×
                          </text>
                        </g>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* In-progress flexible cable rubberband */}
              {wiringOrigin && (() => {
                const startT = wiringOrigin.terminal;
                const dragColor =
                  wiringOrigin.fixedColor ||
                  CABLE_COLORS[(selectedColorIdx + cables.length) % CABLE_COLORS.length].hex;
                const geom = getCableGeometry(startT, cursorLogical, cables.length);
                return (
                  <g>
                    <path
                      d={geom.d}
                      fill="none"
                      stroke={dragColor}
                      strokeWidth="4.5"
                      strokeDasharray="7 5"
                      strokeLinecap="round"
                      opacity="0.9"
                    />
                    <circle cx={cursorLogical.x} cy={cursorLogical.y} r="6" fill={dragColor} stroke="#fff" strokeWidth="1.5" />
                  </g>
                );
              })()}
            </svg>

            {/* 8. 12 EXPOSED 4MM BANANA JACK BINDING POSTS + STACKABLE PLUGS */}
            {APPARATUS_TERMINALS.map((term) => {
              const attached = terminalConnectionsMap[term.id] || [];
              const isStart = wiringOrigin?.terminal.id === term.id;
              const isRed = term.polarity === "pos";

              return (
                <button
                  key={term.id}
                  type="button"
                  onPointerDown={(e) => handleTerminalPointerDown(term, e)}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    left: `${(term.x / 920) * 100}%`,
                    top: `${(term.y / 560) * 100}%`,
                  }}
                  aria-label={term.ariaLabel}
                  title={term.ariaLabel}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                    isStart ? "scale-125" : "hover:scale-110"
                  }`}
                >
                  {/* Plastic outer hex/collar rim */}
                  <span
                    className={`w-7 h-7 rounded-full border-2 shadow-md flex items-center justify-center ${
                      isRed
                        ? "bg-gradient-to-b from-red-500 to-red-800 border-red-950"
                        : "bg-gradient-to-b from-zinc-700 to-zinc-950 border-black"
                    } ${isStart ? "ring-2 ring-amber-400" : ""}`}
                  >
                    {/* Brass inner banana socket */}
                    <span className="relative w-3.5 h-3.5 rounded-full bg-zinc-950 border border-amber-300/60 flex items-center justify-center">
                      {/* Stackable Banana Plugs visual layers when 1+ leads are plugged in */}
                      {attached.map((cab, plugIdx) => (
                        <span
                          key={cab.id}
                          style={{
                            backgroundColor: cab.color,
                            transform: `translate(${plugIdx * 2}px, ${-plugIdx * 2}px)`,
                          }}
                          className="absolute inset-0 rounded-full border border-white/85 shadow"
                        />
                      ))}
                    </span>
                  </span>

                  {/* Multi-lead stack count indicator when >=2 leads share a terminal */}
                  {attached.length > 1 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-zinc-900 border border-zinc-400 text-[9px] font-mono font-bold text-white flex items-center justify-center shadow">
                      {attached.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* 9. NON-BLOCKING ENLARGED METER INSPECTION VIEW (Renders above cables; leaves both rotary knobs accessible) */}
          {inspectedMeter && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`absolute top-6 z-40 bg-zinc-950/95 backdrop-blur-md border-2 border-amber-500/70 rounded-2xl p-4 shadow-[0_20px_60px_rgba(0,0,0,0.9)] flex flex-col items-center ${
                inspectedMeter === "voltmeter" ? "right-4 md:right-8" : "left-4 md:left-8"
              }`}
            >
              <div className="w-full flex items-center justify-between mb-1 pb-1.5 border-b border-zinc-800">
                <span className="text-xs font-mono font-bold text-amber-300 uppercase tracking-wider">
                  {inspectedMeter === "ammeter" ? "Ammeter Inspection View" : "Voltmeter Inspection View"}
                </span>
                <button
                  type="button"
                  onClick={() => setInspectedMeter(null)}
                  className="p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700 transition"
                  title="Close enlarged view"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <DiodeApparatusMeter
                kind={inspectedMeter}
                measuredSI={inspectedMeter === "ammeter" ? ammeterCurrentSI : voltmeterVoltageSI}
                fullScaleSI={inspectedMeter === "ammeter" ? amFullScaleSI : vmFullScaleSI}
                selectedRangeLabel={inspectedMeter === "ammeter" ? ammeterRange : voltmeterRange}
                zeroErrorFraction={
                  inspectedMeter === "ammeter"
                    ? modelConfig.amZeroErrFrac ?? 0
                    : modelConfig.vmZeroErrFrac ?? 0
                }
                diameter={295}
                enlarged={true}
              />

              <div className="mt-1.5 text-[10px] font-mono text-zinc-400 text-center">
                Knobs below remain active for live adjustment
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom status footer */}
      <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 flex-shrink-0 flex-wrap gap-2">
        <span>
          Drag or click terminals to patch cables • Click cable to select/relocate/delete • Click either meter dial to inspect close-up.
        </span>
        <span>
          Active Patch Leads: {cables.length} • Power: {powerOn ? "ON" : "OFF"}
        </span>
      </div>
    </div>
  );
}
