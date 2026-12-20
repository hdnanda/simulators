export type ExperimentId =
  | "exp1_resistivity"
  | "exp2_meter_bridge"
  | "exp3_series_parallel"
  | "exp4_galvanometer"
  | "exp5_galvanometer_conversion"
  | "exp7_pn_diode"
  | "exp8_concave_mirror"
  | "exp9_convex_lens"
  | "exp10_convex_mirror"
  | "exp11_concave_lens"
  | "exp12_prism_deviation"
  | "exp13_liquid_refractive_index";

export interface MaterialOption {
  id: string;
  name: string;
  nominalResistivity: number; // in Ohm*m (e.g. 1.1e-6 for Nichrome)
  defaultLengthCm: number;
  defaultDiameterMm: number;
  color: string;
  description: string;
}

export interface ReadingExp1 {
  id: string;
  slNo: number;
  rheostatPosition: number; // 0-100%
  currentAmps: number;
  voltageVolts: number;
  studentCurrent?: number;
  studentVoltage?: number;
}

export interface MeterBridgeReading {
  id: string;
  slNo: number;
  knownR: number; // Ohms
  balanceLengthCm: number; // cm
  calculatedX: number; // Ohms
}

export interface CombinationReading {
  id: string;
  type: "R1" | "R2" | "Series" | "Parallel";
  label: string;
  knownR: number;
  balanceLengthCm: number;
  measuredResistance: number;
  theoreticalResistance?: number;
}

export interface GalvanometerReading {
  id: string;
  trialNo: number;
  emf: number; // Volts
  highR: number; // Ohms
  deflectionTheta: number; // divisions
  shuntS: number; // Ohms
  halfDeflectionTheta: number; // divisions
  calculatedG: number; // Ohms
  calculatedK: number; // A/div
}

export interface VivaQuestion {
  question: string;
  answer: string;
  category?: string;
}

export interface PrecautionItem {
  id: string;
  text: string;
}
