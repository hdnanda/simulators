/**
 * Real-time Modified Nodal Analysis (MNA) Circuit Simulation Engine
 * Supports arbitrary circuit topologies created by the student on the workbench.
 */

export interface TerminalRef {
  componentId: string;
  terminalId: string;
}

export interface CircuitWire {
  id: string;
  from: TerminalRef;
  to: TerminalRef;
}

export interface DiodeParams {
  Is: number;       // Saturation current in Amps (e.g. 2e-8 for Si, 3e-6 for Ge)
  n: number;        // Ideality factor (e.g. 1.9 for Si, 1.45 for Ge)
  Vt?: number;      // Thermal voltage in Volts (default 0.02585 V at 300 K)
  Rs: number;       // Series bulk resistance in Ohms
  Rleak?: number;   // Reverse surface leakage resistance in Ohms
  Vbr?: number;     // Optional reverse breakdown voltage magnitude in Volts
  Ibr?: number;     // Breakdown knee current scale in Amps (default 1e-5 A)
  VbrSlope?: number; // Breakdown exponential slope parameter in Volts (default 1.5 V)
}

export interface ComponentBranch {
  id: string;
  type:
    | "resistor"
    | "voltage_source"
    | "meter_ammeter"
    | "meter_voltmeter"
    | "meter_galvanometer"
    | "switch"
    | "diode";
  termA: string; // e.g. "battery_123:pos" or "diode_123:anode"
  termB: string; // e.g. "battery_123:neg" or "diode_123:cathode"
  nodeA?: number; // positive / anode / terminal 1 node index
  nodeB?: number; // negative / cathode / terminal 2 node index
  nodeJ?: number; // internal junction node index for diode with Rs
  resistance?: number;
  voltage?: number;
  internalR?: number;
  isOpen?: boolean;
  diodeParams?: DiodeParams;
}

export interface SolverResult {
  nodeVoltages: number[];
  branchCurrents: Record<string, number>; // Amps
  meterReadings: {
    ammeterCurrents: Record<string, number>; // Amps (signed)
    voltmeterVoltages: Record<string, number>; // Volts (signed)
    galvanometerCurrents: Record<string, number>; // Amps (signed)
  };
}

// Disjoint Set for finding connected nodes
class UnionFind {
  parent: Record<string, string> = {};

  find(item: string): string {
    if (!this.parent[item]) {
      this.parent[item] = item;
    }
    if (this.parent[item] !== item) {
      this.parent[item] = this.find(this.parent[item]);
    }
    return this.parent[item];
  }

  union(a: string, b: string) {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA !== rootB) {
      this.parent[rootB] = rootA;
    }
  }
}

/**
 * Solves arbitrary circuit networks using Gaussian Elimination on MNA matrix.
 */
export function solveCircuit(
  wires: CircuitWire[],
  branches: ComponentBranch[]
): SolverResult {
  const result: SolverResult = {
    nodeVoltages: [],
    branchCurrents: {},
    meterReadings: {
      ammeterCurrents: {},
      voltmeterVoltages: {},
      galvanometerCurrents: {},
    },
  };

  if (branches.length === 0) return result;

  // 1. Cluster all connected terminals into electrical nodes
  const uf = new UnionFind();

  // Wires connect terminals directly
  wires.forEach((w) => {
    const termA = `${w.from.componentId}:${w.from.terminalId}`;
    const termB = `${w.to.componentId}:${w.to.terminalId}`;
    uf.union(termA, termB);
  });

  // Assign numeric node IDs
  let nextNodeId = 1;

  // Ground node will be 0 (reference)
  let groundKey: string | null = null;

  // Prefer negative terminal of primary active voltage source as ground
  for (const b of branches) {
    if (b.type === "voltage_source" && !b.isOpen) {
      groundKey = uf.find(b.termB);
      break;
    }
  }

  // If no independent voltage source exists, circuit is quiescent
  const voltageSources = branches.filter(
    (b) => b.type === "voltage_source" && !b.isOpen
  );
  if (voltageSources.length === 0) {
    return result;
  }

  // Map each cluster to a node index (Ground = 0)
  const clusterToNodeIdx: Record<string, number> = {};
  if (groundKey !== null) {
    clusterToNodeIdx[groundKey] = 0;
  }

  // Find all terminal references in branches and map them to nodes
  branches.forEach((b) => {
    [b.termA, b.termB].forEach((tk) => {
      const cluster = uf.find(tk);
      if (clusterToNodeIdx[cluster] === undefined) {
        clusterToNodeIdx[cluster] = nextNodeId++;
      }
    });
    b.nodeA = clusterToNodeIdx[uf.find(b.termA)];
    b.nodeB = clusterToNodeIdx[uf.find(b.termB)];
  });

  // Allocate internal junction nodes for diodes (to model bulk series resistance Rs)
  const diodes: ComponentBranch[] = [];
  branches.forEach((b) => {
    if (b.type === "diode") {
      b.nodeJ = nextNodeId++;
      diodes.push(b);
    }
  });

  const numNodes = nextNodeId; // node 0 is reference, nodes 1 to numNodes-1 are unknowns

  if (numNodes <= 1) {
    return result;
  }

  // 2. Setup MNA Base Linear System: [G  B] [v] = [i]
  //                                  [C  D] [j]   [e]
  // Dimensions: (numNodes - 1) + numIdealVoltageSources
  const idealSources = voltageSources.filter(
    (vs) => !vs.internalR || vs.internalR <= 0.01
  );
  const m = idealSources.length;
  const n = numNodes - 1;
  const size = n + m;

  const ABase: number[][] = Array.from({ length: size }, () =>
    new Array(size).fill(0)
  );
  const ZBase: number[] = new Array(size).fill(0);

  // Helper to add conductance between nodes u and v on a given MNA matrix
  const addConductanceTo = (mat: number[][], u: number, v: number, g: number) => {
    if (u === v) return;
    if (u > 0) mat[u - 1][u - 1] += g;
    if (v > 0) mat[v - 1][v - 1] += g;
    if (u > 0 && v > 0) {
      mat[u - 1][v - 1] -= g;
      mat[v - 1][u - 1] -= g;
    }
  };

  // Stamp passive linear branches (Resistors, Meters, Switches, Diode series Rs)
  branches.forEach((b) => {
    if (b.type === "voltage_source") return;

    if (b.type === "diode") {
      const rs = Math.max(b.diodeParams?.Rs ?? 3.0, 0.1);
      addConductanceTo(ABase, b.nodeA ?? 0, b.nodeJ ?? 0, 1 / rs);
      return;
    }

    let r = b.resistance ?? 1;
    if (b.type === "switch") {
      r = b.isOpen ? 1e9 : 0.005; // 5 milliohms closed, 1 Gigaohm open
    } else if (b.type === "meter_ammeter") {
      r = b.resistance ?? 0.05; // Default 0.05 Ohm shunt, overridable for mA / μA meters
    } else if (b.type === "meter_voltmeter") {
      r = b.resistance ?? 10000; // Default 10 kOhm, overridable for different V ranges
    } else if (b.type === "meter_galvanometer") {
      r = b.resistance || 80; // ~80 Ohm coil
    }

    if (b.isOpen) {
      r = 1e9;
    }

    const g = 1 / Math.max(r, 0.001);
    addConductanceTo(ABase, b.nodeA ?? 0, b.nodeB ?? 0, g);
  });

  // Stamp Voltage Sources
  let idealIdx = 0;
  voltageSources.forEach((vs) => {
    const u = vs.nodeA ?? 0;
    const v = vs.nodeB ?? 0;
    const internalR = vs.internalR || 0.4;

    if (internalR > 0.01) {
      // Real source with series internal resistance using Norton equivalent
      const g = 1 / internalR;
      addConductanceTo(ABase, u, v, g);
      // Norton equivalent current injection: I = E / r
      const inVal = (vs.voltage || 0) * g;
      if (u > 0) ZBase[u - 1] += inVal;
      if (v > 0) ZBase[v - 1] -= inVal;
    } else {
      // Ideal source MNA stamp
      const rIdx = n + idealIdx;
      idealIdx++;
      if (u > 0) {
        ABase[u - 1][rIdx] += 1;
        ABase[rIdx][u - 1] += 1;
      }
      if (v > 0) {
        ABase[v - 1][rIdx] -= 1;
        ABase[rIdx][v - 1] -= 1;
      }
      ZBase[rIdx] = vs.voltage || 0;
    }
  });

  // Regularize diagonal to prevent singular matrix on disconnected/floating nodes
  for (let i = 0; i < n; i++) {
    ABase[i][i] += 1e-10;
  }

  // 3. Solve System (Direct linear solve or Damped Newton-Raphson if diodes present)
  let X: number[] | null = null;

  if (diodes.length === 0) {
    X = solveLinearSystem(ABase, ZBase, size);
  } else {
    X = solveNonlinearDiodeSystem(ABase, ZBase, size, n, diodes, addConductanceTo);
  }

  if (!X) {
    return result; // Singular or unconnected
  }

  // Node voltages (Node 0 is Ground = 0V)
  const nodeVoltages = [0];
  for (let i = 0; i < n; i++) {
    nodeVoltages.push(Number.isFinite(X[i]) ? X[i] : 0);
  }
  result.nodeVoltages = nodeVoltages;

  // 4. Calculate Branch Currents & Meter Readings
  branches.forEach((b) => {
    const u = b.nodeA ?? 0;
    const v = b.nodeB ?? 0;
    const vA = nodeVoltages[u] || 0;
    const vB = nodeVoltages[v] || 0;
    const vDrop = vA - vB; // Positive means A is higher potential than B

    if (b.type === "diode") {
      const rs = Math.max(b.diodeParams?.Rs ?? 3.0, 0.1);
      const vJ = nodeVoltages[b.nodeJ ?? 0] || 0;
      const current = (vA - vJ) / rs;
      result.branchCurrents[b.id] = current;
      return;
    }

    let r = b.resistance ?? 1;
    if (b.type === "meter_ammeter") r = b.resistance ?? 0.05;
    else if (b.type === "meter_voltmeter") r = b.resistance ?? 10000;
    else if (b.type === "meter_galvanometer") r = b.resistance || 80;
    else if (b.type === "switch") r = b.isOpen ? 1e9 : 0.005;

    const current = b.isOpen ? 0 : vDrop / r;
    result.branchCurrents[b.id] = current;

    if (b.type === "meter_ammeter") {
      result.meterReadings.ammeterCurrents[b.id] = current;
    } else if (b.type === "meter_voltmeter") {
      result.meterReadings.voltmeterVoltages[b.id] = vDrop;
    } else if (b.type === "meter_galvanometer") {
      result.meterReadings.galvanometerCurrents[b.id] = current;
    }
  });

  return result;
}

/**
 * Evaluates Shockley diode junction + surface leakage + optional reverse avalanche breakdown.
 * Applies smooth C1 linear continuation above xMax to avoid floating-point overflow.
 */
function evalDiodeJunction(vj: number, params?: DiodeParams): { id: number; gd: number; vth: number; Is: number } {
  const Is = params?.Is ?? 2.0e-8;
  const n = params?.n ?? 1.9;
  const Vt = params?.Vt ?? 0.02585;
  const Rleak = params?.Rleak ?? 2.0e6;
  const vth = Math.max(n * Vt, 1e-4);
  const gLeak = 1 / Math.max(Rleak, 1000) + 1e-12;

  const xMax = 35; // exp(35) ~ 1.58e15, completely safe in float64
  const x = vj / vth;

  let id = 0;
  let gd = gLeak;

  if (x <= xMax) {
    const expTerm = Math.exp(Math.max(x, -60));
    id += Is * (expTerm - 1) + vj * gLeak;
    gd += (Is / vth) * expTerm;
  } else {
    const expLim = Math.exp(xMax);
    const gExp = (Is / vth) * expLim;
    id += Is * (expLim - 1) + gExp * (vj - xMax * vth) + vj * gLeak;
    gd += gExp;
  }

  // Optional smooth reverse breakdown (activated when Vbr is specified)
  if (params?.Vbr && params.Vbr > 0) {
    const Vbr = params.Vbr;
    const Ibr = params.Ibr ?? 1.0e-5;
    const VbrSlope = Math.max(params.VbrSlope ?? 1.5, 0.2);
    const xb = (-vj - Vbr) / VbrSlope;
    if (xb <= xMax) {
      const expB = Math.exp(Math.max(xb, -60));
      id -= Ibr * expB;
      gd += (Ibr / VbrSlope) * expB;
    } else {
      const expBLim = Math.exp(xMax);
      const gBr = (Ibr / VbrSlope) * expBLim;
      id -= Ibr * expBLim + gBr * (-vj - Vbr - xMax * VbrSlope);
      gd += gBr;
    }
  }

  return { id, gd, vth, Is };
}

/**
 * SPICE pnjlim voltage-limiting step to keep Newton-Raphson globally convergent on forward and reverse exponentials.
 */
function pnjlim(vNew: number, vOld: number, vth: number, vCrit: number, params?: DiodeParams): number {
  if (vNew > vCrit && Math.abs(vNew - vOld) > 2 * vth) {
    if (vOld > 0) {
      const arg = 1 + (vNew - vOld) / vth;
      if (arg > 0) {
        vNew = vOld + vtSafeLog(arg) * vth;
      } else {
        vNew = vCrit;
      }
    } else {
      vNew = vth * Math.log(Math.max(vNew / vth, 1e-12));
    }
  }

  // Reverse breakdown step limiting when Vbr is configured
  if (params?.Vbr && params.Vbr > 0) {
    const Vbr = params.Vbr;
    const VbrSlope = Math.max(params.VbrSlope ?? 1.5, 0.2);
    if (vNew < -Vbr && Math.abs(vNew - vOld) > 2 * VbrSlope) {
      const vrNew = -vNew - Vbr;
      const vrOld = -vOld - Vbr;
      if (vrOld > 0) {
        const arg = 1 + (vrNew - vrOld) / VbrSlope;
        vNew = -(Vbr + (arg > 0 ? vrOld + vtSafeLog(arg) * VbrSlope : 0));
      } else {
        vNew = -(Vbr + VbrSlope * Math.log(Math.max(vrNew / VbrSlope, 1)));
      }
    }
  } else if (vNew - vOld < -10) {
    vNew = vOld - 10;
  }

  return vNew;
}

function vtSafeLog(val: number): number {
  return Math.log(Math.max(val, 1e-12));
}

/**
 * Iterative Damped Newton-Raphson solver using diode Norton companion models.
 */
function solveNonlinearDiodeSystem(
  ABase: number[][],
  ZBase: number[],
  size: number,
  _numUnknownNodes: number,
  diodes: ComponentBranch[],
  addConductanceTo: (mat: number[][], u: number, v: number, g: number) => void
): number[] | null {
  const MAX_ITERS = 80;
  const vjPrev = new Array(diodes.length).fill(0);
  let bestX: number[] | null = null;
  let bestResidual = Infinity;

  for (let iter = 0; iter < MAX_ITERS; iter++) {
    const A = ABase.map((row) => [...row]);
    const Z = [...ZBase];

    const evals = diodes.map((d, idx) => {
      const vj = vjPrev[idx];
      const ev = evalDiodeJunction(vj, d.diodeParams);
      const ieq = ev.id - ev.gd * vj;
      const u = d.nodeJ ?? 0;
      const v = d.nodeB ?? 0;

      addConductanceTo(A, u, v, ev.gd);
      if (u > 0) Z[u - 1] -= ieq;
      if (v > 0) Z[v - 1] += ieq;

      return { ev };
    });

    const X = solveLinearSystem(A, Z, size);
    if (!X || X.some((val) => !Number.isFinite(val))) {
      break;
    }

    let maxDv = 0;
    let maxDi = 0;
    const vjNext = new Array(diodes.length);

    for (let k = 0; k < diodes.length; k++) {
      const d = diodes[k];
      const u = d.nodeJ ?? 0;
      const v = d.nodeB ?? 0;
      const vJ = u > 0 ? X[u - 1] : 0;
      const vB = v > 0 ? X[v - 1] : 0;
      const vjRaw = vJ - vB;

      const { ev } = evals[k];
      const dv = Math.abs(vjRaw - vjPrev[k]);
      if (dv > maxDv) maxDv = dv;

      // Nonlinear KCL discrepancy check
      const idLinear = ev.id + ev.gd * (vjRaw - vjPrev[k]);
      const idTrue = evalDiodeJunction(vjRaw, d.diodeParams).id;
      const di = Math.abs(idLinear - idTrue);
      if (di > maxDi) maxDi = di;

      const vCrit = ev.vth * Math.log(Math.max(ev.vth / (Math.SQRT2 * ev.Is), 1e-6));
      let limited = pnjlim(vjRaw, vjPrev[k], ev.vth, vCrit, d.diodeParams);
      if (iter > 40) {
        limited = 0.5 * limited + 0.5 * vjPrev[k];
      }
      vjNext[k] = limited;
    }

    if (maxDi < bestResidual) {
      bestResidual = maxDi;
      bestX = X;
    }

    if (maxDv < 1e-7 && maxDi < 1e-9) {
      return X;
    }

    for (let k = 0; k < diodes.length; k++) {
      vjPrev[k] = vjNext[k];
    }
  }

  return bestX;
}

/**
 * Standard Gaussian elimination with partial pivoting.
 */
function solveLinearSystem(A: number[][], B: number[], n: number): number[] | null {
  // Create augmented matrix
  const M: number[][] = Array.from({ length: n }, (_, i) => [
    ...A[i],
    B[i],
  ]);

  for (let p = 0; p < n; p++) {
    // Find pivot
    let maxRow = p;
    let maxVal = Math.abs(M[p][p]);
    for (let i = p + 1; i < n; i++) {
      if (Math.abs(M[i][p]) > maxVal) {
        maxVal = Math.abs(M[i][p]);
        maxRow = i;
      }
    }

    if (maxVal < 1e-12) {
      continue; // Singular column, proceed gracefully
    }

    // Swap rows
    if (maxRow !== p) {
      const temp = M[p];
      M[p] = M[maxRow];
      M[maxRow] = temp;
    }

    // Eliminate below
    for (let i = p + 1; i < n; i++) {
      const factor = M[i][p] / M[p][p];
      for (let j = p; j <= n; j++) {
        M[i][j] -= factor * M[p][j];
      }
    }
  }

  // Back-substitution
  const X = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * X[j];
    }
    if (Math.abs(M[i][i]) > 1e-12) {
      X[i] = sum / M[i][i];
    } else {
      X[i] = 0;
    }
  }

  return X;
}
