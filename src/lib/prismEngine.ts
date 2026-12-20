/**
 * Geometrical Optics Vector Ray-Tracing & Sighting Engine for Glass Prism
 * Paper coordinates (x, y) are in centimetres (cm), with +x right and +y down (standard SVG paper plane).
 * All angles and Snell's law calculations obey true vector geometry across arbitrary prism rotations.
 */

export const PAPER_WIDTH_CM = 42.0;
export const PAPER_HEIGHT_CM = 20.0;
export const PX_PER_CM = 40; // Logical SVG canvas: 1680 x 800
export const AIR_REFRACTIVE_INDEX = 1.0;

export interface Vec2 {
  x: number;
  y: number;
}

export interface PrismSpec {
  x: number; // Centroid X on paper (cm)
  y: number; // Centroid Y on paper (cm)
  angleDeg: number; // Orientation in degrees (0 = horizontal base at bottom, apex pointing up)
  sideLengthCm: number; // ~4.0 cm equilateral triangle
  apexAngleDeg: number; // ~60 deg
  refractiveIndex: number; // Hidden specimen glass refractive index (~1.48 - 1.55)
  mounted: boolean; // Whether physical glass prism is currently resting on the paper
}

export interface OpticalPin {
  id: string;
  label: string; // e.g. "P1", "P2", "P3", "P4"
  x: number; // Insertion coordinate on paper (cm)
  y: number;
  color: string; // Cosmetic head color only (never encodes correctness)
  shaftHeightCm?: number; // ~3.2 cm physical pin height above paper
}

export interface PrismGeometry {
  vertices: [Vec2, Vec2, Vec2]; // [V0=apex, V1=bottomLeft, V2=bottomRight] in paper cm
  faces: {
    index: number;
    a: Vec2;
    b: Vec2;
    outwardNormal: Vec2;
  }[];
}

export interface RayTraceOutcome {
  transmitted: boolean;
  tirOccurred: boolean;
  hitPrism: boolean;
  faceIn: number;
  faceOut: number;
  pIn?: Vec2;
  pOut?: Vec2;
  exitOrigin?: Vec2;
  exitDir?: Vec2;
  internalPath?: Vec2[];
}

export interface SightedPinAppearance {
  pin: OpticalPin;
  mode: "direct" | "refracted";
  apparentAngleRad: number; // Horizontal angle relative to observer central sightline (+ = screen right)
  apparentSlopeX: number; // tan(apparentAngleRad) for perspective viewport
  opticalPathCm: number; // Effective distance from eye for vertical height perspective
  faceIndex?: number;
}

export interface PrismSightingResult {
  eye: Vec2;
  sightDir: Vec2; // Unit forward viewing direction
  rightDir: Vec2; // Unit camera-right direction on screen
  prismVisibleSpan: {
    verticesScreen: { xSlope: number; depthCm: number; isFront: boolean }[];
    refractingWindowAngles: [number, number] | null; // [minSlope, maxSlope] of visible prism width
    facesScreen: {
      faceIndex: number;
      slopeA: number;
      slopeB: number;
      depthA: number;
      depthB: number;
      isFrontFacing: boolean;
    }[];
  } | null;
  sightedPins: SightedPinAppearance[]; // Sorted back-to-front by depthCm
}

function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

function scale(a: Vec2, k: number): Vec2 {
  return { x: a.x * k, y: a.y * k };
}

function len(a: Vec2): number {
  return Math.hypot(a.x, a.y);
}

function norm(a: Vec2): Vec2 {
  const l = Math.hypot(a.x, a.y);
  return l > 1e-12 ? { x: a.x / l, y: a.y / l } : { x: 1, y: 0 };
}

function cross2(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

/**
 * Compute world paper vertices and outward normals of the triangular prism.
 */
export function getPrismGeometry(prism: PrismSpec): PrismGeometry {
  const halfApexRad = ((prism.apexAngleDeg / 2) * Math.PI) / 180;
  const halfBase = prism.sideLengthCm / 2;
  const height = halfBase / Math.tan(halfApexRad);

  // Local triangle with horizontal base at bottom (+y) and apex at top (-y), centroid at (0,0)
  const localVerts: [Vec2, Vec2, Vec2] = [
    { x: 0, y: -(2 / 3) * height }, // Apex A
    { x: -halfBase, y: (1 / 3) * height }, // Base-left B
    { x: halfBase, y: (1 / 3) * height }, // Base-right C
  ];

  const rad = (prism.angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);

  const transform = (v: Vec2): Vec2 => ({
    x: prism.x + v.x * c - v.y * s,
    y: prism.y + v.x * s + v.y * c,
  });

  const v0 = transform(localVerts[0]);
  const v1 = transform(localVerts[1]);
  const v2 = transform(localVerts[2]);
  const center: Vec2 = { x: prism.x, y: prism.y };

  const makeFace = (index: number, a: Vec2, b: Vec2) => {
    const edge = sub(b, a);
    // Candidate perpendicular
    let n = norm({ x: edge.y, y: -edge.x });
    const mid = scale(add(a, b), 0.5);
    if (dot(n, sub(mid, center)) < 0) {
      n = scale(n, -1);
    }
    return { index, a, b, outwardNormal: n };
  };

  return {
    vertices: [v0, v1, v2],
    faces: [makeFace(0, v0, v1), makeFace(1, v1, v2), makeFace(2, v2, v0)],
  };
}

/**
 * Ray-segment intersection: P(t) = origin + t * dir, S(u) = a + u * (b - a).
 */
function intersectRaySegment(
  origin: Vec2,
  dir: Vec2,
  a: Vec2,
  b: Vec2,
  minT = 1e-5
): { t: number; u: number; point: Vec2 } | null {
  const seg = sub(b, a);
  const denom = cross2(dir, seg);
  if (Math.abs(denom) < 1e-10) return null;
  const ao = sub(a, origin);
  const t = cross2(ao, seg) / denom;
  const u = cross2(ao, dir) / denom;
  if (t > minT && u >= -1e-6 && u <= 1 + 1e-6) {
    return { t, u, point: add(origin, scale(dir, t)) };
  }
  return null;
}

/**
 * Vector Snell refraction across boundary. `normalAgainstIncoming` must oppose `incidentDir`.
 * Returns null if Total Internal Reflection occurs.
 */
function refractSnell(
  incidentDir: Vec2,
  normalAgainstIncoming: Vec2,
  nFrom: number,
  nTo: number
): Vec2 | null {
  const eta = nFrom / nTo;
  const cosI = Math.min(1, Math.max(0, -dot(incidentDir, normalAgainstIncoming)));
  const sin2T = eta * eta * (1 - cosI * cosI);
  if (sin2T >= 1.0 - 1e-9) {
    return null; // Total Internal Reflection
  }
  const cosT = Math.sqrt(1 - sin2T);
  return norm(add(scale(incidentDir, eta), scale(normalAgainstIncoming, eta * cosI - cosT)));
}

/**
 * Trace an arbitrary 2D ray through the triangular prism using vector Snell's law at both faces.
 */
export function traceRayThroughPrism(
  origin: Vec2,
  dirRaw: Vec2,
  prism: PrismSpec,
  geomInput?: PrismGeometry
): RayTraceOutcome {
  const geom = geomInput ?? getPrismGeometry(prism);
  const dir = norm(dirRaw);

  // Find nearest entry face hit from outside
  let bestHit: { t: number; point: Vec2; face: PrismGeometry["faces"][number] } | null = null;
  for (const face of geom.faces) {
    const hit = intersectRaySegment(origin, dir, face.a, face.b, 1e-5);
    if (hit && (!bestHit || hit.t < bestHit.t)) {
      bestHit = { t: hit.t, point: hit.point, face };
    }
  }

  if (!bestHit) {
    return { transmitted: false, tirOccurred: false, hitPrism: false, faceIn: -1, faceOut: -1 };
  }

  // Ensure entry normal opposes incoming ray
  const entryNormal =
    dot(dir, bestHit.face.outwardNormal) < 0
      ? bestHit.face.outwardNormal
      : scale(bestHit.face.outwardNormal, -1);

  const internalDir = refractSnell(dir, entryNormal, AIR_REFRACTIVE_INDEX, prism.refractiveIndex);
  if (!internalDir) {
    return {
      transmitted: false,
      tirOccurred: true,
      hitPrism: true,
      faceIn: bestHit.face.index,
      faceOut: -1,
    };
  }

  // Find exit face intersection inside prism (excluding entry face)
  let exitHit: { t: number; point: Vec2; face: PrismGeometry["faces"][number] } | null = null;
  for (const face of geom.faces) {
    if (face.index === bestHit.face.index) continue;
    const hit = intersectRaySegment(bestHit.point, internalDir, face.a, face.b, 1e-5);
    if (hit && (!exitHit || hit.t < exitHit.t)) {
      exitHit = { t: hit.t, point: hit.point, face };
    }
  }

  if (!exitHit) {
    return {
      transmitted: false,
      tirOccurred: false,
      hitPrism: true,
      faceIn: bestHit.face.index,
      faceOut: -1,
    };
  }

  // Outward normal points out of glass, so inward normal opposes internalDir
  const exitNormalAgainst =
    dot(internalDir, exitHit.face.outwardNormal) < 0
      ? exitHit.face.outwardNormal
      : scale(exitHit.face.outwardNormal, -1);

  const exitDir = refractSnell(
    internalDir,
    exitNormalAgainst,
    prism.refractiveIndex,
    AIR_REFRACTIVE_INDEX
  );

  if (!exitDir) {
    return {
      transmitted: false,
      tirOccurred: true,
      hitPrism: true,
      faceIn: bestHit.face.index,
      faceOut: exitHit.face.index,
      pIn: bestHit.point,
      pOut: exitHit.point,
    };
  }

  return {
    transmitted: true,
    tirOccurred: false,
    hitPrism: true,
    faceIn: bestHit.face.index,
    faceOut: exitHit.face.index,
    pIn: bestHit.point,
    pOut: exitHit.point,
    exitOrigin: exitHit.point,
    exitDir,
    internalPath: [bestHit.point, exitHit.point],
  };
}

/**
 * Analytic deviation check helper for verification tests (uses real vector ray tracing).
 * Shoots a ray hitting face AB (index 0) at angle of incidence `iDeg` toward the interior,
 * and returns `{ eDeg, DDeg, transmitted, tir }` directly from `traceRayThroughPrism`.
 */
export function evaluatePrismIncidence(
  prism: PrismSpec,
  incidenceDeg: number,
  faceIndex = 0
): {
  transmitted: boolean;
  tirOccurred: boolean;
  incidenceDeg: number;
  emergenceDeg: number | null;
  deviationDeg: number | null;
} {
  const geom = getPrismGeometry(prism);
  const face = geom.faces[faceIndex];
  const hitPt = scale(add(face.a, face.b), 0.5);
  const nOut = face.outwardNormal;
  // Inward normal
  const nIn = scale(nOut, -1);
  // Tangent along face (90 deg CCW)
  const tang: Vec2 = { x: -nIn.y, y: nIn.x };

  const iRad = (incidenceDeg * Math.PI) / 180;
  // Incoming ray arriving from bottom-left tilted toward apex A so it refracts across to exit face AC
  const dir = norm(sub(scale(nIn, Math.cos(iRad)), scale(tang, Math.sin(iRad))));
  // Start slightly outside the prism along -dir
  const origin = sub(hitPt, scale(dir, 2.0));

  const res = traceRayThroughPrism(origin, dir, prism, geom);
  if (!res.transmitted || !res.exitDir) {
    return {
      transmitted: false,
      tirOccurred: res.tirOccurred,
      incidenceDeg,
      emergenceDeg: null,
      deviationDeg: null,
    };
  }

  const exitFace = geom.faces[res.faceOut];
  const cosE = Math.min(1, Math.max(-1, dot(res.exitDir, exitFace.outwardNormal)));
  const eDeg = (Math.acos(cosE) * 180) / Math.PI;
  const cosD = Math.min(1, Math.max(-1, dot(dir, res.exitDir)));
  const devDeg = (Math.acos(cosD) * 180) / Math.PI;

  return {
    transmitted: true,
    tirOccurred: false,
    incidenceDeg,
    emergenceDeg: eDeg,
    deviationDeg: devDeg,
  };
}

/**
 * Compute all directly visible & prism-refracted pins as seen from an eye-level observer
 * looking from `eye` in direction `sightAngleDeg` (with lateral head shift `eyeLateralOffsetCm`).
 */
export function solvePrismSighting(
  prism: PrismSpec,
  pins: OpticalPin[],
  eyeBase: Vec2,
  sightAngleDeg: number,
  eyeLateralOffsetCm = 0
): PrismSightingResult {
  const rad = (sightAngleDeg * Math.PI) / 180;
  const sightDir: Vec2 = { x: Math.cos(rad), y: Math.sin(rad) };
  // Screen-right in XY (y down paper): rotating forward vector +90 deg gives camera right!
  const rightDir: Vec2 = { x: -sightDir.y, y: sightDir.x };
  const eye = add(eyeBase, scale(rightDir, eyeLateralOffsetCm));

  const geom = prism.mounted ? getPrismGeometry(prism) : null;

  // Build prism viewport geometry if mounted and in front of eye
  let prismVisibleSpan: PrismSightingResult["prismVisibleSpan"] = null;
  if (geom) {
    const vertsScreen = geom.vertices.map((v) => {
      const rel = sub(v, eye);
      const depth = dot(rel, sightDir);
      const rx = dot(rel, rightDir);
      const safeDepth = Math.max(0.5, depth);
      return {
        xSlope: rx / safeDepth,
        depthCm: depth,
        isFront: depth > 0.5,
      };
    });

    const facesScreen = geom.faces.map((f) => {
      const rA = sub(f.a, eye);
      const rB = sub(f.b, eye);
      const dA = dot(rA, sightDir);
      const dB = dot(rB, sightDir);
      const sA = dot(rA, rightDir) / Math.max(0.5, dA);
      const sB = dot(rB, rightDir) / Math.max(0.5, dB);
      const mid = scale(add(f.a, f.b), 0.5);
      const isFrontFacing = dot(f.outwardNormal, sub(eye, mid)) > 0;
      return {
        faceIndex: f.index,
        slopeA: sA,
        slopeB: sB,
        depthA: dA,
        depthB: dB,
        isFrontFacing,
      };
    });

    const frontVerts = vertsScreen.filter((v) => v.isFront);
    const slopes = frontVerts.map((v) => v.xSlope);
    prismVisibleSpan = {
      verticesScreen: vertsScreen,
      refractingWindowAngles:
        slopes.length >= 2 ? [Math.min(...slopes), Math.max(...slopes)] : null,
      facesScreen,
    };
  }

  const sightedPins: SightedPinAppearance[] = [];

  // 1. Direct air-path sighting for every pin not occluded behind the mounted glass prism
  for (const pin of pins) {
    const rel = sub({ x: pin.x, y: pin.y }, eye);
    const dist = len(rel);
    const depth = dot(rel, sightDir);
    if (depth <= 0.4 || dist < 0.4) continue;

    const dir = scale(rel, 1 / dist);
    let occludedByPrism = false;
    if (geom) {
      for (const f of geom.faces) {
        const hit = intersectRaySegment(eye, dir, f.a, f.b, 1e-4);
        if (hit && hit.t < dist - 0.03) {
          occludedByPrism = true;
          break;
        }
      }
    }

    if (!occludedByPrism) {
      const rx = dot(rel, rightDir);
      const slopeX = rx / depth;
      sightedPins.push({
        pin,
        mode: "direct",
        apparentAngleRad: Math.atan2(rx, depth),
        apparentSlopeX: slopeX,
        opticalPathCm: dist,
      });
    }
  }

  // 2. Dense backward fan ray trace through the mounted prism to locate true refracted pin images
  if (geom) {
    // Angular span covering the prism from `eye`
    const vertAngles = geom.vertices.map((v) => {
      const rel = sub(v, eye);
      return Math.atan2(dot(rel, rightDir), dot(rel, sightDir));
    });
    const minAng = Math.max(-Math.PI * 0.46, Math.min(...vertAngles) - 0.01);
    const maxAng = Math.min(Math.PI * 0.46, Math.max(...vertAngles) + 0.01);

    if (maxAng > minAng + 1e-4) {
      const SAMPLES = 160;
      interface RaySample {
        ang: number;
        trace: RayTraceOutcome;
      }
      const samples: RaySample[] = [];

      const shootAtAngle = (ang: number): RayTraceOutcome => {
        const dir = norm(add(scale(sightDir, Math.cos(ang)), scale(rightDir, Math.sin(ang))));
        return traceRayThroughPrism(eye, dir, prism, geom);
      };

      for (let k = 0; k <= SAMPLES; k++) {
        const ang = minAng + ((maxAng - minAng) * k) / SAMPLES;
        samples.push({ ang, trace: shootAtAngle(ang) });
      }

      // For each pin, check if an exiting refracted ray segment crosses that pin's coordinates
      for (const pin of pins) {
        const pinPos: Vec2 = { x: pin.x, y: pin.y };

        // Pin must not be physically inside the prism or directly visible on the eye side already
        let bestSolution: SightedPinAppearance | null = null;

        for (let k = 0; k < SAMPLES; k++) {
          const s0 = samples[k];
          const s1 = samples[k + 1];
          if (
            !s0.trace.transmitted ||
            !s1.trace.transmitted ||
            s0.trace.faceIn !== s1.trace.faceIn ||
            s0.trace.faceOut !== s1.trace.faceOut ||
            !s0.trace.exitOrigin ||
            !s0.trace.exitDir ||
            !s1.trace.exitOrigin ||
            !s1.trace.exitDir
          ) {
            continue;
          }

          const toP0 = sub(pinPos, s0.trace.exitOrigin);
          const toP1 = sub(pinPos, s1.trace.exitOrigin);
          const fwd0 = dot(toP0, s0.trace.exitDir);
          const fwd1 = dot(toP1, s1.trace.exitDir);
          if (fwd0 <= 0.05 && fwd1 <= 0.05) continue; // Pin sits on wrong side of exit face

          const c0 = cross2(toP0, s0.trace.exitDir);
          const c1 = cross2(toP1, s1.trace.exitDir);

          if (c0 * c1 <= 0) {
            // Bisect between s0.ang and s1.ang for sub-arcminute precision
            let aLo = s0.ang;
            let aHi = s1.ang;
            let cLo = c0;
            let traceMid: RayTraceOutcome = s0.trace;

            for (let it = 0; it < 12; it++) {
              const aMid = 0.5 * (aLo + aHi);
              const tMid = shootAtAngle(aMid);
              if (!tMid.transmitted || !tMid.exitOrigin || !tMid.exitDir) break;
              traceMid = tMid;
              const cMid = cross2(sub(pinPos, tMid.exitOrigin), tMid.exitDir);
              if (Math.abs(cMid) < 1e-6) {
                aLo = aHi = aMid;
                break;
              }
              if (cLo * cMid <= 0) {
                aHi = aMid;
              } else {
                aLo = aMid;
                cLo = cMid;
              }
            }

            const aStar = 0.5 * (aLo + aHi);
            const finalTrace = traceMid.transmitted ? traceMid : shootAtAngle(aStar);
            if (
              finalTrace.transmitted &&
              finalTrace.pIn &&
              finalTrace.pOut &&
              finalTrace.exitOrigin &&
              finalTrace.exitDir
            ) {
              const fwdStar = dot(sub(pinPos, finalTrace.exitOrigin), finalTrace.exitDir);
              if (fwdStar > 0.05) {
                // Optical path length = Eye->PrismIn + n * GlassPath + PrismOut->Pin
                const pathLen =
                  len(sub(finalTrace.pIn, eye)) +
                  prism.refractiveIndex * len(sub(finalTrace.pOut, finalTrace.pIn)) +
                  fwdStar;
                bestSolution = {
                  pin,
                  mode: "refracted",
                  apparentAngleRad: aStar,
                  apparentSlopeX: Math.tan(aStar),
                  opticalPathCm: pathLen,
                  faceIndex: finalTrace.faceIn,
                };
                break;
              }
            }
          }
        }

        if (bestSolution) {
          sightedPins.push(bestSolution);
        }
      }
    }
  }

  // Sort back-to-front so closer pins paint cleanly over farther pins
  sightedPins.sort((a, b) => b.opticalPathCm - a.opticalPathCm);

  return {
    eye,
    sightDir,
    rightDir,
    prismVisibleSpan,
    sightedPins,
  };
}
