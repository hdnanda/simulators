// Pure stateful reaction engine for Section 4: Biomolecule Identification
// Strictly models observable chemical & physical phenomena without revealing specimen identities.

export type BiomoleculeId =
  | "glucose"
  | "fructose"
  | "sucrose"
  | "starch"
  | "egg_albumin"
  | "casein"
  | "mustard_oil"
  | "groundnut_oil"
  | "ghee";

export type BiomoleculePhysicalState =
  | "liquid"
  | "cloudy_dispersion"
  | "viscous_oil"
  | "semi_solid";

export interface BiomoleculeSpecimen {
  id: BiomoleculeId;
  physicalState: BiomoleculePhysicalState;
  color: string;
  opacity: number;
  appearanceDescription: string;
  odourNote: string;
  density: number; // g/cm^3 relative to water
}

export const BIOMOLECULE_SPECIMENS: BiomoleculeSpecimen[] = [
  {
    id: "glucose",
    physicalState: "liquid",
    color: "rgba(241, 245, 249, 0.16)",
    opacity: 0.2,
    appearanceDescription: "Clear, colourless, homogeneous aqueous solution with water-like viscosity.",
    odourNote: "Odourless.",
    density: 1.02,
  },
  {
    id: "fructose",
    physicalState: "liquid",
    color: "rgba(241, 245, 249, 0.16)",
    opacity: 0.2,
    appearanceDescription: "Clear, colourless, homogeneous aqueous solution with water-like viscosity.",
    odourNote: "Odourless.",
    density: 1.02,
  },
  {
    id: "sucrose",
    physicalState: "liquid",
    color: "rgba(241, 245, 249, 0.18)",
    opacity: 0.22,
    appearanceDescription: "Clear, colourless aqueous solution with slight optical density.",
    odourNote: "Odourless.",
    density: 1.03,
  },
  {
    id: "starch",
    physicalState: "cloudy_dispersion",
    color: "rgba(241, 245, 249, 0.55)",
    opacity: 0.45,
    appearanceDescription: "Faintly opalescent, slightly cloudy white aqueous dispersion.",
    odourNote: "Odourless.",
    density: 1.01,
  },
  {
    id: "egg_albumin",
    physicalState: "cloudy_dispersion",
    color: "rgba(248, 250, 252, 0.45)",
    opacity: 0.38,
    appearanceDescription: "Slightly cloudy, translucent pale opalescent aqueous dispersion; froths lightly when shaken.",
    odourNote: "Very faint organic odour.",
    density: 1.01,
  },
  {
    id: "casein",
    physicalState: "cloudy_dispersion",
    color: "rgba(241, 245, 249, 0.62)",
    opacity: 0.5,
    appearanceDescription: "Translucent, faintly milky-white aqueous dispersion.",
    odourNote: "Very faint mild odour.",
    density: 1.01,
  },
  {
    id: "mustard_oil",
    physicalState: "viscous_oil",
    color: "#eab308",
    opacity: 0.78,
    appearanceDescription: "Golden-yellow, translucent, viscous oily liquid.",
    odourNote: "Characteristic mild oily aroma.",
    density: 0.91,
  },
  {
    id: "groundnut_oil",
    physicalState: "viscous_oil",
    color: "#fef08a",
    opacity: 0.68,
    appearanceDescription: "Pale straw-yellow, translucent, viscous oily liquid.",
    odourNote: "Faint, bland oily aroma.",
    density: 0.92,
  },
  {
    id: "ghee",
    physicalState: "semi_solid",
    color: "#fde047",
    opacity: 0.88,
    appearanceDescription: "Pale golden-cream semi-solid granular fat at room temperature.",
    odourNote: "Mild, characteristic fatty aroma.",
    density: 0.91,
  },
];

export type BiomoleculeReagentId =
  | "molisch"
  | "conc_h2so4"
  | "fehlings_a"
  | "fehlings_b"
  | "benedicts"
  | "tollens"
  | "barfoeds"
  | "seliwanoffs"
  | "iodine"
  | "naoh"
  | "cuso4"
  | "conc_hno3"
  | "ninhydrin"
  | "hcl"
  | "khso4"
  | "distilled_water";

export interface BiomoleculeReagentInfo {
  id: BiomoleculeReagentId;
  label: string; // Authentic school lab bottle label only — zero hints
  form: "liquid" | "solid";
  dropVolMl: number;
  pourVolMl: number;
  liquidColor: string;
}

export const BIOMOLECULE_REAGENTS: BiomoleculeReagentInfo[] = [
  { id: "molisch", label: "Molisch's reagent", form: "liquid", dropVolMl: 0.3, pourVolMl: 0.8, liquidColor: "#b45309" },
  { id: "conc_h2so4", label: "Sulphuric acid", form: "liquid", dropVolMl: 0.5, pourVolMl: 1.5, liquidColor: "#f8fafc" },
  { id: "fehlings_a", label: "Fehling's solution A", form: "liquid", dropVolMl: 0.4, pourVolMl: 1.2, liquidColor: "#2563eb" },
  { id: "fehlings_b", label: "Fehling's solution B", form: "liquid", dropVolMl: 0.4, pourVolMl: 1.2, liquidColor: "#f8fafc" },
  { id: "benedicts", label: "Benedict's reagent", form: "liquid", dropVolMl: 0.5, pourVolMl: 1.8, liquidColor: "#0284c7" },
  { id: "tollens", label: "Tollens' reagent", form: "liquid", dropVolMl: 0.5, pourVolMl: 1.5, liquidColor: "#f8fafc" },
  { id: "barfoeds", label: "Barfoed's reagent", form: "liquid", dropVolMl: 0.5, pourVolMl: 1.8, liquidColor: "#0369a1" },
  { id: "seliwanoffs", label: "Seliwanoff's reagent", form: "liquid", dropVolMl: 0.5, pourVolMl: 1.8, liquidColor: "#fef3c7" },
  { id: "iodine", label: "Iodine solution", form: "liquid", dropVolMl: 0.3, pourVolMl: 0.8, liquidColor: "#92400e" },
  { id: "naoh", label: "Sodium hydroxide solution", form: "liquid", dropVolMl: 0.4, pourVolMl: 1.2, liquidColor: "#f8fafc" },
  { id: "cuso4", label: "Copper sulphate solution", form: "liquid", dropVolMl: 0.3, pourVolMl: 0.8, liquidColor: "#38bdf8" },
  { id: "conc_hno3", label: "Nitric acid", form: "liquid", dropVolMl: 0.4, pourVolMl: 1.2, liquidColor: "#f8fafc" },
  { id: "ninhydrin", label: "Ninhydrin solution", form: "liquid", dropVolMl: 0.4, pourVolMl: 1.2, liquidColor: "#fefce8" },
  { id: "hcl", label: "Hydrochloric acid", form: "liquid", dropVolMl: 0.4, pourVolMl: 1.2, liquidColor: "#f8fafc" },
  { id: "khso4", label: "Potassium hydrogen sulphate", form: "solid", dropVolMl: 0.3, pourVolMl: 0.6, liquidColor: "#ffffff" },
  { id: "distilled_water", label: "Distilled water", form: "liquid", dropVolMl: 0.5, pourVolMl: 2.0, liquidColor: "#e0f2fe" },
];

export interface BiomoleculeReactionProgress {
  molischRing: number; // 0..1 narrow purple/violet ring at interface
  molischDispersed: number; // 0..1 diffuse purple/brown when mixed
  fehling: number; // 0..1
  benedict: number; // 0..1 (capped by reducing sugar conc vs reagent)
  tollens: number; // 0..1 silver mirror deposit
  barfoed: number; // 0..1
  barfoedHeatSeconds: number; // elapsed active heating time with Barfoed's
  seliwanoff: number; // 0..1
  seliwanoffHeatSeconds: number; // elapsed active heating time with Seliwanoff's
  xanthoYellow: number; // 0..1
  xanthoOrange: number; // 0..1
  biuret: number; // 0..1
  ninhydrin: number; // 0..1
  acrolein: number; // 0..1
  starchHeatFade: number; // 0..1 reversible thermal decolorization
  coagulation: number; // 0..1 heat/acid protein coagulation
  agclTurbidity: number; // 0..1 AgCl white ppt if Cl- + acid with Tollens
}

export interface BiomoleculeTubeState {
  id: number;
  label: string;
  sampleType: BiomoleculeId | null;
  sampleConcentration: number; // 0.3..1.0
  sampleVolumeMl: number;
  hydrolysisProgress: number; // 0..1
  effectiveGlucose: number; // relative units (volume-weighted)
  effectiveFructose: number;
  effectiveSucrose: number;
  effectiveStarch: number;
  effectiveAlbumin: number;
  effectiveCasein: number;
  effectiveLipid: number;

  reagents: Partial<Record<BiomoleculeReagentId, number>>;
  reagentCounts: Partial<Record<BiomoleculeReagentId, number>>;

  aqueousVolumeMl: number;
  acidLayerVolumeMl: number; // unmixed lower dense conc_h2so4 layer
  oilLayerVolumeMl: number; // upper immiscible lipid layer
  totalVolumeMl: number;

  temperatureC: number;
  heatingSource: "none" | "water_bath" | "burner";
  heatTimeSeconds: number;

  isLayered: boolean;
  precipitateSettling: number; // 0 = suspended particles, 1 = settled at bottom
  isShaking: boolean;
  hasResidualTrace: boolean;
  residualNote: string;

  progress: BiomoleculeReactionProgress;
  lastActionNote: string;
}

export interface BiomoleculeVisualOutput {
  fillPercentage: number;
  liquidColor: string;
  liquidOpacity: number;
  lowerLayerColor?: string;
  lowerLayerOpacity?: number;
  lowerLayerRatio?: number; // fraction of total liquid height from bottom
  upperOilLayerColor?: string;
  upperOilLayerOpacity?: number;
  upperOilLayerRatio?: number; // fraction of total liquid height from top
  interfaceBand?: {
    positionFromBottomRatio: number;
    color: string;
    opacity: number;
    thicknessPx: number;
  };
  precipitateColor?: string;
  precipitateType?: "curdy" | "gelatinous" | "heavy" | "crystalline" | "flocculent" | "fine" | "dense" | "powder" | "milky";
  precipitateAmount?: number; // 0..1
  precipitateSettling?: number; // 0..1
  hasSilverMirror: boolean;
  silverMirrorCoverage: number;
  silverMirrorPatchy?: boolean;
  hasEffervescence: boolean;
  hasVapor: boolean;
  hasDrySolid: boolean;
  drySolidColor?: string;
  observationText: string;
  odourText: string;
}

export interface BiomoleculeSessionConfig {
  specimen: BiomoleculeSpecimen;
  concentrationFactor: number; // ~0.32 (low), ~0.62 (moderate), ~0.95 (high)
}

export function getBiomoleculeSessionConfig(seed: number): BiomoleculeSessionConfig {
  const n = BIOMOLECULE_SPECIMENS.length;
  // Coprime stride 5 cycles cleanly through sugars, proteins, starch, and lipids across resets
  const idx = ((Math.abs(seed) * 5 + 1) % n + n) % n;
  const specimen = BIOMOLECULE_SPECIMENS[idx];

  // Vary concentration realistically for aqueous carbohydrates/proteins
  const concOptions = [0.32, 0.62, 0.95];
  const concIdx = Math.abs(Math.floor(seed / n) + seed * 3) % concOptions.length;
  const concentrationFactor =
    specimen.physicalState === "viscous_oil" || specimen.physicalState === "semi_solid"
      ? 1.0
      : concOptions[concIdx];

  return { specimen, concentrationFactor };
}

export function createInitialBiomoleculeProgress(): BiomoleculeReactionProgress {
  return {
    molischRing: 0,
    molischDispersed: 0,
    fehling: 0,
    benedict: 0,
    tollens: 0,
    barfoed: 0,
    barfoedHeatSeconds: 0,
    seliwanoff: 0,
    seliwanoffHeatSeconds: 0,
    xanthoYellow: 0,
    xanthoOrange: 0,
    biuret: 0,
    ninhydrin: 0,
    acrolein: 0,
    starchHeatFade: 0,
    coagulation: 0,
    agclTurbidity: 0,
  };
}

export function createEmptyTube(id: number, label: string): BiomoleculeTubeState {
  return {
    id,
    label,
    sampleType: null,
    sampleConcentration: 0,
    sampleVolumeMl: 0,
    hydrolysisProgress: 0,
    effectiveGlucose: 0,
    effectiveFructose: 0,
    effectiveSucrose: 0,
    effectiveStarch: 0,
    effectiveAlbumin: 0,
    effectiveCasein: 0,
    effectiveLipid: 0,
    reagents: {},
    reagentCounts: {},
    aqueousVolumeMl: 0,
    acidLayerVolumeMl: 0,
    oilLayerVolumeMl: 0,
    totalVolumeMl: 0,
    temperatureC: 25,
    heatingSource: "none",
    heatTimeSeconds: 0,
    isLayered: false,
    precipitateSettling: 1,
    isShaking: false,
    hasResidualTrace: false,
    residualNote: "",
    progress: createInitialBiomoleculeProgress(),
    lastActionNote: "Clean empty test tube.",
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function computeNetAcidity(reagents: Partial<Record<BiomoleculeReagentId, number>>): number {
  const acidUnits =
    (reagents.hcl || 0) * 3.2 +
    (reagents.conc_h2so4 || 0) * 4.5 +
    (reagents.conc_hno3 || 0) * 3.4 +
    (reagents.seliwanoffs || 0) * 1.8 +
    (reagents.barfoeds || 0) * 0.35 +
    (reagents.khso4 || 0) * 0.6;

  const baseUnits =
    (reagents.naoh || 0) * 2.6 +
    (reagents.fehlings_b || 0) * 0.9 +
    (reagents.benedicts || 0) * 0.55 +
    (reagents.tollens || 0) * 0.45;

  return acidUnits - baseUnits;
}

export function addSampleToTube(
  tube: BiomoleculeTubeState,
  config: BiomoleculeSessionConfig,
  volumeMl: number = 1.5
): BiomoleculeTubeState {
  const spec = config.specimen;
  const conc = config.concentrationFactor;
  const nextSampleVol = tube.sampleVolumeMl + volumeMl;
  const isLipid = spec.id === "mustard_oil" || spec.id === "groundnut_oil" || spec.id === "ghee";

  let effGlucose = tube.effectiveGlucose;
  let effFructose = tube.effectiveFructose;
  let effSucrose = tube.effectiveSucrose;
  let effStarch = tube.effectiveStarch;
  let effAlbumin = tube.effectiveAlbumin;
  let effCasein = tube.effectiveCasein;
  let effLipid = tube.effectiveLipid;

  const addAmt = volumeMl * conc;
  if (spec.id === "glucose") effGlucose += addAmt;
  if (spec.id === "fructose") effFructose += addAmt;
  if (spec.id === "sucrose") effSucrose += addAmt;
  if (spec.id === "starch") effStarch += addAmt;
  if (spec.id === "egg_albumin") effAlbumin += addAmt;
  if (spec.id === "casein") effCasein += addAmt;
  if (isLipid) effLipid += volumeMl;

  const nextOil = isLipid ? tube.oilLayerVolumeMl + volumeMl : tube.oilLayerVolumeMl;
  const nextAq = isLipid ? tube.aqueousVolumeMl : tube.aqueousVolumeMl + volumeMl;
  const nextTotal = nextAq + tube.acidLayerVolumeMl + nextOil;

  return {
    ...tube,
    sampleType: spec.id,
    sampleConcentration: conc,
    sampleVolumeMl: nextSampleVol,
    effectiveGlucose: effGlucose,
    effectiveFructose: effFructose,
    effectiveSucrose: effSucrose,
    effectiveStarch: effStarch,
    effectiveAlbumin: effAlbumin,
    effectiveCasein: effCasein,
    effectiveLipid: effLipid,
    aqueousVolumeMl: nextAq,
    oilLayerVolumeMl: nextOil,
    totalVolumeMl: nextTotal,
    lastActionNote: `Transferred ${volumeMl.toFixed(1)} mL of unknown sample B1 into ${tube.label}.`,
  };
}

export function addReagentToTube(
  tube: BiomoleculeTubeState,
  reagentId: BiomoleculeReagentId,
  mode: "drop" | "pour"
): BiomoleculeTubeState {
  const info = BIOMOLECULE_REAGENTS.find((r) => r.id === reagentId);
  if (!info) return tube;

  const amount = mode === "drop" ? info.dropVolMl : info.pourVolMl;
  const prevAmt = tube.reagents[reagentId] || 0;
  const nextReagents = { ...tube.reagents, [reagentId]: prevAmt + amount };
  const nextCounts = { ...tube.reagentCounts, [reagentId]: (tube.reagentCounts[reagentId] || 0) + 1 };

  let nextAq = tube.aqueousVolumeMl;
  let nextAcidLayer = tube.acidLayerVolumeMl;
  let nextIsLayered = tube.isLayered;
  const nextProgress = { ...tube.progress };

  if (reagentId === "conc_h2so4") {
    // Dense H2SO4 settles cleanly at the bottom unless tube is shaken
    nextAcidLayer += amount;
    nextIsLayered = nextAq > 0 || nextAcidLayer > 0;
  } else if (info.form === "liquid") {
    nextAq += amount;
  }

  // Solid KHSO4 adds negligible liquid volume
  const nextTotal = nextAq + nextAcidLayer + tube.oilLayerVolumeMl;

  // Distilled water dilution slightly reduces residual trace warning
  let nextResidualTrace = tube.hasResidualTrace;
  if (reagentId === "distilled_water" && tube.totalVolumeMl < 0.2) {
    nextResidualTrace = false;
  }

  // Instant / rapid ambient chemical effects on reagent addition
  const netAcid = computeNetAcidity(nextReagents);
  const hasProtein = tube.effectiveAlbumin + tube.effectiveCasein > 0;

  // Nitric acid causes immediate white protein coagulation
  if (reagentId === "conc_hno3" && hasProtein) {
    nextProgress.coagulation = Math.max(nextProgress.coagulation, 0.75);
  }

  // NaOH added after Xanthoproteic yellow nitration shifts yellow -> orange
  if (reagentId === "naoh" && hasProtein && nextProgress.xanthoYellow >= 0.2 && netAcid < -0.25) {
    nextProgress.xanthoOrange = Math.max(nextProgress.xanthoOrange, 0.85);
  }

  // Biuret immediate initiation if protein + alkaline NaOH + CuSO4
  if ((reagentId === "naoh" || reagentId === "cuso4") && hasProtein) {
    if ((nextReagents.naoh || 0) > 0 && (nextReagents.cuso4 || 0) > 0 && netAcid < -0.3) {
      nextProgress.biuret = Math.max(nextProgress.biuret, 0.85);
    }
  }

  // Tollens' + unneutralized HCl/Cl- causes AgCl white cloudiness
  if ((reagentId === "tollens" || reagentId === "hcl") && (nextReagents.tollens || 0) > 0 && (nextReagents.hcl || 0) > 0 && netAcid > 0.25) {
    nextProgress.agclTurbidity = 0.8;
  }

  // New precipitate particles start suspended before settling
  let nextSettling = tube.precipitateSettling;
  if (reagentId === "conc_hno3" && hasProtein) {
    nextSettling = 0.25;
  }

  return {
    ...tube,
    reagents: nextReagents,
    reagentCounts: nextCounts,
    aqueousVolumeMl: nextAq,
    acidLayerVolumeMl: nextAcidLayer,
    totalVolumeMl: nextTotal,
    isLayered: nextIsLayered,
    precipitateSettling: nextSettling,
    hasResidualTrace: nextResidualTrace,
    progress: nextProgress,
    lastActionNote: `Added ${info.label} (${mode === "drop" ? "dropwise" : "portion"}) to ${tube.label}.`,
  };
}

export function shakeTubeContents(tube: BiomoleculeTubeState): BiomoleculeTubeState {
  const nextProgress = { ...tube.progress };
  // Shaking mixes any separated acid layer into the aqueous bulk
  const nextAq = tube.aqueousVolumeMl + tube.acidLayerVolumeMl;
  const nextAcidLayer = 0;

  // If Molisch ring had formed and layers are mixed, it disperses throughout liquid
  if (nextProgress.molischRing > 0.05) {
    nextProgress.molischDispersed = Math.max(nextProgress.molischDispersed, nextProgress.molischRing * 0.85);
    nextProgress.molischRing = 0;
  }

  // Shaking resuspends any settled precipitates
  return {
    ...tube,
    aqueousVolumeMl: nextAq,
    acidLayerVolumeMl: nextAcidLayer,
    isLayered: false,
    precipitateSettling: 0.05,
    progress: nextProgress,
    lastActionNote: `Shook and mixed contents of ${tube.label}.`,
  };
}

export function emptyTubeBulk(tube: BiomoleculeTubeState): BiomoleculeTubeState {
  const hadContents = tube.totalVolumeMl > 0 || (tube.reagents.khso4 || 0) > 0;
  const fresh = createEmptyTube(tube.id, tube.label);
  return {
    ...fresh,
    hasResidualTrace: hadContents,
    residualNote: hadContents
      ? "Tube emptied without rinsing; trace residue remains on inner walls."
      : "",
    lastActionNote: `Emptied ${tube.label} (unwashed).`,
  };
}

export function washAndCleanTube(tube: BiomoleculeTubeState): BiomoleculeTubeState {
  const fresh = createEmptyTube(tube.id, tube.label);
  return {
    ...fresh,
    lastActionNote: `Rinsed and cleaned ${tube.label} thoroughly with distilled water.`,
  };
}

export function transferBetweenTubes(
  source: BiomoleculeTubeState,
  target: BiomoleculeTubeState,
  transferFraction: number = 0.45
): { source: BiomoleculeTubeState; target: BiomoleculeTubeState } {
  if (source.id === target.id || source.totalVolumeMl <= 0.1) {
    return { source, target };
  }

  const f = clamp(transferFraction, 0.1, 0.8);
  const keep = 1 - f;

  const nextTargetReagents: Partial<Record<BiomoleculeReagentId, number>> = { ...target.reagents };
  const nextSourceReagents: Partial<Record<BiomoleculeReagentId, number>> = { ...source.reagents };

  (Object.keys(source.reagents) as BiomoleculeReagentId[]).forEach((rId) => {
    const val = source.reagents[rId] || 0;
    if (val > 0) {
      nextTargetReagents[rId] = (nextTargetReagents[rId] || 0) + val * f;
      nextSourceReagents[rId] = val * keep;
    }
  });

  // Transfer bulk aqueous mixture (acid layer if mixed, otherwise proportional aqueous phase)
  const movedAq = source.aqueousVolumeMl * f;
  const movedOil = source.oilLayerVolumeMl * f;
  const movedSampleVol = source.sampleVolumeMl * f;

  const updatedTarget: BiomoleculeTubeState = {
    ...target,
    sampleType: target.sampleType || source.sampleType,
    sampleConcentration:
      target.sampleVolumeMl > 0
        ? (target.sampleConcentration * target.sampleVolumeMl + source.sampleConcentration * movedSampleVol) /
          (target.sampleVolumeMl + movedSampleVol)
        : source.sampleConcentration,
    sampleVolumeMl: target.sampleVolumeMl + movedSampleVol,
    hydrolysisProgress:
      target.sampleVolumeMl > 0
        ? Math.max(target.hydrolysisProgress, source.hydrolysisProgress)
        : source.hydrolysisProgress,
    effectiveGlucose: target.effectiveGlucose + source.effectiveGlucose * f,
    effectiveFructose: target.effectiveFructose + source.effectiveFructose * f,
    effectiveSucrose: target.effectiveSucrose + source.effectiveSucrose * f,
    effectiveStarch: target.effectiveStarch + source.effectiveStarch * f,
    effectiveAlbumin: target.effectiveAlbumin + source.effectiveAlbumin * f,
    effectiveCasein: target.effectiveCasein + source.effectiveCasein * f,
    effectiveLipid: target.effectiveLipid + source.effectiveLipid * f,
    reagents: nextTargetReagents,
    aqueousVolumeMl: target.aqueousVolumeMl + movedAq,
    oilLayerVolumeMl: target.oilLayerVolumeMl + movedOil,
    totalVolumeMl: target.totalVolumeMl + movedAq + movedOil,
    temperatureC:
      target.totalVolumeMl > 0
        ? (target.temperatureC * target.totalVolumeMl + source.temperatureC * movedAq) /
          (target.totalVolumeMl + movedAq)
        : Math.max(25, source.temperatureC * 0.85),
    isLayered: false,
    lastActionNote: `Transferred ~${(movedAq + movedOil).toFixed(1)} mL from ${source.label} into ${target.label}.`,
  };

  const updatedSource: BiomoleculeTubeState = {
    ...source,
    sampleVolumeMl: source.sampleVolumeMl * keep,
    effectiveGlucose: source.effectiveGlucose * keep,
    effectiveFructose: source.effectiveFructose * keep,
    effectiveSucrose: source.effectiveSucrose * keep,
    effectiveStarch: source.effectiveStarch * keep,
    effectiveAlbumin: source.effectiveAlbumin * keep,
    effectiveCasein: source.effectiveCasein * keep,
    effectiveLipid: source.effectiveLipid * keep,
    reagents: nextSourceReagents,
    aqueousVolumeMl: source.aqueousVolumeMl * keep,
    oilLayerVolumeMl: source.oilLayerVolumeMl * keep,
    totalVolumeMl: source.aqueousVolumeMl * keep + source.acidLayerVolumeMl + source.oilLayerVolumeMl * keep,
    lastActionNote: `Transferred portion from ${source.label} to ${target.label}.`,
  };

  return { source: updatedSource, target: updatedTarget };
}

/**
 * Advances thermal physics, reaction kinetics, hydrolysis, and particle settling for dtSeconds.
 */
export function stepTubeSimulation(
  tube: BiomoleculeTubeState,
  dtSeconds: number
): BiomoleculeTubeState {
  // 1. Update Temperature
  let nextTemp = tube.temperatureC;
  if (tube.heatingSource === "water_bath") {
    const targetTemp = 96;
    nextTemp += (targetTemp - nextTemp) * clamp(dtSeconds * 0.45, 0, 1);
  } else if (tube.heatingSource === "burner") {
    const targetTemp = 135;
    nextTemp += (targetTemp - nextTemp) * clamp(dtSeconds * 0.65, 0, 1);
  } else {
    // Progressive ambient cooling
    const ambient = 25;
    nextTemp += (ambient - nextTemp) * clamp(dtSeconds * 0.14, 0, 1);
  }

  const nextHeatTime =
    nextTemp >= 60 ? tube.heatTimeSeconds + dtSeconds : tube.heatTimeSeconds;

  const p = { ...tube.progress };
  let nextHydrolysis = tube.hydrolysisProgress;
  let effGlucose = tube.effectiveGlucose;
  let effFructose = tube.effectiveFructose;
  let effSucrose = tube.effectiveSucrose;
  let effStarch = tube.effectiveStarch;

  const r = tube.reagents;
  const netAcid = computeNetAcidity(r);
  const isAcidic = netAcid > 0.2;
  const isAlkalineOrNeutral = netAcid <= 0.25;
  const hasCarbohydrate = effGlucose + effFructose + effSucrose + effStarch > 0.01;
  const hasProtein = tube.effectiveAlbumin + tube.effectiveCasein > 0.01;
  const hasLipid = tube.effectiveLipid > 0.01;

  // 2. Acid Hydrolysis (Sucrose -> Glucose + Fructose; also prolonged hot acid hydrolysis of starch)
  const hasMineralAcid =
    (r.hcl || 0) > 0 || (r.conc_h2so4 || 0) > 0 || (r.seliwanoffs || 0) > 0;
  if (effSucrose > 0.001 && hasMineralAcid && nextTemp >= 65) {
    const rate = (r.conc_h2so4 || 0) > 0 || (r.seliwanoffs || 0) > 0 ? 0.18 : 0.15;
    const dHydro = Math.min(1 - nextHydrolysis, rate * dtSeconds);
    if (dHydro > 0) {
      const totalOriginalSucrose = effSucrose / Math.max(0.001, 1 - nextHydrolysis);
      nextHydrolysis = clamp(nextHydrolysis + dHydro, 0, 1);
      const convertedMass = totalOriginalSucrose * dHydro;
      effSucrose = Math.max(0, effSucrose - convertedMass);
      effGlucose += convertedMass * 0.5;
      effFructose += convertedMass * 0.5;
    }
  }

  // Slow acetic acid hydrolysis of sucrose in prolonged hot Barfoed's (> 16s)
  if (effSucrose > 0.001 && (r.barfoeds || 0) > 0 && nextTemp >= 75 && p.barfoedHeatSeconds >= 16) {
    const dHydro = Math.min(1 - nextHydrolysis, 0.06 * dtSeconds);
    if (dHydro > 0) {
      const totalOriginalSucrose = effSucrose / Math.max(0.001, 1 - nextHydrolysis);
      nextHydrolysis = clamp(nextHydrolysis + dHydro, 0, 1);
      const convertedMass = totalOriginalSucrose * dHydro;
      effSucrose = Math.max(0, effSucrose - convertedMass);
      effGlucose += convertedMass * 0.5;
      effFructose += convertedMass * 0.5;
    }
  }

  // Prolonged mineral acid boiling slowly degrades starch
  if (effStarch > 0.01 && (r.hcl || 0) > 0 && nextTemp >= 85 && nextHeatTime > 15) {
    const loss = effStarch * 0.04 * dtSeconds;
    effStarch = Math.max(0, effStarch - loss);
    effGlucose += loss * 0.7;
  }

  const reducingPower = (effGlucose + effFructose) * (tube.sampleVolumeMl > 0 ? 1 : 0);

  // 3. Molisch's Test (Interface purple ring)
  if (hasCarbohydrate && (r.molisch || 0) > 0 && tube.acidLayerVolumeMl > 0.05 && tube.isLayered) {
    p.molischRing = clamp(p.molischRing + 0.52 * dtSeconds, 0, 1);
  }

  // 4. Fehling's Test (Fehling A + B, alkaline, T >= 70°C)
  let newlyPrecipitated = false;
  if ((r.fehlings_a || 0) > 0 && (r.fehlings_b || 0) > 0 && isAlkalineOrNeutral && reducingPower > 0.01 && nextTemp >= 70) {
    const targetFehling = clamp(reducingPower / 0.25, 0, 1);
    if (p.fehling < targetFehling) {
      p.fehling = clamp(p.fehling + 0.22 * dtSeconds, 0, targetFehling);
      newlyPrecipitated = true;
    }
  }

  // 5. Benedict's Test (concentration-sensitive color & extent, T >= 70°C)
  if ((r.benedicts || 0) > 0 && isAlkalineOrNeutral && reducingPower > 0.01 && nextTemp >= 70) {
    const reagentVol = Math.max(0.8, r.benedicts || 1.5);
    // Higher sample reducing power vs reagent shifts green -> yellow -> orange -> brick red
    const stoichiometryRatio = (reducingPower / reagentVol) * 1.45;
    const maxBenedict = clamp(stoichiometryRatio, 0.18, 1.0);
    if (p.benedict < maxBenedict) {
      p.benedict = clamp(p.benedict + 0.20 * dtSeconds, 0, maxBenedict);
      newlyPrecipitated = true;
    }
  }

  // 6. Tollens' Test (Silver Mirror wall coating, T >= 55°C)
  if ((r.tollens || 0) > 0) {
    if ((r.hcl || 0) > 0 && isAcidic) {
      p.agclTurbidity = clamp(p.agclTurbidity + 0.5 * dtSeconds, 0, 0.9);
    } else if (isAlkalineOrNeutral && reducingPower > 0.01 && nextTemp >= 55) {
      p.agclTurbidity = 0;
      const targetTollens = clamp(reducingPower / 0.25, 0, 1);
      if (p.tollens < targetTollens) {
        p.tollens = clamp(p.tollens + 0.18 * dtSeconds, 0, targetTollens);
      }
    }
  }

  // 7. Barfoed's Test (Time-dependent differentiation of monosaccharides vs disaccharides)
  if ((r.barfoeds || 0) > 0 && nextTemp >= 75 && netAcid > -0.8) {
    p.barfoedHeatSeconds += dtSeconds;
    if (reducingPower > 0.01) {
      // Rapid response for glucose/fructose or already-hydrolysed sucrose (starts ~3.5s)
      if (p.barfoedHeatSeconds >= 3.5) {
        const target = clamp(reducingPower / 0.28, 0, 1);
        if (p.barfoed < target) {
          p.barfoed = clamp(p.barfoed + 0.22 * dtSeconds, 0, target);
          newlyPrecipitated = true;
        }
      }
    }
  }

  // 8. Seliwanoff's Test (Rapid ketose cherry-red vs delayed aldose pale pink)
  if ((r.seliwanoffs || 0) > 0 && nextTemp >= 75) {
    p.seliwanoffHeatSeconds += dtSeconds;
    if (effFructose > 0.01 && p.seliwanoffHeatSeconds >= 2.2) {
      // Rapid cherry red
      const target = clamp(effFructose / 0.25, 0, 1);
      p.seliwanoff = Math.max(p.seliwanoff, clamp(p.seliwanoff + 0.28 * dtSeconds, 0, target));
    } else if (effGlucose > 0.01 && effFructose <= 0.01 && p.seliwanoffHeatSeconds >= 16) {
      // Prolonged heating of glucose gives weak/delayed pale pinkish-red
      const target = clamp((effGlucose / 0.4) * 0.36, 0, 0.38);
      p.seliwanoff = Math.max(p.seliwanoff, clamp(p.seliwanoff + 0.04 * dtSeconds, 0, target));
    }
  }

  // 9. Iodine-Starch Reversible Thermal Fade
  if (effStarch > 0.01 && (r.iodine || 0) > 0) {
    const targetFade = nextTemp >= 52 ? clamp((nextTemp - 52) / 26, 0, 1) : 0;
    p.starchHeatFade += (targetFade - p.starchHeatFade) * clamp(dtSeconds * 0.7, 0, 1);
  }

  // 10. Biuret Test (Protein + NaOH + CuSO4)
  if (hasProtein && (r.naoh || 0) > 0 && (r.cuso4 || 0) > 0 && netAcid < -0.3) {
    const proteinStrength = tube.effectiveAlbumin * 1.0 + tube.effectiveCasein * 0.85;
    p.biuret = clamp(p.biuret + 0.5 * dtSeconds, 0, clamp(proteinStrength / 0.3, 0.55, 1.0));
  }

  // 11. Xanthoproteic Test (HNO3 yellow -> excess NaOH orange)
  if (hasProtein && (r.conc_hno3 || 0) > 0) {
    const strengthFactor = tube.effectiveAlbumin > 0 ? 1.0 : 0.72; // egg albumin stronger aromatic content than casein
    if (nextTemp >= 50) {
      p.xanthoYellow = clamp(p.xanthoYellow + 0.32 * strengthFactor * dtSeconds, 0, strengthFactor);
      p.coagulation = Math.max(p.coagulation, 0.9);
    } else {
      // Slow room temp faint yellow over time
      p.xanthoYellow = clamp(p.xanthoYellow + 0.05 * strengthFactor * dtSeconds, 0, 0.38 * strengthFactor);
    }
    if (p.xanthoYellow >= 0.2 && netAcid < -0.25) {
      p.xanthoOrange = clamp(p.xanthoOrange + 0.45 * strengthFactor * dtSeconds, 0, strengthFactor);
    }
  }

  // 12. Ninhydrin Test (Protein + Ninhydrin + Heat -> Blue-Violet)
  if (hasProtein && (r.ninhydrin || 0) > 0 && nextTemp >= 70 && netAcid < 1.8) {
    const strengthFactor = tube.effectiveAlbumin > 0 ? 1.0 : 0.82;
    p.ninhydrin = clamp(p.ninhydrin + 0.22 * strengthFactor * dtSeconds, 0, strengthFactor);
  }

  // 13. Protein thermal coagulation (heat alone)
  if (hasProtein && nextTemp >= 68 && !isNaohStronglyAlkaline(netAcid)) {
    p.coagulation = Math.max(p.coagulation, clamp((nextTemp - 65) / 25, 0, 0.75));
  }

  // 14. Virtual Acrolein Test (Oil/Fat + KHSO4 + Strong Heat)
  if (hasLipid && (r.khso4 || 0) > 0 && (tube.heatingSource === "burner" || nextTemp >= 85)) {
    p.acrolein = clamp(p.acrolein + 0.38 * dtSeconds, 0, 1);
  }

  // 15. Precipitate Settling Dynamics (settles when stationary, resuspended on shake/vigorous boil)
  let nextSettling = tube.precipitateSettling;
  if (newlyPrecipitated) {
    nextSettling = Math.min(nextSettling, 0.28);
  } else if (tube.heatingSource === "burner" && nextTemp > 88) {
    // Convection currents disturb settling slightly
    nextSettling = clamp(nextSettling - 0.05 * dtSeconds, 0.2, 0.65);
  } else if (!tube.isShaking) {
    // Gravity settling in stationary tube (~5s to settle fully)
    nextSettling = clamp(nextSettling + 0.18 * dtSeconds, 0, 1);
  }

  return {
    ...tube,
    temperatureC: nextTemp,
    heatTimeSeconds: nextHeatTime,
    hydrolysisProgress: nextHydrolysis,
    effectiveGlucose: effGlucose,
    effectiveFructose: effFructose,
    effectiveSucrose: effSucrose,
    effectiveStarch: effStarch,
    precipitateSettling: nextSettling,
    progress: p,
  };
}

function isNaohStronglyAlkaline(netAcid: number): boolean {
  return netAcid < -1.0;
}

/**
 * Pure renderer projection: computes strictly observable colors, layers, precipitates, mirror coating, and neutral text.
 * NEVER exposes specimen identities or functional group names.
 */
export function evaluateTubeVisuals(tube: BiomoleculeTubeState): BiomoleculeVisualOutput {
  const fillPercentage = tube.totalVolumeMl > 0 ? clamp(tube.totalVolumeMl * 12.5, 10, 92) : 0;
  const r = tube.reagents;
  const p = tube.progress;
  const netAcid = computeNetAcidity(r);
  const spec = BIOMOLECULE_SPECIMENS.find((s) => s.id === tube.sampleType);

  let liquidColor = "rgba(224, 242, 254, 0.22)";
  let liquidOpacity = 0.25;
  let lowerLayerColor: string | undefined;
  let lowerLayerOpacity: number | undefined;
  let lowerLayerRatio: number | undefined;
  let upperOilLayerColor: string | undefined;
  let upperOilLayerOpacity: number | undefined;
  let upperOilLayerRatio: number | undefined;
  let interfaceBand: BiomoleculeVisualOutput["interfaceBand"];

  let precipitateColor: string | undefined;
  let precipitateType: BiomoleculeVisualOutput["precipitateType"];
  let precipitateAmount = 0;

  let hasSilverMirror = false;
  let silverMirrorCoverage = 0;
  let silverMirrorPatchy = false;
  let hasEffervescence = false;
  let hasVapor = false;
  let hasDrySolid = false;
  let drySolidColor: string | undefined;

  const observations: string[] = [];
  const odours: string[] = [];

  if (tube.totalVolumeMl <= 0.01 && (r.khso4 || 0) <= 0) {
    return {
      fillPercentage: 0,
      liquidColor,
      liquidOpacity: 0.1,
      hasSilverMirror: false,
      silverMirrorCoverage: 0,
      hasEffervescence: false,
      hasVapor: false,
      hasDrySolid: false,
      observationText: tube.hasResidualTrace
        ? "Tube appears empty, with faint trace residue along the inner wall."
        : "Clean, empty glass test tube.",
      odourText: "No noticeable odour.",
    };
  }

  // Dry / solid-only cases (e.g., Ghee at room temp without water, or KHSO4 solid crystals)
  if (tube.aqueousVolumeMl <= 0.01 && tube.acidLayerVolumeMl <= 0.01) {
    if (spec?.id === "ghee" && tube.temperatureC < 42) {
      hasDrySolid = true;
      drySolidColor = "#fde047";
      liquidColor = "#fde047";
      liquidOpacity = 0.2;
      observations.push("Pale golden-cream semi-solid granular fat resting at the bottom of the tube.");
    } else if (tube.oilLayerVolumeMl > 0) {
      liquidColor = spec?.id === "mustard_oil" ? "#eab308" : "#fef08a";
      liquidOpacity = spec?.id === "mustard_oil" ? 0.78 : 0.7;
      observations.push(
        spec?.id === "ghee" && tube.temperatureC >= 42
          ? "Semi-solid fat has melted into a clear pale-yellow oily liquid."
          : "Translucent yellowish viscous oil in the tube."
      );
    }
    if ((r.khso4 || 0) > 0) {
      hasDrySolid = true;
      drySolidColor = "#f8fafc";
      observations.push("White crystalline solid particles present at the bottom.");
    }
  } else {
    // Base aqueous appearance
    if (tube.effectiveStarch > 0.01) {
      liquidColor = "#f1f5f9";
      liquidOpacity = 0.44;
      observations.push("Slightly opalescent, cloudy aqueous mixture.");
    } else if (tube.effectiveAlbumin > 0.01) {
      liquidColor = "#f8fafc";
      liquidOpacity = 0.36;
      observations.push("Slightly cloudy, translucent dispersion.");
    } else if (tube.effectiveCasein > 0.01) {
      liquidColor = "#f1f5f9";
      liquidOpacity = 0.48;
      observations.push("Faintly milky-translucent dispersion.");
    } else if (tube.sampleType) {
      liquidColor = "rgba(241, 245, 249, 0.2)";
      liquidOpacity = 0.22;
    }

    // Reagent intrinsic tints before major reaction
    if ((r.iodine || 0) > 0) {
      liquidColor = "#b45309";
      liquidOpacity = 0.55;
    }
    if ((r.fehlings_a || 0) > 0 && (r.fehlings_b || 0) <= 0) {
      liquidColor = "#3b82f6";
      liquidOpacity = 0.55;
      observations.push("Clear sky-blue liquid.");
    }
    if ((r.fehlings_a || 0) > 0 && (r.fehlings_b || 0) > 0) {
      liquidColor = "#1d4ed8";
      liquidOpacity = 0.72;
    }
    if ((r.benedicts || 0) > 0) {
      liquidColor = "#0284c7";
      liquidOpacity = 0.68;
    }
    if ((r.barfoeds || 0) > 0) {
      liquidColor = "#0369a1";
      liquidOpacity = 0.62;
    }
    if ((r.cuso4 || 0) > 0) {
      liquidColor = "#38bdf8";
      liquidOpacity = 0.45;
      if ((r.naoh || 0) > 0 && netAcid < -0.3 && tube.effectiveAlbumin + tube.effectiveCasein <= 0.01) {
        precipitateColor = "#60a5fa";
        precipitateType = "gelatinous";
        precipitateAmount = 0.55;
        observations.push("Pale sky-blue gelatinous precipitate suspended in blue liquid.");
      }
    }
    if ((r.molisch || 0) > 0 && p.molischRing <= 0.05 && p.molischDispersed <= 0.05) {
      liquidColor = "#fef3c7";
      liquidOpacity = 0.35;
    }
  }

  // Layering: dense H2SO4 lower layer & immiscible upper oil layer
  const totalVol = Math.max(0.1, tube.totalVolumeMl);
  if (tube.isLayered && tube.acidLayerVolumeMl > 0.05 && tube.aqueousVolumeMl > 0.05) {
    lowerLayerColor = "rgba(248, 250, 252, 0.38)";
    lowerLayerOpacity = 0.42;
    lowerLayerRatio = clamp(tube.acidLayerVolumeMl / totalVol, 0.12, 0.78);

    if (p.molischRing > 0.04) {
      interfaceBand = {
        positionFromBottomRatio: lowerLayerRatio,
        color: "#6b21a8",
        opacity: clamp(0.25 + p.molischRing * 0.75, 0.25, 0.98),
        thicknessPx: 3 + p.molischRing * 4,
      };
      observations.push(
        p.molischRing > 0.65
          ? "Two distinct liquid layers are visible; a sharp, deep reddish-violet ring has formed cleanly at the junction between the lower dense acid layer and the upper aqueous layer."
          : "Two distinct liquid layers are visible; a faint violet-purple ring is beginning to develop along the liquid interface."
      );
    } else {
      observations.push("Two distinct immiscible/density-separated liquid layers with a clear boundary interface.");
    }
  } else if (p.molischDispersed > 0.05) {
    liquidColor = "#581c87";
    liquidOpacity = clamp(0.35 + p.molischDispersed * 0.45, 0.35, 0.85);
    observations.push("Layers have mixed; a diffuse dark purplish-violet coloration is dispersed throughout the liquid.");
  }

  // Oil / fat immiscibility over aqueous phase
  if (tube.oilLayerVolumeMl > 0.05 && (tube.aqueousVolumeMl > 0.05 || tube.acidLayerVolumeMl > 0.05)) {
    upperOilLayerRatio = clamp(tube.oilLayerVolumeMl / totalVol, 0.12, 0.65);
    if (spec?.id === "mustard_oil") {
      upperOilLayerColor = "#eab308";
      upperOilLayerOpacity = 0.85;
    } else if (spec?.id === "ghee" && tube.temperatureC < 42) {
      upperOilLayerColor = "#fef08a";
      upperOilLayerOpacity = 0.92;
    } else {
      upperOilLayerColor = "#fef08a";
      upperOilLayerOpacity = 0.78;
    }
    observations.push(
      tube.precipitateSettling < 0.35
        ? "Turbid emulsion droplets dispersing briefly before separating back into two layers."
        : "Yellowish oily phase floats distinctly as a separate immiscible upper layer over the aqueous liquid."
    );
  }

  // Fehling's progressive visual
  if ((r.fehlings_a || 0) > 0 && (r.fehlings_b || 0) > 0) {
    if (p.fehling > 0.08) {
      const f = p.fehling;
      if (f < 0.38) {
        liquidColor = "#0284c7";
        liquidOpacity = 0.55;
        precipitateColor = "#f59e0b";
        precipitateType = "fine";
        precipitateAmount = 0.35;
        observations.push("Blue coloration fades slightly as fine yellow-orange particles begin forming.");
      } else {
        liquidColor = f > 0.78 ? "#cbd5e1" : "#38bdf8";
        liquidOpacity = f > 0.78 ? 0.35 : 0.45;
        precipitateColor = "#dc2626";
        precipitateType = "heavy";
        precipitateAmount = clamp(f, 0.45, 1.0);
        observations.push(
          tube.precipitateSettling < 0.45
            ? "Orange-red / brick-red solid particles are suspended throughout the liquid."
            : "Heavy brick-red solid precipitate has settled toward the bottom of the tube."
        );
      }
    } else if (netAcid > 0.3 && tube.temperatureC >= 70) {
      liquidColor = "#0284c7";
      liquidOpacity = 0.55;
      observations.push("Solution remains clear pale-blue/greenish-blue even on warming; no precipitate forms.");
    } else if (tube.temperatureC >= 70) {
      observations.push("Solution remains clear deep royal-blue upon heating; no precipitate observed.");
    } else {
      observations.push("Clear deep blue liquid at room temperature.");
    }
  }

  // Benedict's progressive concentration-dependent visual
  if ((r.benedicts || 0) > 0) {
    const b = p.benedict;
    if (b > 0.08) {
      if (b < 0.36) {
        liquidColor = "#16a34a";
        liquidOpacity = 0.7;
        precipitateColor = "#84cc16";
        precipitateType = "fine";
        precipitateAmount = 0.3;
        observations.push("Blue solution shifts to an emerald-green / yellow-green turbid suspension.");
      } else if (b < 0.68) {
        liquidColor = "#ca8a04";
        liquidOpacity = 0.65;
        precipitateColor = "#eab308";
        precipitateType = "dense";
        precipitateAmount = 0.6;
        observations.push(
          tube.precipitateSettling < 0.45
            ? "Yellow-orange precipitate particles suspended through a greenish-yellow liquid."
            : "Yellow-orange solid precipitate settled at the bottom of the tube."
        );
      } else {
        liquidColor = "#f97316";
        liquidOpacity = 0.55;
        precipitateColor = "#dc2626";
        precipitateType = "heavy";
        precipitateAmount = clamp(b, 0.7, 1.0);
        observations.push(
          tube.precipitateSettling < 0.45
            ? "Dense orange-red / brick-red particles suspended in the liquid."
            : "Dense orange-red / brick-red solid precipitate settled at the bottom."
        );
      }
    } else if (tube.temperatureC >= 70) {
      observations.push("Solution remains clear sky-blue on heating; no color shift or precipitate observed.");
    } else {
      observations.push("Clear sky-blue liquid at room temperature.");
    }
  }

  // Tollens' Test visual
  if ((r.tollens || 0) > 0) {
    if (p.agclTurbidity > 0.15) {
      precipitateColor = "#ffffff";
      precipitateType = "curdy";
      precipitateAmount = 0.65;
      liquidColor = "#f1f5f9";
      liquidOpacity = 0.45;
      observations.push("White curdy precipitate/turbidity forms in the solution; no metallic wall coating appears.");
    } else if (p.tollens > 0.08) {
      hasSilverMirror = true;
      silverMirrorCoverage = p.tollens;
      silverMirrorPatchy = p.tollens < 0.65 || tube.heatingSource === "burner";
      liquidColor = "#94a3b8";
      liquidOpacity = 0.28;
      observations.push(
        p.tollens >= 0.7
          ? "A shiny, reflective metallic silver mirror coating has deposited along the inner glass walls of the tube."
          : "A thin metallic silver-grey film is gradually depositing along the inner walls of the test tube."
      );
    } else if (tube.temperatureC >= 55) {
      observations.push("Liquid remains clear and colourless on warming; no silver mirror deposit observed.");
    } else {
      observations.push("Clear, colourless liquid.");
    }
  }

  // Barfoed's Test visual
  if ((r.barfoeds || 0) > 0) {
    if (p.barfoed > 0.1) {
      liquidColor = "#0284c7";
      liquidOpacity = 0.45;
      precipitateColor = "#b91c1c";
      precipitateType = "dense";
      precipitateAmount = p.barfoed;
      observations.push(
        tube.precipitateSettling < 0.45
          ? "Fine dark brick-red particles suspended in the pale blue liquid."
          : "A distinct dark red precipitate has formed and settled at the bottom of the tube."
      );
    } else if (tube.temperatureC >= 75) {
      observations.push("Clear blue solution remains unchanged during heating; no red precipitate visible.");
    } else {
      observations.push("Clear blue liquid at room temperature.");
    }
  }

  // Seliwanoff's Test visual (dissolved cherry-red coloration, NOT precipitate)
  if ((r.seliwanoffs || 0) > 0) {
    if (p.seliwanoff > 0.08) {
      if (p.seliwanoff < 0.42) {
        liquidColor = "#fb7185";
        liquidOpacity = 0.48;
        observations.push("Liquid gradually develops a pale, weak pinkish-red dissolved coloration.");
      } else {
        liquidColor = "#be123c";
        liquidOpacity = clamp(0.55 + p.seliwanoff * 0.35, 0.55, 0.92);
        observations.push("A rich, deep cherry-red dissolved coloration develops throughout the clear liquid.");
      }
    } else if (tube.temperatureC >= 75) {
      observations.push("Liquid remains nearly colourless / faint straw on warming.");
    } else {
      observations.push("Clear, very pale straw-coloured liquid.");
    }
  }

  // Iodine Test visual (Starch reversible thermal behavior)
  if ((r.iodine || 0) > 0) {
    const excessAlkali = netAcid < -1.5;
    if (tube.effectiveStarch > 0.01 && !excessAlkali) {
      const intensity = clamp(1 - p.starchHeatFade, 0, 1);
      if (intensity > 0.55) {
        liquidColor = "#1e1b4b";
        liquidOpacity = clamp(0.65 + intensity * 0.3, 0.65, 0.96);
        observations.push("An intense, deep blue-black coloration fills the aqueous liquid.");
      } else if (intensity > 0.15) {
        liquidColor = "#4338ca";
        liquidOpacity = 0.42;
        observations.push("Deep blue-black coloration is visibly fading / weakening as the tube warms.");
      } else {
        liquidColor = "rgba(254, 249, 195, 0.35)";
        liquidOpacity = 0.28;
        observations.push("The blue-black colour has disappeared in the hot liquid, leaving a pale straw solution.");
      }
    } else {
      liquidColor = excessAlkali ? "rgba(248, 250, 252, 0.25)" : "#b45309";
      liquidOpacity = excessAlkali ? 0.25 : 0.48;
      observations.push(
        excessAlkali
          ? "Yellow-brown iodine colour discharges in alkaline medium; no blue-black colour formed."
          : "Liquid retains only the amber / yellow-brown colour of the added reagent."
      );
    }
  }

  // Biuret Test visual
  if (p.biuret > 0.1) {
    const excessCu = (r.cuso4 || 0) > (r.naoh || 0) * 1.4;
    liquidColor = excessCu ? "#6d28d9" : "#7e22ce";
    liquidOpacity = clamp(0.55 + p.biuret * 0.3, 0.55, 0.88);
    if (excessCu) {
      precipitateColor = "#60a5fa";
      precipitateType = "gelatinous";
      precipitateAmount = 0.35;
      observations.push("A bluish-violet dissolved coloration appears alongside faint pale-blue turbidity from excess copper reagent.");
    } else {
      observations.push("A distinct, clear violet-purple dissolved coloration spreads uniformly through the liquid.");
    }
  }

  // Xanthoproteic Test visual (Yellow state -> Orange state)
  if ((r.conc_hno3 || 0) > 0 && tube.effectiveAlbumin + tube.effectiveCasein > 0.01) {
    if (p.xanthoOrange > 0.2) {
      liquidColor = "#ea580c";
      liquidOpacity = 0.82;
      precipitateColor = "#f97316";
      precipitateType = "flocculent";
      precipitateAmount = 0.65;
      observations.push("The yellow mixture and coagulated solid shift vividly into a deep orange coloration.");
    } else if (p.xanthoYellow > 0.15) {
      liquidColor = "#eab308";
      liquidOpacity = clamp(0.45 + p.xanthoYellow * 0.4, 0.45, 0.85);
      precipitateColor = "#facc15";
      precipitateType = "flocculent";
      precipitateAmount = 0.6;
      observations.push("Coagulated solid and liquid turn visibly bright yellow.");
    } else {
      precipitateColor = "#f8fafc";
      precipitateType = "curdy";
      precipitateAmount = 0.6;
      observations.push("A white coagulated precipitate forms immediately upon adding nitric acid.");
    }
  } else if (p.coagulation > 0.35 && tube.effectiveAlbumin + tube.effectiveCasein > 0.01) {
    precipitateColor = "#f8fafc";
    precipitateType = "flocculent";
    precipitateAmount = 0.5;
    observations.push("White coagulated / flocculent turbidity appears in the heated dispersion.");
  }

  // Ninhydrin Test visual (dissolved blue-violet)
  if ((r.ninhydrin || 0) > 0) {
    if (p.ninhydrin > 0.12) {
      liquidColor = "#4f46e5";
      liquidOpacity = clamp(0.45 + p.ninhydrin * 0.45, 0.45, 0.9);
      observations.push("A distinct, deep blue-violet dissolved coloration develops throughout the warmed solution.");
    } else if (tube.temperatureC >= 70) {
      observations.push("Liquid remains clear / faint yellowish on warming; no blue-violet coloration formed.");
    } else {
      observations.push("Clear colourless / very pale yellow liquid at room temperature.");
    }
  }

  // Virtual Acrolein Test sensory observation (Subtle vapor + irritating odour text only)
  if (p.acrolein > 0.25) {
    hasVapor = true;
    odours.push("A sharp, intensely irritating, pungent odour is noticed.");
    observations.push("Subtle faint vapour rises from the heated mixture.");
  } else if (tube.heatingSource !== "none" && tube.oilLayerVolumeMl > 0 && tube.temperatureC >= 75) {
    odours.push("Mild warm oily/fatty smell.");
  }

  if (tube.heatingSource !== "none" && tube.temperatureC >= 85 && tube.aqueousVolumeMl > 0.2) {
    hasEffervescence = true;
  }

  // If KhSO4 solid added with liquid, keep solid visible at bottom if not dissolved
  if ((r.khso4 || 0) > 0 && !precipitateColor) {
    precipitateColor = "#f8fafc";
    precipitateType = "crystalline";
    precipitateAmount = 0.35;
  }

  const finalObs =
    observations.length > 0
      ? observations.join(" ")
      : tube.lastActionNote || "Contents inside test tube appear clear and unchanged.";

  const finalOdour =
    odours.length > 0
      ? odours.join(" ")
      : spec?.odourNote || "No sharp or unusual odour noticed.";

  return {
    fillPercentage,
    liquidColor,
    liquidOpacity,
    lowerLayerColor,
    lowerLayerOpacity,
    lowerLayerRatio,
    upperOilLayerColor,
    upperOilLayerOpacity,
    upperOilLayerRatio,
    interfaceBand,
    precipitateColor,
    precipitateType,
    precipitateAmount,
    precipitateSettling: tube.precipitateSettling,
    hasSilverMirror,
    silverMirrorCoverage,
    silverMirrorPatchy,
    hasEffervescence,
    hasVapor,
    hasDrySolid,
    drySolidColor,
    observationText: finalObs,
    odourText: finalOdour,
  };
}
