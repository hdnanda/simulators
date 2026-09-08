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

export interface ComponentBranch {
  id: string;
  type: "resistor" | "voltage_source" | "meter_ammeter" | "meter_voltmeter" | "meter_galvanometer" | "switch";
  termA: string; // e.g. "battery_123:pos"
  termB: string; // e.g. "battery_123:neg"
  nodeA?: number; // positive or terminal 1 node index
  nodeB?: number; // negative or terminal 2 node index
  resistance?: number;
  voltage?: number;
  internalR?: number;
  isOpen?: boolean;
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

  const numNodes = nextNodeId; // node 0 is reference, nodes 1 to numNodes-1 are unknowns

  if (numNodes <= 1) {
    return result;
  }

  // 2. Setup MNA System: [G  B] [v] = [i]
  //                      [C  D] [j]   [e]
  // Dimensions: (numNodes - 1) + numIdealVoltageSources
  const idealSources = voltageSources.filter(
    (vs) => !vs.internalR || vs.internalR <= 0.01
  );
  const m = idealSources.length;
  const n = numNodes - 1;
  const size = n + m;

  const A: number[][] = Array.from({ length: size }, () =>
    new Array(size).fill(0)
  );
  const Z: number[] = new Array(size).fill(0);

  // Helper to add conductance between nodes u and v
  const addConductance = (u: number, v: number, g: number) => {
    if (u === v) return;
    if (u > 0) A[u - 1][u - 1] += g;
    if (v > 0) A[v - 1][v - 1] += g;
    if (u > 0 && v > 0) {
      A[u - 1][v - 1] -= g;
      A[v - 1][u - 1] -= g;
    }
  };

  // Stamp passive branches (Resistors, Meters, Switches)
  branches.forEach((b) => {
    if (b.type === "voltage_source") return;

    let r = b.resistance ?? 1;
    if (b.type === "switch") {
      r = b.isOpen ? 1e9 : 0.005; // 5 milliohms closed, 1 Gigaohm open
    } else if (b.type === "meter_ammeter") {
      r = 0.05; // 0.05 Ohm shunt
    } else if (b.type === "meter_voltmeter") {
      r = 10000; // 10 kOhm high resistance
    } else if (b.type === "meter_galvanometer") {
      r = b.resistance || 80; // ~80 Ohm coil
    }

    if (b.isOpen) {
      r = 1e9;
    }

    const g = 1 / Math.max(r, 0.001);
    addConductance(b.nodeA ?? 0, b.nodeB ?? 0, g);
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
      addConductance(u, v, g);
      // Norton equivalent current injection: I = E / r
      const inVal = (vs.voltage || 0) * g;
      if (u > 0) Z[u - 1] += inVal;
      if (v > 0) Z[v - 1] -= inVal;
    } else {
      // Ideal source MNA stamp
      const rIdx = n + idealIdx;
      idealIdx++;
      if (u > 0) {
        A[u - 1][rIdx] += 1;
        A[rIdx][u - 1] += 1;
      }
      if (v > 0) {
        A[v - 1][rIdx] -= 1;
        A[rIdx][v - 1] -= 1;
      }
      Z[rIdx] = vs.voltage || 0;
    }
  });

  // Regularize diagonal to prevent singular matrix on disconnected nodes
  for (let i = 0; i < n; i++) {
    A[i][i] += 1e-9;
  }

  // 3. Solve Linear System using Gaussian Elimination with Partial Pivoting
  const X = solveLinearSystem(A, Z, size);

  if (!X) {
    return result; // Singular or unconnected
  }

  // Node voltages (Node 0 is Ground = 0V)
  const nodeVoltages = [0];
  for (let i = 0; i < n; i++) {
    nodeVoltages.push(X[i]);
  }
  result.nodeVoltages = nodeVoltages;

  // 4. Calculate Branch Currents & Meter Readings
  branches.forEach((b) => {
    const u = b.nodeA ?? 0;
    const v = b.nodeB ?? 0;
    const vA = nodeVoltages[u] || 0;
    const vB = nodeVoltages[v] || 0;
    const vDrop = vA - vB; // Positive means A is higher potential than B

    let r = b.resistance ?? 1;
    if (b.type === "meter_ammeter") r = 0.05;
    else if (b.type === "meter_voltmeter") r = 10000;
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
