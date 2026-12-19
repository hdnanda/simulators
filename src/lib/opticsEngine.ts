/**
 * Shared Geometrical Optics & 3D Parallax Projection Engine
 * Supports single & multi-element lens/mirror benches with Cartesian sign conventions,
 * finite aperture projection, virtual/real image classification, and observer eye-shift parallax.
 */

export const BENCH_LENGTH_CM = 150;
export const OPTICAL_AXIS_HEIGHT_CM = 18.0;
export const DEFAULT_APERTURE_RADIUS_CM = 3.2;
export const STAND_BASE_HALF_WIDTH_CM = 1.75; // 3.5 cm physical saddle base length on rail

export type BenchComponentRole =
  | "object"
  | "image_ref"
  | "convex_lens"
  | "concave_lens"
  | "concave_mirror"
  | "convex_mirror"
  | "screen";

export type BenchComponentKind = "needle" | "lens" | "mirror" | "screen";
export type ViewingSide = "right" | "left";

export interface BenchStand {
  id: string;
  role: BenchComponentRole;
  kind: BenchComponentKind;
  label: string; // Engraved identifier ("O", "I", "L", "L1", "L2", "M")
  z: number; // Longitudinal rail coordinate in cm [2 .. BENCH_LENGTH_CM - 2]
  x: number; // Lateral transverse offset in cm [-2.0 .. +2.0]
  tipY: number; // Vertical height in cm (needle tip OR optical element center)
  shaftBottomY: number; // Collar base height in cm for needle length calculation
  mounted: boolean;
  locked: boolean;
  /** Signed Cartesian focal length in cm:
   * Lens: > 0 convex, < 0 concave
   * Mirror: < 0 concave, > 0 convex
   */
  focalLengthCm?: number;
  apertureRadiusCm?: number;
  facing?: "+z" | "-z"; // Reflective face direction for mirrors
  hasBrassCollar?: boolean;
}

export interface OpticalTraceStep {
  elementId: string;
  zElement: number;
  u: number;
  v: number;
  mStep: number;
  zImage: number;
  dirAfter: 1 | -1;
}

export interface FormedOpticalImage {
  valid: boolean;
  reason?: "no_object" | "no_optics" | "wrong_side" | "blocked_by_mirror_back" | "near_focal_or_unfocused";
  z: number;
  xTip: number;
  yTip: number;
  xBase: number;
  yBase: number;
  magnification: number; // Total cumulative transverse magnification
  isReal: boolean;
  isVirtual: boolean;
  isInverted: boolean;
  finalDir: 1 | -1;
  exitElement: BenchStand | null;
  steps: OpticalTraceStep[];
}

export interface ProjectedPoint {
  sx: number; // Normalized perspective slope horizontal (+ = right on screen)
  sy: number; // Normalized perspective slope vertical (+ = up on screen)
  depthCm: number; // Distance along viewing axis from eye (> 0 means in front of eye)
}

export interface ObserverProjection {
  eyeZ: number;
  eyeXWorld: number;
  eyeYWorld: number;
  viewFwd: 1 | -1;
  rightSign: 1 | -1;
  apertureScreen: {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    depthCm: number;
    element: BenchStand;
  } | null;
  imageState: FormedOpticalImage;
  projectedImage: {
    tip: ProjectedPoint;
    base: ProjectedPoint;
    isFocusedInFrontOfEye: boolean;
    blurAmount: number;
  } | null;
  projectedNeedles: {
    stand: BenchStand;
    tip: ProjectedPoint;
    base: ProjectedPoint;
  }[];
  projectedOtherStands: {
    stand: BenchStand;
    center: ProjectedPoint;
    radiusSx: number;
  }[];
}

/**
 * Trace light sequentially from point object (x0, y0, z0) starting in direction `initDir`,
 * colliding monotonically with mounted optical elements along the current ray direction.
 */
function traceBeamFromObject(
  stands: BenchStand[],
  obj: BenchStand,
  initDir: 1 | -1
): FormedOpticalImage {
  const mountedOptics = stands
    .filter((s) => s.mounted && (s.kind === "lens" || s.kind === "mirror"))
    .sort((a, b) => a.z - b.z);

  if (mountedOptics.length === 0) {
    return {
      valid: false,
      reason: "no_optics",
      z: obj.z,
      xTip: obj.x,
      yTip: obj.tipY,
      xBase: obj.x,
      yBase: obj.shaftBottomY,
      magnification: 1,
      isReal: false,
      isVirtual: false,
      isInverted: false,
      finalDir: initDir,
      exitElement: null,
      steps: [],
    };
  }

  let zCur = obj.z;
  let xTipCur = obj.x;
  let yTipCur = obj.tipY;
  let xBaseCur = obj.x;
  let yBaseCur = obj.shaftBottomY;
  let dir: 1 | -1 = initDir;
  let surfaceZ = obj.z; // Current wave physical plane where next collision must lie strictly downstream
  let mCum = 1;
  let nearFocal = false;
  let lastElement: BenchStand | null = null;
  const steps: OpticalTraceStep[] = [];

  const MAX_INTERACTIONS = 6;
  for (let step = 0; step < MAX_INTERACTIONS; step++) {
    let nextEl: BenchStand | undefined;
    if (dir === 1) {
      nextEl = mountedOptics.find((el) => el.z > surfaceZ + 1e-4);
    } else {
      for (let i = mountedOptics.length - 1; i >= 0; i--) {
        if (mountedOptics[i].z < surfaceZ - 1e-4) {
          nextEl = mountedOptics[i];
          break;
        }
      }
    }

    if (!nextEl) break;

    const f = nextEl.focalLengthCm ?? 20;
    const axisY = nextEl.tipY;
    const axisX = nextEl.x;
    const u = (zCur - nextEl.z) * dir;

    if (nextEl.kind === "mirror") {
      // Check whether incident ray strikes reflective face or opaque back housing
      const requiredFacing = dir === 1 ? "-z" : "+z";
      const actualFacing = nextEl.facing ?? "-z";
      if (actualFacing !== requiredFacing) {
        return {
          valid: false,
          reason: "blocked_by_mirror_back",
          z: nextEl.z,
          xTip: axisX,
          yTip: axisY,
          xBase: axisX,
          yBase: axisY,
          magnification: mCum,
          isReal: false,
          isVirtual: false,
          isInverted: mCum < 0,
          finalDir: dir,
          exitElement: nextEl,
          steps,
        };
      }

      let v: number;
      let mStep: number;
      if (Math.abs(u) < 0.02) {
        v = 0;
        mStep = 1;
      } else {
        const invV = 1 / f - 1 / u;
        if (Math.abs(invV) < 1e-4) {
          nearFocal = true;
          v = (invV >= 0 ? 1 : -1) * 10000;
          mStep = -v / u;
        } else {
          v = 1 / invV;
          mStep = -v / u;
        }
      }

      const zNext = nextEl.z + v * dir;
      const dirAfter: 1 | -1 = dir === 1 ? -1 : 1;

      xTipCur = axisX + mStep * (xTipCur - axisX);
      yTipCur = axisY + mStep * (yTipCur - axisY);
      xBaseCur = axisX + mStep * (xBaseCur - axisX);
      yBaseCur = axisY + mStep * (yBaseCur - axisY);
      mCum *= mStep;
      zCur = zNext;
      surfaceZ = nextEl.z;
      dir = dirAfter;
      lastElement = nextEl;
      steps.push({ elementId: nextEl.id, zElement: nextEl.z, u, v, mStep, zImage: zNext, dirAfter });
    } else {
      // Thin lens: 1/f = 1/v - 1/u  =>  1/v = 1/f + 1/u
      let v: number;
      let mStep: number;
      if (Math.abs(u) < 0.02) {
        v = 0;
        mStep = 1;
      } else {
        const invV = 1 / f + 1 / u;
        if (Math.abs(invV) < 1e-4) {
          nearFocal = true;
          v = (invV >= 0 ? 1 : -1) * 10000;
          mStep = v / u;
        } else {
          v = 1 / invV;
          mStep = v / u;
        }
      }

      const zNext = nextEl.z + v * dir;
      xTipCur = axisX + mStep * (xTipCur - axisX);
      yTipCur = axisY + mStep * (yTipCur - axisY);
      xBaseCur = axisX + mStep * (xBaseCur - axisX);
      yBaseCur = axisY + mStep * (yBaseCur - axisY);
      mCum *= mStep;
      zCur = zNext;
      surfaceZ = nextEl.z;
      lastElement = nextEl;
      steps.push({ elementId: nextEl.id, zElement: nextEl.z, u, v, mStep, zImage: zNext, dirAfter: dir });
    }
  }

  if (!lastElement || steps.length === 0) {
    return {
      valid: false,
      reason: "no_optics",
      z: zCur,
      xTip: xTipCur,
      yTip: yTipCur,
      xBase: xBaseCur,
      yBase: yBaseCur,
      magnification: 1,
      isReal: false,
      isVirtual: false,
      isInverted: false,
      finalDir: dir,
      exitElement: null,
      steps,
    };
  }

  // Real image sits downstream of last optical element along finalDir
  const downstreamDist = (zCur - lastElement.z) * dir;
  const isReal = !nearFocal && downstreamDist >= 0;
  const isVirtual = !nearFocal && downstreamDist < 0;

  return {
    valid: true,
    reason: nearFocal ? "near_focal_or_unfocused" : undefined,
    z: zCur,
    xTip: xTipCur,
    yTip: yTipCur,
    xBase: xBaseCur,
    yBase: yBaseCur,
    magnification: mCum,
    isReal,
    isVirtual,
    isInverted: mCum < 0,
    finalDir: dir,
    exitElement: lastElement,
    steps,
  };
}

/**
 * Project a 3D world point (x, y, z) into perspective slope coordinates from observer eye.
 */
export function projectPoint(
  px: number,
  py: number,
  pz: number,
  eyeXWorld: number,
  eyeYWorld: number,
  eyeZ: number,
  viewFwd: 1 | -1,
  rightSign: 1 | -1
): ProjectedPoint {
  const depthCm = (pz - eyeZ) * viewFwd;
  const safeDepth = depthCm > 2 ? depthCm : 2;
  const sx = ((px - eyeXWorld) * rightSign) / safeDepth;
  const sy = (py - eyeYWorld) / safeDepth;
  return { sx, sy, depthCm };
}

/**
 * Full observer computation used by both the Optical Bench UI and standalone verification tests.
 */
export function solveOpticsForObserver(
  stands: BenchStand[],
  viewingSide: ViewingSide,
  eyeHorizontalOffsetCm: number,
  eyeVerticalOffsetCm = 0,
  benchLengthCm = BENCH_LENGTH_CM
): ObserverProjection {
  const eyeZ = viewingSide === "right" ? benchLengthCm + 28 : -28;
  const viewFwd: 1 | -1 = viewingSide === "right" ? -1 : 1;
  // Screen-right in world X: looking -z puts +x on screen right; looking +z puts -x on screen right
  const rightSign: 1 | -1 = viewFwd > 0 ? -1 : 1;
  const eyeXWorld = rightSign * eyeHorizontalOffsetCm;
  const eyeYWorld = OPTICAL_AXIS_HEIGHT_CM + eyeVerticalOffsetCm;

  const objNeedle = stands.find((s) => s.role === "object" && s.mounted);

  // Physical needles standing on bench (in front of observer eye)
  const visibleNeedles = stands
    .filter((s) => s.mounted && s.kind === "needle" && (s.z - eyeZ) * viewFwd > 4)
    .map((stand) => ({
      stand,
      tip: projectPoint(
        stand.x,
        stand.tipY,
        stand.z,
        eyeXWorld,
        eyeYWorld,
        eyeZ,
        viewFwd,
        rightSign
      ),
      base: projectPoint(
        stand.x,
        stand.shaftBottomY,
        stand.z,
        eyeXWorld,
        eyeYWorld,
        eyeZ,
        viewFwd,
        rightSign
      ),
    }))
    // Painter's order: farthest from eye first, closest last
    .sort((a, b) => b.tip.depthCm - a.tip.depthCm);

  // Mounted optical elements sorted along line of sight for aperture framing
  const opticsAlongView = stands
    .filter((s) => s.mounted && (s.kind === "lens" || s.kind === "mirror") && (s.z - eyeZ) * viewFwd > 6)
    .map((s) => {
      const c = projectPoint(s.x, s.tipY, s.z, eyeXWorld, eyeYWorld, eyeZ, viewFwd, rightSign);
      const r = s.apertureRadiusCm ?? DEFAULT_APERTURE_RADIUS_CM;
      return {
        stand: s,
        center: c,
        radiusSx: r / Math.max(c.depthCm, 6),
      };
    })
    .sort((a, b) => a.center.depthCm - b.center.depthCm);

  const primaryOptic = opticsAlongView[0] ?? null;

  const apertureScreen = primaryOptic
    ? {
        cx: primaryOptic.center.sx,
        cy: primaryOptic.center.sy,
        rx: primaryOptic.radiusSx,
        ry: primaryOptic.radiusSx,
        depthCm: primaryOptic.center.depthCm,
        element: primaryOptic.stand,
      }
    : null;

  if (!objNeedle) {
    return {
      eyeZ,
      eyeXWorld,
      eyeYWorld,
      viewFwd,
      rightSign,
      apertureScreen,
      imageState: {
        valid: false,
        reason: "no_object",
        z: 0,
        xTip: 0,
        yTip: OPTICAL_AXIS_HEIGHT_CM,
        xBase: 0,
        yBase: OPTICAL_AXIS_HEIGHT_CM,
        magnification: 1,
        isReal: false,
        isVirtual: false,
        isInverted: false,
        finalDir: viewFwd,
        exitElement: null,
        steps: [],
      },
      projectedImage: null,
      projectedNeedles: visibleNeedles,
      projectedOtherStands: opticsAlongView,
    };
  }

  // Trace both initial ray propagation directions (+1 and -1) and choose the one entering the observer side
  const tracePos = traceBeamFromObject(stands, objNeedle, 1);
  const traceNeg = traceBeamFromObject(stands, objNeedle, -1);

  const expectedBeamDir: 1 | -1 = viewFwd === -1 ? 1 : -1;

  let chosen: FormedOpticalImage;
  if (tracePos.valid && tracePos.finalDir === expectedBeamDir) {
    chosen = tracePos;
  } else if (traceNeg.valid && traceNeg.finalDir === expectedBeamDir) {
    chosen = traceNeg;
  } else if (tracePos.reason === "blocked_by_mirror_back" || traceNeg.reason === "blocked_by_mirror_back") {
    chosen =
      tracePos.reason === "blocked_by_mirror_back" ? tracePos : traceNeg;
  } else {
    // Either no optical element lies between object and eye on this side, or beam exits away from observer
    const fallbackReason =
      tracePos.steps.length === 0 && traceNeg.steps.length === 0
        ? "no_optics"
        : "wrong_side";
    chosen = {
      ...(tracePos.steps.length >= traceNeg.steps.length ? tracePos : traceNeg),
      valid: false,
      reason: fallbackReason,
    };
  }

  // Also ensure the chosen beam's exit element is actually on the bench facing the observer
  if (chosen.valid && chosen.exitElement) {
    const elDepth = (chosen.exitElement.z - eyeZ) * viewFwd;
    if (elDepth <= 4) {
      chosen = { ...chosen, valid: false, reason: "wrong_side" };
    }
  }

  let projectedImage: ObserverProjection["projectedImage"] = null;
  if (chosen.valid && chosen.exitElement) {
    const tipProj = projectPoint(
      chosen.xTip,
      chosen.yTip,
      chosen.z,
      eyeXWorld,
      eyeYWorld,
      eyeZ,
      viewFwd,
      rightSign
    );
    const baseProj = projectPoint(
      chosen.xBase,
      chosen.yBase,
      chosen.z,
      eyeXWorld,
      eyeYWorld,
      eyeZ,
      viewFwd,
      rightSign
    );

    const exitDepth = (chosen.exitElement.z - eyeZ) * viewFwd;
    const minFocusCm = 8.0;
    const isNearFocal = chosen.reason === "near_focal_or_unfocused";
    const isPastEye = tipProj.depthCm < minFocusCm;
    const isRealOrVirtualVisible = !isNearFocal && !isPastEye && Math.abs(chosen.magnification) < 18;

    let blurAmount = 0.35; // Slight realistic aerial optical edge softness even in sharp focus
    if (!isRealOrVirtualVisible) {
      blurAmount = 8.0;
    } else if (tipProj.depthCm < 16) {
      blurAmount = 0.35 + ((16 - tipProj.depthCm) / 8) * 1.4;
    }

    projectedImage = {
      tip: tipProj,
      base: baseProj,
      isFocusedInFrontOfEye: isRealOrVirtualVisible && exitDepth > 6,
      blurAmount,
    };
  }

  return {
    eyeZ,
    eyeXWorld,
    eyeYWorld,
    viewFwd,
    rightSign,
    apertureScreen,
    imageState: chosen,
    projectedImage,
    projectedNeedles: visibleNeedles,
    projectedOtherStands: opticsAlongView,
  };
}

/**
 * Clamp candidate stand rail position z without colliding through neighboring mounted stands.
 */
export function clampStandRailPosition(
  targetId: string,
  desiredZ: number,
  stands: BenchStand[],
  benchLengthCm = BENCH_LENGTH_CM,
  minClearanceCm = STAND_BASE_HALF_WIDTH_CM * 2
): number {
  const minEdge = 2.0;
  const maxEdge = benchLengthCm - 2.0;
  let z = Math.max(minEdge, Math.min(maxEdge, desiredZ));

  const target = stands.find((s) => s.id === targetId);
  if (!target || !target.mounted) return Number(z.toFixed(2));

  const others = stands
    .filter((s) => s.id !== targetId && s.mounted)
    .sort((a, b) => a.z - b.z);

  const curZ = target.z;
  // Prevent jumping over another mounted stand when sliding smoothly along the rail
  for (const other of others) {
    if (curZ < other.z) {
      const limitRight = other.z - minClearanceCm;
      if (z > limitRight) z = Math.min(z, limitRight);
    } else {
      const limitLeft = other.z + minClearanceCm;
      if (z < limitLeft) z = Math.max(z, limitLeft);
    }
  }

  z = Math.max(minEdge, Math.min(maxEdge, z));
  return Number(z.toFixed(2));
}

export interface DistantWindowScreenProjection {
  windowOn: boolean;
  screenMounted: boolean;
  lit: boolean; // True when optical beam reaches the mounted screen
  hasRealFocus: boolean; // True when rays converge to a real focus downstream of exit element
  isFocusedSpotNear: boolean; // True when screen is on the converging/diverging side of a focusing element
  zFocus: number | null; // Internal focal plane coordinate along rail (for geometry/testing only; never shown in UI)
  dirFinal: 1 | -1;
  exitElement: BenchStand | null;
  spotCenterXCm: number; // Relative to screen center
  spotCenterYCm: number; // Relative to screen center (+ = upward)
  windowImageHeightCm: number; // Signed height of focused miniature window (+ = upright, - = inverted)
  blurRadiusCm: number; // Geometric circle-of-confusion radius at the screen plane
  beamRadiusCm: number; // Total illuminated patch radius on screen
  relativeIntensity: number; // Normalized brightness (0..1) conserving flux across defocused area
  blockedReason?: "no_optics" | "wrong_side" | "blocked_by_mirror" | "diverging_no_focus";
}

/**
 * Simulate collimated light entering from a distant lab window on the left (z -> -infinity, dir = +1),
 * passing through mounted lenses/mirrors sequentially, and falling onto a movable paper screen.
 */
export function solveDistantWindowScreenProjection(
  stands: BenchStand[],
  windowOn: boolean,
  windowHalfAngleRad = 0.032 // ~3.7 deg full angular subtense (~1.1 cm window image for f=18 cm)
): DistantWindowScreenProjection {
  const screen = stands.find((s) => s.kind === "screen" && s.mounted);
  if (!windowOn || !screen) {
    return {
      windowOn,
      screenMounted: Boolean(screen),
      lit: false,
      hasRealFocus: false,
      isFocusedSpotNear: false,
      zFocus: null,
      dirFinal: 1,
      exitElement: null,
      spotCenterXCm: 0,
      spotCenterYCm: 0,
      windowImageHeightCm: 0,
      blurRadiusCm: 0,
      beamRadiusCm: 0,
      relativeIntensity: 0,
    };
  }

  const mountedOptics = stands
    .filter((s) => s.mounted && (s.kind === "lens" || s.kind === "mirror"))
    .sort((a, b) => a.z - b.z);

  if (mountedOptics.length === 0) {
    return {
      windowOn,
      screenMounted: true,
      lit: true,
      hasRealFocus: false,
      isFocusedSpotNear: false,
      zFocus: null,
      dirFinal: 1,
      exitElement: null,
      spotCenterXCm: 0,
      spotCenterYCm: 0,
      windowImageHeightCm: 0,
      blurRadiusCm: 4.5,
      beamRadiusCm: 5.5,
      relativeIntensity: 0.14,
      blockedReason: "no_optics",
    };
  }

  // Sequential trace starting with collimated parallel light (u = -infinity, dir = +1)
  let hasFiniteFocus = false;
  let zCur = 0;
  let dir: 1 | -1 = 1;
  let surfaceZ = -Infinity;
  let effImgHeightCm = 0; // Height of inverted/upright window image
  let exitEl: BenchStand | null = null;
  let nearFocal = false;

  for (let step = 0; step < 6; step++) {
    let nextEl: BenchStand | undefined;
    if (dir === 1) {
      nextEl = mountedOptics.find((el) => el.z > surfaceZ + 1e-4);
    } else {
      for (let i = mountedOptics.length - 1; i >= 0; i--) {
        if (mountedOptics[i].z < surfaceZ - 1e-4) {
          nextEl = mountedOptics[i];
          break;
        }
      }
    }

    if (!nextEl) break;

    const f = nextEl.focalLengthCm ?? 20;

    if (nextEl.kind === "mirror") {
      const requiredFacing = dir === 1 ? "-z" : "+z";
      if ((nextEl.facing ?? "-z") !== requiredFacing) {
        // Opaque back of mirror blocks incoming beam completely
        return {
          windowOn,
          screenMounted: true,
          lit: false,
          hasRealFocus: false,
          isFocusedSpotNear: false,
          zFocus: null,
          dirFinal: dir,
          exitElement: nextEl,
          spotCenterXCm: 0,
          spotCenterYCm: 0,
          windowImageHeightCm: 0,
          blurRadiusCm: 0,
          beamRadiusCm: 0,
          relativeIntensity: 0,
          blockedReason: "blocked_by_mirror",
        };
      }

      if (!hasFiniteFocus) {
        // Parallel rays from distant window: 1/v = 1/f
        // Concave (f < 0): v < 0 -> real focus at z_M + v*dir = z_M - |f| (in front), inverted!
        // Convex (f > 0): v > 0 -> virtual focus at z_M + f (behind mirror), upright!
        const v = f;
        zCur = nextEl.z + v * dir;
        effImgHeightCm = f * windowHalfAngleRad; // Negative for concave mirror (inverted)
        hasFiniteFocus = true;
      } else {
        const u = (zCur - nextEl.z) * dir;
        const invV = Math.abs(u) < 0.02 ? 1 / f : 1 / f - 1 / u;
        if (Math.abs(invV) < 1e-4) {
          nearFocal = true;
          zCur = nextEl.z + (invV >= 0 ? 1 : -1) * 10000 * dir;
        } else {
          const v = 1 / invV;
          const mStep = Math.abs(u) < 0.02 ? 1 : -v / u;
          zCur = nextEl.z + v * dir;
          effImgHeightCm *= mStep;
        }
      }
      surfaceZ = nextEl.z;
      dir = dir === 1 ? -1 : 1;
      exitEl = nextEl;
    } else {
      // Thin lens: 1/v = 1/f + 1/u
      if (!hasFiniteFocus) {
        // Parallel rays: v = f -> convex (f > 0) gives real inverted focus at z_L + f;
        // concave (f < 0) gives virtual upright focus behind lens at z_L - |f|.
        const v = f;
        zCur = nextEl.z + v * dir;
        effImgHeightCm = -f * windowHalfAngleRad; // Negative for convex lens (inverted)
        hasFiniteFocus = true;
      } else {
        const u = (zCur - nextEl.z) * dir;
        const invV = Math.abs(u) < 0.02 ? 1 / f : 1 / f + 1 / u;
        if (Math.abs(invV) < 1e-4) {
          nearFocal = true;
          zCur = nextEl.z + (invV >= 0 ? 1 : -1) * 10000 * dir;
        } else {
          const v = 1 / invV;
          const mStep = Math.abs(u) < 0.02 ? 1 : v / u;
          zCur = nextEl.z + v * dir;
          effImgHeightCm *= mStep;
        }
      }
      surfaceZ = nextEl.z;
      exitEl = nextEl;
    }
  }

  if (!exitEl || !hasFiniteFocus) {
    return {
      windowOn,
      screenMounted: true,
      lit: false,
      hasRealFocus: false,
      isFocusedSpotNear: false,
      zFocus: null,
      dirFinal: dir,
      exitElement: exitEl,
      spotCenterXCm: 0,
      spotCenterYCm: 0,
      windowImageHeightCm: 0,
      blurRadiusCm: 0,
      beamRadiusCm: 0,
      relativeIntensity: 0,
      blockedReason: "no_optics",
    };
  }

  // Distance from last optical element to paper screen along exiting propagation direction
  const sScreen = (screen.z - exitEl.z) * dir;
  if (sScreen <= 0.1) {
    // Screen is behind an opaque mirror or ahead of a transmissive lens before focusing
    const isBehindMirror = exitEl.kind === "mirror";
    return {
      windowOn,
      screenMounted: true,
      lit: !isBehindMirror,
      hasRealFocus: false,
      isFocusedSpotNear: false,
      zFocus: zCur,
      dirFinal: dir,
      exitElement: exitEl,
      spotCenterXCm: 0,
      spotCenterYCm: 0,
      windowImageHeightCm: 0,
      blurRadiusCm: isBehindMirror ? 0 : 4.5,
      beamRadiusCm: isBehindMirror ? 0 : 5.5,
      relativeIntensity: isBehindMirror ? 0 : 0.12,
      blockedReason: isBehindMirror ? "blocked_by_mirror" : "wrong_side",
    };
  }

  const rAp = exitEl.apertureRadiusCm ?? DEFAULT_APERTURE_RADIUS_CM;
  const vFocus = (zCur - exitEl.z) * dir; // > 0 means real focal plane on the screen side!

  const spotCenterXCm = exitEl.x - screen.x;
  const spotCenterYCm = exitEl.tipY - screen.tipY;

  if (nearFocal || vFocus <= 0.05) {
    // Diverging rays (e.g., concave lens alone or convex mirror alone): no real focus forms on paper
    const absV = Math.max(Math.abs(vFocus), 2.0);
    const divergingRadius = nearFocal ? rAp : rAp * (1 + sScreen / absV);
    const intensity = Math.max(0.05, Math.min(0.45, (rAp * rAp) / (divergingRadius * divergingRadius) * 0.35));
    return {
      windowOn,
      screenMounted: true,
      lit: true,
      hasRealFocus: false,
      isFocusedSpotNear: false,
      zFocus: zCur,
      dirFinal: dir,
      exitElement: exitEl,
      spotCenterXCm,
      spotCenterYCm,
      windowImageHeightCm: effImgHeightCm,
      blurRadiusCm: divergingRadius,
      beamRadiusCm: divergingRadius,
      relativeIntensity: intensity,
      blockedReason: "diverging_no_focus",
    };
  }

  // Real focal plane at s = vFocus: compute geometric circle of confusion continuously from |sScreen - vFocus|
  const blurRadiusCm = rAp * (Math.abs(sScreen - vFocus) / vFocus);
  const windowHalfH = Math.max(0.35, Math.abs(effImgHeightCm));
  const beamRadiusCm = Math.hypot(windowHalfH, blurRadiusCm);
  // Flux conservation: crisp sharp focus concentrates aperture light into small bright window image
  const fluxRatio = (windowHalfH * windowHalfH) / (beamRadiusCm * beamRadiusCm);
  const relativeIntensity = Math.max(0.08, Math.min(1.0, 0.14 + 0.86 * fluxRatio));

  return {
    windowOn,
    screenMounted: true,
    lit: true,
    hasRealFocus: true,
    isFocusedSpotNear: true,
    zFocus: zCur,
    dirFinal: dir,
    exitElement: exitEl,
    spotCenterXCm,
    spotCenterYCm,
    windowImageHeightCm: effImgHeightCm,
    blurRadiusCm,
    beamRadiusCm,
    relativeIntensity,
  };
}
