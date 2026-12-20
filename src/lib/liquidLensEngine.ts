/**
 * Shared Optics & Spherometer Engine for Liquid Refractive Index Experiment
 * Physical axes in cm:
 *   x: horizontal left-right across bench (needle shaft lies along x, tip near 0)
 *   y: vertical height above plane mirror reflecting surface (mirror top = 0, upward = +y)
 *   z: horizontal front-back perpendicular to needle shaft (lens center = 0)
 */

export interface LiquidLensSpecimen {
  nGlass: number; // ~1.49 - 1.53
  radiusCurvatureCm: number; // Symmetric biconvex radius R (~12.0 - 17.0 cm)
  nLiquid: number; // Hidden liquid refractive index (~1.33 - 1.40)
  apertureRadiusCm: number; // ~2.6 cm (5.2 cm diameter lens)
  edgeThicknessCm: number; // ~0.16 cm glass rim thickness
  centerThicknessCm: number; // 2*(R - sqrt(R^2 - rAp^2)) + edgeThicknessCm
  dryFocalLengthCm: number; // Calculated from 1/f = 2(nGlass - 1)/R
  liquidFocalLengthCm: number; // Signed plano-concave f_liq = -R/(nLiquid - 1)
  combinedFocalLengthCm: number; // Calculated from 1/F = 1/f + 1/f_liquid
  spherometerLegSpacingCm: number; // l (~2.7 - 3.3 cm)
  spherometerZeroErrorMm: number; // Hidden small zero offset (-0.03 .. +0.03 mm)
  spherometerSagittaMm: number; // True h = (R - sqrt(R^2 - l^2/3)) * 10
}

export interface LiquidApparatusState {
  mirrorMounted: boolean;
  lensMounted: boolean;
  standMounted: boolean;
  /** Number of drops added beneath the lens (0 = dry, 1..5 = partial puddle, >= 6 = full contact meniscus) */
  liquidDrops: number;
  /** Vertical needle tip height above mirror top surface (cm) */
  needleHeightCm: number;
  /** Lateral X alignment of needle tip relative to lens center (cm, 0 = centered over optical center) */
  needleTipXCm: number;
  /** Transverse Z alignment of needle tip relative to lens center (cm, 0 = centered) */
  needleTipZCm: number;
  clampLocked: boolean;
}

export interface DoublePassImageResult {
  hasReflectedImage: boolean;
  reason?: "no_mirror" | "near_collimated" | "partial_liquid_aberration";
  isPlaneMirrorOnly: boolean;
  isPartialLiquid: boolean;
  liquidFillFraction: number;
  effectivePlaneHeightCm: number;
  effectiveFocalLengthCm: number | null;
  sObjectCm: number;
  sImageCm: number | null;
  imageHeightCm: number | null;
  imageTipXCm: number;
  imageTipZCm: number;
  magnification: number;
  blurAmount: number; // Optical blur due to partial puddle or extreme near-collimated beam
}

export interface NeedleSighting2D {
  tipScreenX: number;
  tipScreenY: number;
  shaftEndScreenX: number;
  shaftEndScreenY: number;
  depthCm: number;
}

export interface LiquidSightingProjection {
  eyePos: { x: number; y: number; z: number };
  lensApertureScreen: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    depthCm: number;
  } | null;
  physicalNeedle: NeedleSighting2D | null;
  reflectedImageNeedle: (NeedleSighting2D & { magnification: number; blurAmount: number; isVirtual: boolean }) | null;
  imageResult: DoublePassImageResult;
}

/**
 * Create a physically self-consistent specimen where dry f, wet F, center thickness,
 * and spherometer sagitta h all derive from the exact same R, nGlass, nLiquid, and l.
 */
export function buildLiquidLensSpecimen(params: {
  nGlass: number;
  radiusCurvatureCm: number;
  nLiquid: number;
  spherometerLegSpacingCm: number;
  spherometerZeroErrorMm?: number;
  apertureRadiusCm?: number;
  edgeThicknessCm?: number;
}): LiquidLensSpecimen {
  const {
    nGlass,
    radiusCurvatureCm: R,
    nLiquid,
    spherometerLegSpacingCm: l,
    spherometerZeroErrorMm = 0,
    apertureRadiusCm = 2.6,
    edgeThicknessCm = 0.16,
  } = params;

  const lensSagittaCm = R - Math.sqrt(Math.max(0.01, R * R - apertureRadiusCm * apertureRadiusCm));
  const centerThicknessCm = Number((2 * lensSagittaCm + edgeThicknessCm).toFixed(4));

  // Symmetric thin biconvex lens-maker equation: 1/f = 2(n_g - 1)/R
  const dryFocalLengthCm = R / (2 * (nGlass - 1));
  // Plano-concave liquid lens: 1/f_liq = -(n_l - 1)/R
  const liquidFocalLengthCm = -R / (nLiquid - 1);
  // Combined effective focal length: 1/F = 1/f + 1/f_liq
  const invCombined = 1 / dryFocalLengthCm + 1 / liquidFocalLengthCm;
  const combinedFocalLengthCm = 1 / invCombined;

  // Spherometer exact sagitta h = R - sqrt(R^2 - l^2 / 3) converted to mm
  const spherometerSagittaCm = R - Math.sqrt(Math.max(0.01, R * R - (l * l) / 3));
  const spherometerSagittaMm = spherometerSagittaCm * 10;

  return {
    nGlass,
    radiusCurvatureCm: R,
    nLiquid,
    apertureRadiusCm,
    edgeThicknessCm,
    centerThicknessCm,
    dryFocalLengthCm,
    liquidFocalLengthCm,
    combinedFocalLengthCm,
    spherometerLegSpacingCm: l,
    spherometerZeroErrorMm,
    spherometerSagittaMm,
  };
}

export function createSeededLiquidSpecimen(sessionSeed: number): LiquidLensSpecimen {
  const pseudo = (n: number) => {
    const x = Math.sin(sessionSeed * 7919 + n) * 10000;
    return x - Math.floor(x);
  };

  const nGlass = Number((1.495 + pseudo(1) * 0.035).toFixed(3)); // 1.495 - 1.530
  const R = Number((12.0 + pseudo(2) * 4.5).toFixed(2)); // 12.0 - 16.5 cm
  const nLiquid = Number((1.33 + pseudo(3) * 0.07).toFixed(4)); // 1.33 - 1.40
  const l = Number((2.75 + pseudo(4) * 0.55).toFixed(2)); // 2.75 - 3.30 cm
  const zeroErr =
    pseudo(5) > 0.45 ? Number(((pseudo(6) > 0.5 ? 1 : -1) * (0.01 + Math.floor(pseudo(7) * 3) * 0.01)).toFixed(2)) : 0;

  return buildLiquidLensSpecimen({
    nGlass,
    radiusCurvatureCm: R,
    nLiquid,
    spherometerLegSpacingCm: l,
    spherometerZeroErrorMm: zeroErr,
  });
}

export const FULL_LIQUID_DROPS = 6;

/**
 * Unfolded double-pass optical solver for needle + convex lens + (optional liquid) + plane mirror.
 */
export function solveDoublePassLiquidOptics(
  specimen: LiquidLensSpecimen,
  state: LiquidApparatusState
): DoublePassImageResult {
  const fillFraction = Math.min(1, Math.max(0, state.liquidDrops / FULL_LIQUID_DROPS));
  const isPartial = fillFraction > 0 && fillFraction < 0.999;

  if (!state.mirrorMounted || !state.standMounted) {
    return {
      hasReflectedImage: false,
      reason: "no_mirror",
      isPlaneMirrorOnly: false,
      isPartialLiquid: isPartial,
      liquidFillFraction: fillFraction,
      effectivePlaneHeightCm: specimen.centerThicknessCm / 2,
      effectiveFocalLengthCm: null,
      sObjectCm: state.needleHeightCm,
      sImageCm: null,
      imageHeightCm: null,
      imageTipXCm: state.needleTipXCm,
      imageTipZCm: state.needleTipZCm,
      magnification: 1,
      blurAmount: 0,
    };
  }

  // Only plane mirror (no convex lens placed on it): virtual upright image at equal distance below mirror (y = -needleHeight)
  if (!state.lensMounted) {
    const sObj = Math.max(0.2, state.needleHeightCm);
    return {
      hasReflectedImage: true,
      isPlaneMirrorOnly: true,
      isPartialLiquid: false,
      liquidFillFraction: fillFraction,
      effectivePlaneHeightCm: 0,
      effectiveFocalLengthCm: null,
      sObjectCm: sObj,
      sImageCm: -sObj,
      imageHeightCm: -sObj,
      imageTipXCm: state.needleTipXCm,
      imageTipZCm: state.needleTipZCm,
      magnification: 1,
      blurAmount: 0.2,
    };
  }

  const effectivePlaneHeightCm = specimen.centerThicknessCm / 2;
  const sObjectCm = Math.max(0.2, state.needleHeightCm - effectivePlaneHeightCm);

  // When liquid only partially fills the gap, effective power blends smoothly while introducing severe puddle blur
  const invF =
    fillFraction <= 0
      ? 1 / specimen.dryFocalLengthCm
      : fillFraction >= 0.999
      ? 1 / specimen.combinedFocalLengthCm
      : (1 - fillFraction * 0.8) / specimen.dryFocalLengthCm +
        (fillFraction * 0.8) / specimen.combinedFocalLengthCm;

  const fEff = 1 / invF;
  const denom = 2 * sObjectCm - fEff;

  if (Math.abs(denom) < 0.08) {
    // Near half-focal collimated threshold: rays reflect nearly parallel, producing defocused blur across aperture
    return {
      hasReflectedImage: true,
      reason: "near_collimated",
      isPlaneMirrorOnly: false,
      isPartialLiquid: isPartial,
      liquidFillFraction: fillFraction,
      effectivePlaneHeightCm,
      effectiveFocalLengthCm: fEff,
      sObjectCm,
      sImageCm: null,
      imageHeightCm: null,
      imageTipXCm: state.needleTipXCm,
      imageTipZCm: state.needleTipZCm,
      magnification: 15,
      blurAmount: 8.5,
    };
  }

  const sImageCm = (fEff * sObjectCm) / denom;
  const magnification = -sImageCm / sObjectCm;
  const imageHeightCm = effectivePlaneHeightCm + sImageCm;
  const imageTipXCm = magnification * state.needleTipXCm;
  const imageTipZCm = magnification * state.needleTipZCm;

  let blurAmount = 0.35; // Slight realistic aerial optical edge softness
  if (isPartial) {
    // Incomplete meniscus produces prominent spherical/puddle blur
    blurAmount = 3.2 + Math.sin(fillFraction * Math.PI) * 2.5;
  } else if (Math.abs(magnification) > 8) {
    blurAmount = 3.5;
  }

  return {
    hasReflectedImage: true,
    reason: isPartial ? "partial_liquid_aberration" : undefined,
    isPlaneMirrorOnly: false,
    isPartialLiquid: isPartial,
    liquidFillFraction: fillFraction,
    effectivePlaneHeightCm,
    effectiveFocalLengthCm: fEff,
    sObjectCm,
    sImageCm,
    imageHeightCm,
    imageTipXCm,
    imageTipZCm,
    magnification,
    blurAmount,
  };
}

/**
 * Overhead angled perspective projection for checking horizontal needle tip coincidence & parallax.
 * Observer looks downward from above the apparatus (`eyeY` above needle) and shifts laterally across
 * `eyeShiftZCm` (perpendicular to the horizontal needle shaft) + optional `eyeShiftXCm`.
 */
export function solveLiquidSightingProjection(
  specimen: LiquidLensSpecimen,
  state: LiquidApparatusState,
  eyeShiftZCm: number,
  eyeShiftXCm = 0
): LiquidSightingProjection {
  const imageResult = solveDoublePassLiquidOptics(specimen, state);

  // Place observer comfortably above both dry and wet focal planes (~56 cm above mirror surface)
  // Looking nearly straight down with slight front angle so both shafts & lens edge are visible clearly
  const eyePos = {
    x: eyeShiftXCm,
    y: Math.max(56.0, state.needleHeightCm + 22.0),
    z: eyeShiftZCm + 2.5,
  };

  // Helper projecting 3D point (px, py, pz) relative to observer eye looking downward along -Y
  const projectOverhead = (px: number, py: number, pz: number) => {
    const depth = Math.max(2.0, eyePos.y - py);
    return {
      sx: (px - eyePos.x) / depth,
      sy: (pz - eyePos.z) / depth,
      depthCm: depth,
    };
  };

  // Circular lens / mirror aperture projection
  const apertureY = state.lensMounted ? imageResult.effectivePlaneHeightCm : 0;
  const apertureRadius = state.lensMounted ? specimen.apertureRadiusCm : 3.2;
  const apCenter = state.mirrorMounted ? projectOverhead(0, apertureY, 0) : null;
  const lensApertureScreen = apCenter
    ? {
        cx: apCenter.sx,
        cy: apCenter.sy,
        rx: apertureRadius / apCenter.depthCm,
        ry: apertureRadius / apCenter.depthCm,
        depthCm: apCenter.depthCm,
      }
    : null;

  const shaftLengthCm = 8.5;

  // Physical needle (horizontal shaft extending left from tip at x = needleTipXCm -> -shaftLengthCm)
  let physicalNeedle: NeedleSighting2D | null = null;
  if (state.standMounted) {
    const pTip = projectOverhead(state.needleTipXCm, state.needleHeightCm, state.needleTipZCm);
    const pTail = projectOverhead(
      state.needleTipXCm - shaftLengthCm,
      state.needleHeightCm,
      state.needleTipZCm
    );
    physicalNeedle = {
      tipScreenX: pTip.sx,
      tipScreenY: pTip.sy,
      shaftEndScreenX: pTail.sx,
      shaftEndScreenY: pTail.sy,
      depthCm: pTip.depthCm,
    };
  }

  // Reflected optical image needle
  let reflectedImageNeedle: LiquidSightingProjection["reflectedImageNeedle"] = null;
  if (
    imageResult.hasReflectedImage &&
    imageResult.imageHeightCm !== null &&
    imageResult.reason !== "near_collimated" &&
    eyePos.y - imageResult.imageHeightCm > 3.5 &&
    Math.abs(imageResult.magnification) < 12
  ) {
    const imgTailX = imageResult.magnification * (state.needleTipXCm - shaftLengthCm);
    const imgTailZ = imageResult.magnification * state.needleTipZCm;
    const iTip = projectOverhead(
      imageResult.imageTipXCm,
      imageResult.imageHeightCm,
      imageResult.imageTipZCm
    );
    const iTail = projectOverhead(imgTailX, imageResult.imageHeightCm, imgTailZ);

    reflectedImageNeedle = {
      tipScreenX: iTip.sx,
      tipScreenY: iTip.sy,
      shaftEndScreenX: iTail.sx,
      shaftEndScreenY: iTail.sy,
      depthCm: iTip.depthCm,
      magnification: imageResult.magnification,
      blurAmount: imageResult.blurAmount,
      isVirtual: (imageResult.sImageCm ?? 0) < 0,
    };
  }

  return {
    eyePos,
    lensApertureScreen,
    physicalNeedle,
    reflectedImageNeedle,
    imageResult,
  };
}

/**
 * Spherometer contact kinematics:
 * `screwReadingMm` is the combined scale reading shown by pitch + circular scale.
 * Contact stop occurs at `zeroErrorMm` on the plane slab and `zeroErrorMm + sagittaMm` on the lens.
 */
export function evaluateSpherometerContact(
  specimen: LiquidLensSpecimen,
  surface: "slab" | "lens",
  screwReadingMm: number
): {
  stopHeightMm: number;
  tipGapMm: number; // > 0 when screw tip is above surface; 0 when resting/contacting
  legsLiftMm: number; // > 0 if placed on surface while screw tip protrudes lower than stopHeightMm
  inContact: boolean;
} {
  const stopHeightMm =
    surface === "slab"
      ? specimen.spherometerZeroErrorMm
      : specimen.spherometerZeroErrorMm + specimen.spherometerSagittaMm;

  const diff = screwReadingMm - stopHeightMm;
  if (Math.abs(diff) <= 0.005) {
    return { stopHeightMm, tipGapMm: 0, legsLiftMm: 0, inContact: true };
  }
  if (diff > 0) {
    return { stopHeightMm, tipGapMm: diff, legsLiftMm: 0, inContact: false };
  }
  return { stopHeightMm, tipGapMm: 0, legsLiftMm: -diff, inContact: true };
}
