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
  fwdSupplyInternalR?: number; // Internal series protection resistor for 0-1 V forward supply (~16 Ohm)
  revSupplyInternalR?: number; // Internal series current-limiting resistor for 0-30 V reverse supply (~12 kOhm)
  ammeterR15mA?: number;       // Shunted moving-coil resistance on 15 mA F.B. range (~2 Ohm)
  ammeterR100uA?: number;      // Moving-coil resistance on 100 uA R.B. range (~500 Ohm)
  voltmeterR1_2V?: number;     // Voltmeter resistance on 1.2 V F.B. range (~12 kOhm)
  voltmeterR30V?: number;      // Voltmeter resistance on 30 V R.B. range (~1 MOhm)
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

// 8 physical exposed 4mm sockets mapped strictly to independent electrical nodes matching the school apparatus
export const APPARATUS_TERMINALS: ApparatusTerminalSpec[] = [
  // Current Meter (Upper Left: + Red on Left, - Black on Right)
  {
    id: "am_pos",
    componentId: "ammeter",
    terminalId: "pos",
    x: 160,
    y: 326,
    polarity: "pos",
    panelLabel: "+",
    ariaLabel: "Current Meter Positive Terminal (+)",
  },
  {
    id: "am_neg",
    componentId: "ammeter",
    terminalId: "neg",
    x: 290,
    y: 326,
    polarity: "neg",
    panelLabel: "−",
    ariaLabel: "Current Meter Negative Terminal (−)",
  },
  // Voltmeter (Upper Right: - Black on Left, + Red on Right)
  {
    id: "vm_neg",
    componentId: "voltmeter",
    terminalId: "neg",
    x: 630,
    y: 326,
    polarity: "neg",
    panelLabel: "−",
    ariaLabel: "Voltmeter Negative Terminal (−)",
  },
  {
    id: "vm_pos",
    componentId: "voltmeter",
    terminalId: "pos",
    x: 760,
    y: 326,
    polarity: "pos",
    panelLabel: "+",
    ariaLabel: "Voltmeter Positive Terminal (+)",
  },
  // Upper Central Diode R.B. (Red + A on Left -> Black - K on Right)
  {
    id: "dr_a",
    componentId: "diode_rev",
    terminalId: "anode",
    x: 398,
    y: 168,
    polarity: "pos",
    panelLabel: "A",
    ariaLabel: "R.B. Diode Anode (+ A)",
  },
  {
    id: "dr_k",
    componentId: "diode_rev",
    terminalId: "cathode",
    x: 522,
    y: 168,
    polarity: "neg",
    panelLabel: "K",
    ariaLabel: "R.B. Diode Cathode (K −)",
  },
  // Lower Central Diode F.B. (Black - K on Left <- Red + A on Right)
  {
    id: "df_k",
    componentId: "diode_fwd",
    terminalId: "cathode",
    x: 398,
    y: 264,
    polarity: "neg",
    panelLabel: "K",
    ariaLabel: "F.B. Diode Cathode (− K)",
  },
  {
    id: "df_a",
    componentId: "diode_fwd",
    terminalId: "anode",
    x: 522,
    y: 264,
    polarity: "pos",
    panelLabel: "A",
    ariaLabel: "F.B. Diode Anode (A +)",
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
  sublabel: string;
  onChange: (nextVal: number) => void;
}

/**
 * Physical grey fluted rotary knob matching the laboratory reference photographs,
 * with surrounding tapered black adjustment arc, circular/vertical dragging,
 * mouse-wheel fine adjustment, and keyboard fine control (no numeric tooltips).
 */
function PhysicalRotaryKnob({
  value,
  max,
  coarseStep,
  fineStep,
  label,
  sublabel,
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

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? fineStep : coarseStep;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(snapClamp(value + step, fineStep));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(snapClamp(value - step, fineStep));
    }
  };

  return (
    <div className="w-full flex flex-col items-center select-none">
      <svg
        ref={knobRef}
        tabIndex={0}
        viewBox="0 0 112 104"
        className="w-full h-auto block cursor-grab active:cursor-grabbing touch-none overflow-visible focus:outline-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        aria-label={`${label} (${sublabel}) Rotary Control`}
      >
        {/* Tapered Black Crescent Arc Around Upper-Right Shoulder Matching Photo */}
        <path
          d="M 48 16 A 40 40 0 0 1 94 56 L 86 58 A 32 32 0 0 0 50 24 Z"
          fill="#18181b"
        />

        {/* Drop Shadow */}
        <circle cx="56" cy="61" r="28.5" fill="rgba(0,0,0,0.28)" />

        {/* Grey Fluted/Ribbed Rotary Knob */}
        <g transform={`translate(54, 58) rotate(${angleDeg})`}>
          {/* Ribbed grey gear skirt */}
          {Array.from({ length: 12 }, (_, idx) => {
            const rad = (idx * 30 * Math.PI) / 180;
            return (
              <rect
                key={idx}
                x={-3.2}
                y={-28}
                width={6.4}
                height={56}
                rx={2.5}
                transform={`rotate(${(rad * 180) / Math.PI})`}
                fill="#6b7280"
                stroke="#4b5563"
                strokeWidth="0.6"
              />
            );
          })}
          {/* Outer grey molded cylinder */}
          <circle cx="0" cy="0" r="24.5" fill="#9ca3af" stroke="#4b5563" strokeWidth="1.2" />
          {/* Slightly darker inner shoulder */}
          <circle cx="0" cy="0" r="19" fill="#848a94" stroke="#6b7280" strokeWidth="1" />
          {/* Recessed inner face */}
          <circle cx="0" cy="0" r="11.5" fill="#cbd5e1" stroke="#6b7280" strokeWidth="0.9" />
          {/* Pointer line / notch */}
          <rect x="-1.6" y="-24" width="3.2" height="12.5" rx="1" fill="#f8fafc" stroke="#334155" strokeWidth="0.5" />
        </g>
      </svg>

      {/* Engraved Panel Labels Below Knob */}
      <div className="flex flex-col items-center -mt-0.5 leading-tight text-center">
        <span className="text-[9.5px] md:text-[10.5px] font-sans font-extrabold tracking-tight text-zinc-900 uppercase whitespace-nowrap">
          {label}
        </span>
        <span className="text-[8.5px] md:text-[9.5px] font-sans font-bold tracking-tight text-zinc-800 whitespace-nowrap">
          {sublabel}
        </span>
      </div>
    </div>
  );
}

interface BiasToggleSwitchProps {
  mode: "FB" | "RB";
  ariaLabel: string;
  onToggle: () => void;
}

/**
 * Horizontal metallic toggle switch switching between F.B. (left) and R.B. (right).
 */
function BiasToggleSwitch({ mode, ariaLabel, onToggle }: BiasToggleSwitchProps) {
  const isFB = mode === "FB";
  return (
    <div className="flex items-center gap-2 select-none">
      <span className="text-[11px] font-sans font-extrabold text-zinc-900 tracking-tight">
        F.B.
      </span>
      <button
        type="button"
        onClick={onToggle}
        className="relative w-9 h-9 flex items-center justify-center cursor-pointer"
        aria-label={ariaLabel}
      >
        <span className="w-7 h-7 rounded-full bg-gradient-to-b from-zinc-200 to-zinc-500 border border-zinc-700 shadow flex items-center justify-center">
          <span className="w-3.5 h-3.5 rounded-full bg-zinc-800" />
        </span>
        <span
          className={`absolute w-2.5 h-6 rounded-full bg-gradient-to-r from-zinc-100 via-zinc-300 to-zinc-500 border border-zinc-700 shadow-md transition-transform duration-150 ${
            isFB ? "-translate-x-2 -rotate-[28deg]" : "translate-x-2 rotate-[28deg]"
          }`}
        />
      </button>
      <span className="text-[11px] font-sans font-extrabold text-zinc-900 tracking-tight">
        R.B.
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
  // Two independent F.B./R.B. switches:
  // 1) Center switch (routingMode): routes the internal supply (0-1 V F.B. vs 0-30 V R.B.)
  //    across (voltmeter:pos, voltmeter:neg) with normal F.B. or reversed R.B. polarity,
  //    and swaps internal ammeter/voltmeter coil polarities so photographed 3-wire hookups read positively.
  // 2) Lower-right switch (rangeMode): selects meter sensitivity/shunts (15 mA & 1.2 V in F.B., 100 uA & 30 V in R.B.).
  const [powerOn, setPowerOn] = useState<boolean>(false);
  const [routingMode, setRoutingMode] = useState<"FB" | "RB">("FB");
  const [rangeMode, setRangeMode] = useState<"FB" | "RB">("FB");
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
    setRoutingMode("FB");
    setRangeMode("FB");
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

  // Internal Integrated Electrical Model for Real-Time MNA Solver:
  // - Single switched internal DC source connected across the right-hand voltmeter output nodes (voltmeter:pos, voltmeter:neg).
  //   In F.B. routing: V_pos is + (0-1 V), V_neg is 0 V.
  //   In R.B. routing: V_neg is + (0-30 V), V_pos is 0 V (DPDT reversal matching Photo 1 external hookup).
  // - Internal voltmeter & current meter movements follow routingMode DPDT polarity, while their full-scale
  //   range & shunt/multiplier resistances follow the independent lower-right rangeMode switch.
  const simulationResult: SolverResult = useMemo(() => {
    const ammeterR =
      rangeMode === "FB"
        ? modelConfig.ammeterR15mA ?? 2.0
        : modelConfig.ammeterR100uA ?? 500.0;
    const voltmeterR =
      rangeMode === "FB"
        ? modelConfig.voltmeterR1_2V ?? 12000
        : modelConfig.voltmeterR30V ?? 1000000;

    const supplyVoltage = routingMode === "FB" ? fwdVoltage : revVoltage;
    const supplyInternalR =
      routingMode === "FB"
        ? modelConfig.fwdSupplyInternalR ?? 16
        : modelConfig.revSupplyInternalR ?? 12000;

    const branches: ComponentBranch[] = [
      {
        id: "dc_supply",
        type: "voltage_source",
        termA: routingMode === "FB" ? "voltmeter:pos" : "voltmeter:neg",
        termB: routingMode === "FB" ? "voltmeter:neg" : "voltmeter:pos",
        voltage: powerOn ? supplyVoltage : 0,
        internalR: supplyInternalR,
        isOpen: !powerOn,
      },
      {
        id: "ammeter",
        type: "meter_ammeter",
        termA: routingMode === "FB" ? "ammeter:pos" : "ammeter:neg",
        termB: routingMode === "FB" ? "ammeter:neg" : "ammeter:pos",
        resistance: ammeterR,
      },
      {
        id: "voltmeter",
        type: "meter_voltmeter",
        termA: routingMode === "FB" ? "voltmeter:pos" : "voltmeter:neg",
        termB: routingMode === "FB" ? "voltmeter:neg" : "voltmeter:pos",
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
  }, [cables, powerOn, fwdVoltage, revVoltage, routingMode, rangeMode, modelConfig]);

  const ammeterCurrentSI = simulationResult.meterReadings.ammeterCurrents["ammeter"] || 0;
  const voltmeterVoltageSI = simulationResult.meterReadings.voltmeterVoltages["voltmeter"] || 0;
  const amFullScaleSI = rangeMode === "FB" ? 0.015 : 0.0001;
  const vmFullScaleSI = rangeMode === "FB" ? 1.2 : 30.0;
  const amRangeLabel = rangeMode === "FB" ? "15 mA" : "100 μA";
  const vmRangeLabel = rangeMode === "FB" ? "1.2 V" : "30 V";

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
            8 TERMINALS • EXAM MODE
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
        {/* Thick Black Outer Molded Cabinet + Straight-On Cream-White Front Panel */}
        <div
          ref={panelRef}
          onPointerMove={handlePanelPointerMove}
          onPointerUp={handlePanelPointerUp}
          onClick={() => {
            setSelectedCableId(null);
            setWiringOrigin(null);
          }}
          className={`relative aspect-[920/560] bg-gradient-to-b from-[#23252a] via-[#15161a] to-[#0b0c0e] rounded-xl p-[2.6%] shadow-[0_24px_60px_rgba(0,0,0,0.88)] border-2 border-[#050507] ${
            isFullscreen
              ? "w-[min(100%,calc((100vh-125px)*920/560))]"
              : "w-full max-w-[980px]"
          }`}
        >
          {/* Cream-White Recessed Front Panel */}
          <div className="relative w-full h-full bg-[#f4f0e6] rounded-md border border-[#27272a] shadow-[inset_0_2px_8px_rgba(0,0,0,0.18)] overflow-hidden">
            {/* Static Engraved Panel Markings, Trace Lines, Screws, Diode Symbols & Title (920x560) */}
            <svg
              viewBox="0 0 920 560"
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
            >
              {/* 4 Corner Slotted Pan-Head Mounting Screws Matching Photographs */}
              {[
                { x: 26, y: 22 },
                { x: 894, y: 22 },
                { x: 26, y: 538 },
                { x: 894, y: 538 },
              ].map((s, i) => (
                <g key={i}>
                  <circle cx={s.x} cy={s.y} r="6.5" fill="#71717a" stroke="#3f3f46" strokeWidth="1" />
                  <circle cx={s.x} cy={s.y} r="5" fill="#d4d4d8" />
                  <line x1={s.x - 3.2} y1={s.y - 1.5} x2={s.x + 3.2} y2={s.y + 1.5} stroke="#27272a" strokeWidth="1.2" />
                </g>
              ))}

              {/* Red Printed Title Directly on Cream Panel */}
              <text
                x="460"
                y="46"
                fill="#b91c1c"
                fontSize="17"
                fontFamily="sans-serif"
                fontWeight="800"
                letterSpacing="0.4"
                textAnchor="middle"
                dominantBaseline="central"
              >
                PN JUNCTION / SEMI CONDUCTOR DIODE CHARACTERISTIC APPARATUS
              </text>

              {/* Lead Traces & Polarity Under Left Current Meter (Red + Left, Black - Right) */}
              <polyline points="175,265 160,326" fill="none" stroke="#18181b" strokeWidth="1.5" />
              <polyline points="275,265 290,326" fill="none" stroke="#18181b" strokeWidth="1.5" />
              <text x="160" y="357" fill="#18181b" fontSize="15" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">+</text>
              <text x="290" y="357" fill="#18181b" fontSize="16" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">−</text>

              {/* Lead Traces & Polarity Under Right Voltmeter (Black - Left, Red + Right) */}
              <polyline points="645,265 630,326" fill="none" stroke="#18181b" strokeWidth="1.5" />
              <polyline points="745,265 760,326" fill="none" stroke="#18181b" strokeWidth="1.5" />
              <text x="630" y="357" fill="#18181b" fontSize="16" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">−</text>
              <text x="760" y="357" fill="#18181b" fontSize="15" fontFamily="sans-serif" fontWeight="800" textAnchor="middle" dominantBaseline="central">+</text>

              {/* Upper Diode Assembly: R.B. (Red + A on Left -> Diode Pointing Right -> Black - K on Right) */}
              <g>
                <text x="460" y="136" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">
                  R.B.
                </text>
                <line x1="398" y1="168" x2="444" y2="168" stroke="#18181b" strokeWidth="2.1" />
                <polygon points="444,154 444,182 474,168" fill="none" stroke="#18181b" strokeWidth="2.1" strokeLinejoin="round" />
                <line x1="474" y1="154" x2="474" y2="182" stroke="#18181b" strokeWidth="2.6" />
                <line x1="474" y1="168" x2="522" y2="168" stroke="#18181b" strokeWidth="2.1" />
                <text x="394" y="198" fill="#18181b" fontSize="14" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">+</text>
                <text x="424" y="197" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">A</text>
                <text x="496" y="197" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">K</text>
                <text x="526" y="198" fill="#18181b" fontSize="15" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">−</text>
              </g>

              {/* Lower Diode Assembly: F.B. (Black - K on Left <- Reversed Diode Pointing Left <- Red + A on Right) */}
              <g>
                <text x="460" y="232" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">
                  F.B.
                </text>
                <line x1="398" y1="264" x2="446" y2="264" stroke="#18181b" strokeWidth="2.1" />
                <line x1="446" y1="250" x2="446" y2="278" stroke="#18181b" strokeWidth="2.6" />
                <polygon points="476,250 476,278 446,264" fill="none" stroke="#18181b" strokeWidth="2.1" strokeLinejoin="round" />
                <line x1="476" y1="264" x2="522" y2="264" stroke="#18181b" strokeWidth="2.1" />
                <text x="394" y="294" fill="#18181b" fontSize="15" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">−</text>
                <text x="424" y="293" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">K</text>
                <text x="496" y="293" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">A</text>
                <text x="526" y="294" fill="#18181b" fontSize="14" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">+</text>
              </g>

              {/* Lower Left Power Switch -> Lamp Trace & POWER Label */}
              <line x1="126" y1="446" x2="212" y2="446" stroke="#18181b" strokeWidth="1.6" />
              <text x="150" y="416" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">
                OFF
              </text>
              <text x="102" y="484" fill="#18181b" fontSize="12" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">
                ON
              </text>
              <text x="212" y="486" fill="#18181b" fontSize="12.5" fontFamily="sans-serif" fontWeight="800" textAnchor="middle">
                POWER
              </text>
            </svg>

            {/* ── INTERACTIVE CONTROLS MOUNTED ON FACEPLATE ──────────────────── */}

            {/* 1. UPPER-LEFT ANALOG CURRENT METER (0-15 mA / 0-100 uA) */}
            <div
              style={{ left: "24.5%", top: "33.5%", width: "22.8%" }}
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
                selectedRangeLabel={amRangeLabel}
                zeroErrorFraction={modelConfig.amZeroErrFrac ?? 0}
                responsive={true}
                isSelected={inspectedMeter === "ammeter"}
              />
            </div>

            {/* 2. UPPER-RIGHT ANALOG VOLTMETER (0-1.2 V / 0-30 V) */}
            <div
              style={{ left: "75.5%", top: "33.5%", width: "22.8%" }}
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
                selectedRangeLabel={vmRangeLabel}
                zeroErrorFraction={modelConfig.vmZeroErrFrac ?? 0}
                responsive={true}
                isSelected={inspectedMeter === "voltmeter"}
              />
            </div>

            {/* 3. CENTER F.B. / R.B. INTERNAL ROUTING & SUPPLY POLARITY TOGGLE */}
            <div
              style={{ left: "50%", top: "63.5%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <BiasToggleSwitch
                mode={routingMode}
                ariaLabel={`Center Bias Routing Selector (${routingMode === "FB" ? "F.B." : "R.B."})`}
                onToggle={() => setRoutingMode((m) => (m === "FB" ? "RB" : "FB"))}
              />
            </div>

            {/* 4. LOWER-LEFT MAIN POWER ON/OFF SWITCH + RED INDICATOR LAMP */}
            <div
              style={{ left: "13.7%", top: "79.6%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPowerOn((p) => !p)}
                className="relative w-10 h-10 flex items-center justify-center cursor-pointer"
                aria-label={`Main Power Switch (${powerOn ? "ON" : "OFF"})`}
              >
                <span className="w-7 h-7 rounded-full bg-gradient-to-b from-zinc-200 to-zinc-500 border border-zinc-700 shadow flex items-center justify-center">
                  <span className="w-3.5 h-3.5 rounded-full bg-zinc-800" />
                </span>
                <span
                  className={`absolute w-2.5 h-6 rounded-full bg-gradient-to-r from-zinc-100 via-zinc-300 to-zinc-500 border border-zinc-700 shadow-md transition-transform duration-150 ${
                    powerOn ? "-translate-x-1.5 translate-y-2 -rotate-[28deg]" : "translate-x-1.5 -translate-y-2 rotate-[28deg]"
                  }`}
                />
              </button>
            </div>

            <div
              style={{ left: "23.0%", top: "79.6%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
            >
              <div
                className={`w-5 h-5 rounded-full border-2 border-zinc-700 flex items-center justify-center transition-all ${
                  powerOn
                    ? "bg-gradient-to-b from-red-400 to-red-600 shadow-[0_0_12px_rgba(239,68,68,0.92)]"
                    : "bg-gradient-to-b from-red-900 to-red-950 shadow-inner"
                }`}
                title={powerOn ? "Power: ON" : "Power: OFF"}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    powerOn ? "bg-amber-200/90" : "bg-red-800/40"
                  }`}
                />
              </div>
            </div>

            {/* 5. LOWER CENTRE-LEFT FORWARD BIAS ROTARY KNOB (0–1 V. VDC) */}
            <div
              style={{ left: "38.2%", top: "80.5%", width: "11.8%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <PhysicalRotaryKnob
                value={fwdVoltage}
                max={1.0}
                coarseStep={0.02}
                fineStep={0.005}
                label="FORWARD BIAS"
                sublabel="0–1 V. VDC"
                onChange={setFwdVoltage}
              />
            </div>

            {/* 6. LOWER CENTRE-RIGHT REVERSE BIAS ROTARY KNOB (0–30 V. VDC) */}
            <div
              style={{ left: "60.0%", top: "80.5%", width: "11.8%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <PhysicalRotaryKnob
                value={revVoltage}
                max={30.0}
                coarseStep={0.5}
                fineStep={0.1}
                label="REVERSE BIAS"
                sublabel="0–30 V. VDC"
                onChange={setRevVoltage}
              />
            </div>

            {/* 7. LOWER-RIGHT F.B. / R.B. DUAL METER RANGE SELECTOR SWITCH */}
            <div
              style={{ left: "77.8%", top: "80.0%" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <BiasToggleSwitch
                mode={rangeMode}
                ariaLabel={`Meter Range Selector (${rangeMode === "FB" ? "F.B. 15mA / 1.2V" : "R.B. 100uA / 30V"})`}
                onToggle={() => setRangeMode((r) => (r === "FB" ? "RB" : "FB"))}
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

            {/* 8. 8 EXPOSED 4MM BANANA JACK BINDING POSTS + STACKABLE PLUGS */}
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
                  inspectedMeter === "voltmeter" ? "left-4 md:left-8" : "right-4 md:right-8"
                }`}
            >
              <div className="w-full flex items-center justify-between mb-1 pb-1.5 border-b border-zinc-800">
                <span className="text-xs font-mono font-bold text-amber-300 uppercase tracking-wider">
                  {inspectedMeter === "ammeter" ? "Current Meter Inspection" : "Voltmeter Inspection"}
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
                selectedRangeLabel={inspectedMeter === "ammeter" ? amRangeLabel : vmRangeLabel}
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
