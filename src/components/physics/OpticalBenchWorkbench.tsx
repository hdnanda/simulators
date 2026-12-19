"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BENCH_LENGTH_CM,
  BenchStand,
  clampStandRailPosition,
  OPTICAL_AXIS_HEIGHT_CM,
  solveDistantWindowScreenProjection,
  solveOpticsForObserver,
  ViewingSide,
} from "@/lib/opticsEngine";
import OpticalBenchApparatus from "./OpticalBenchApparatus";
import OpticalObserverView from "./OpticalObserverView";
import PaperScreenView from "./PaperScreenView";
import { Eye, FileText, Maximize2, Minimize2, RotateCcw, Sun } from "lucide-react";

interface OpticalBenchWorkbenchProps {
  title: string;
  initialStands: BenchStand[];
  defaultViewingSide: ViewingSide;
  defaultSelectedStandId?: string;
  sessionSeed: number;
}

export default function OpticalBenchWorkbench({
  title,
  initialStands,
  defaultViewingSide,
  defaultSelectedStandId,
  sessionSeed,
}: OpticalBenchWorkbenchProps) {
  const fullscreenRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const normalizedInitialStands = useMemo<BenchStand[]>(() => {
    if (initialStands.some((s) => s.kind === "screen")) return initialStands;
    const hasConcaveMirror = initialStands.some((s) => s.role === "concave_mirror");
    return [
      ...initialStands,
      {
        id: "paper_screen",
        role: "screen",
        kind: "screen",
        label: "S",
        z: hasConcaveMirror ? 114 : 96,
        x: 0,
        tipY: OPTICAL_AXIS_HEIGHT_CM,
        shaftBottomY: 11.5,
        mounted: false,
        locked: false,
      },
    ];
  }, [initialStands]);

  const [stands, setStands] = useState<BenchStand[]>(normalizedInitialStands);
  const [selectedStandId, setSelectedStandId] = useState<string>(
    defaultSelectedStandId ?? normalizedInitialStands[0]?.id ?? ""
  );
  const [viewingSide, setViewingSide] = useState<ViewingSide>(defaultViewingSide);
  const [eyeHorizontalOffsetCm, setEyeHorizontalOffsetCm] = useState<number>(0);
  const [windowLightOn, setWindowLightOn] = useState<boolean>(false);
  const [sectionBMode, setSectionBMode] = useState<"observer" | "screen">("observer");

  // Reinitialize positions on sessionSeed reset (New Trial)
  useEffect(() => {
    setStands(normalizedInitialStands);
    setSelectedStandId(defaultSelectedStandId ?? normalizedInitialStands[0]?.id ?? "");
    setViewingSide(defaultViewingSide);
    setEyeHorizontalOffsetCm(0);
    setWindowLightOn(false);
    setSectionBMode("observer");
  }, [normalizedInitialStands, defaultViewingSide, defaultSelectedStandId, sessionSeed]);

  // Listen for native fullscreen exit (e.g. ESC key)
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!fullscreenRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await fullscreenRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen rejected
    }
  };

  const handleUpdateStand = (id: string, patch: Partial<BenchStand>) => {
    const target = stands.find((s) => s.id === id);
    setStands((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    if (target?.kind === "screen" && typeof patch.mounted === "boolean") {
      if (patch.mounted) {
        setSelectedStandId(id);
        setSectionBMode("screen");
      } else {
        setSectionBMode("observer");
      }
    }
  };

  const handleMoveStandRail = (id: string, targetZ: number) => {
    setStands((prev) => {
      const target = prev.find((s) => s.id === id);
      if (!target || target.locked || !target.mounted) return prev;
      const clampedZ = clampStandRailPosition(id, targetZ, prev, BENCH_LENGTH_CM);
      return prev.map((s) => (s.id === id ? { ...s, z: clampedZ } : s));
    });
  };

  const handleResetBenchPositions = () => {
    setStands(normalizedInitialStands);
    setSelectedStandId(defaultSelectedStandId ?? normalizedInitialStands[0]?.id ?? "");
    setViewingSide(defaultViewingSide);
    setEyeHorizontalOffsetCm(0);
    setWindowLightOn(false);
    setSectionBMode("observer");
  };

  const projection = useMemo(
    () => solveOpticsForObserver(stands, viewingSide, eyeHorizontalOffsetCm, 0, BENCH_LENGTH_CM),
    [stands, viewingSide, eyeHorizontalOffsetCm]
  );

  const screenProjection = useMemo(
    () => solveDistantWindowScreenProjection(stands, windowLightOn),
    [stands, windowLightOn]
  );

  const isScreenMounted = Boolean(stands.find((s) => s.kind === "screen" && s.mounted));

  return (
    <div
      ref={fullscreenRef}
      className={`bg-zinc-950/90 border border-zinc-800 rounded-xl p-3 md:p-4 flex flex-col gap-3 shadow-2xl ${
        isFullscreen ? "fixed inset-0 z-50 rounded-none overflow-y-auto bg-zinc-950 p-4" : ""
      }`}
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)",
        backgroundSize: "18px 18px",
      }}
    >
      {/* Workbench Header Bar */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5 flex-wrap gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-xs md:text-sm font-mono font-bold uppercase tracking-wider text-zinc-100">
            {title}
          </h3>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
            150 CM OPTICAL BENCH • EXAM MODE
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setWindowLightOn((v) => !v)}
            className={`px-2.5 py-1 font-mono text-xs rounded transition flex items-center gap-1.5 border ${
              windowLightOn
                ? "bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/60 font-semibold"
                : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-700"
            }`}
            title="Toggle collimated light from distant laboratory window (left side) for rough focal length using paper screen S"
          >
            <Sun className={`w-3.5 h-3.5 ${windowLightOn ? "text-amber-400" : "text-zinc-400"}`} />
            <span>Distant Window: {windowLightOn ? "OPEN" : "CLOSED"}</span>
          </button>

          <button
            type="button"
            onClick={handleResetBenchPositions}
            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-mono text-xs rounded transition flex items-center gap-1.5 border border-zinc-700"
            title="Restore initial stand positions (keeps focal lengths and observation sheet)"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Reset Stand Positions</span>
          </button>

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

      {/* Section A: Physical Apparatus View + Scale Magnifier + Stand Controls */}
      <OpticalBenchApparatus
        stands={stands}
        selectedStandId={selectedStandId}
        onSelectStand={setSelectedStandId}
        onUpdateStand={handleUpdateStand}
        onMoveStandRail={handleMoveStandRail}
        benchLengthCm={BENCH_LENGTH_CM}
        windowLightOn={windowLightOn}
      />

      {/* Section B Mode Switcher (Shown when Paper Screen S is mounted so student can switch between Eye Parallax & Screen Surface) */}
      {isScreenMounted && (
        <div className="flex items-center justify-between flex-wrap gap-2 px-1">
          <span className="text-[11px] font-mono uppercase text-zinc-400 font-bold">
            Observation Viewport
          </span>
          <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded-lg border border-zinc-800 text-xs font-mono">
            <button
              type="button"
              onClick={() => setSectionBMode("observer")}
              className={`px-2.5 py-1 rounded transition flex items-center gap-1.5 ${
                sectionBMode === "observer"
                  ? "bg-amber-500 text-black font-bold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Observer Eye View</span>
            </button>
            <button
              type="button"
              onClick={() => setSectionBMode("screen")}
              className={`px-2.5 py-1 rounded transition flex items-center gap-1.5 ${
                sectionBMode === "screen"
                  ? "bg-amber-500 text-black font-bold"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Paper Screen Surface</span>
            </button>
          </div>
        </div>
      )}

      {/* Section B: Synchronized Perspective Observer Eye-View OR Paper Screen Surface */}
      {sectionBMode === "screen" && isScreenMounted ? (
        <PaperScreenView projection={screenProjection} compact={isFullscreen} />
      ) : (
        <OpticalObserverView
          projection={projection}
          viewingSide={viewingSide}
          onViewingSideChange={setViewingSide}
          eyeHorizontalOffsetCm={eyeHorizontalOffsetCm}
          onEyeHorizontalOffsetChange={setEyeHorizontalOffsetCm}
          compact={isFullscreen}
        />
      )}
    </div>
  );
}
