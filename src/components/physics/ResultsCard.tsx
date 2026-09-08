"use client";

import React from "react";
import { Award, AlertTriangle, CheckCircle, Flame } from "lucide-react";

interface ResultsCardProps {
  title: string;
  unit: string;
  studentValue: number | null;
  trueValue: number;
  label?: string;
  notes?: string;
  secondaryComparison?: {
    label: string;
    studentValue: number;
    trueValue: number;
    unit: string;
  };
}

export default function ResultsCard({
  title,
  unit,
  studentValue,
  trueValue,
  label = "Experimental Value",
  notes,
  secondaryComparison,
}: ResultsCardProps) {
  if (studentValue === null || isNaN(studentValue)) {
    return (
      <div className="bg-zinc-900 border border-dashed border-zinc-800 rounded-xl p-4 text-center text-zinc-500 text-xs font-mono">
        Record experimental observations above to generate the final result and accuracy comparison.
      </div>
    );
  }

  // Percentage error = (|student - true| / true) * 100
  const percentageError = (Math.abs(studentValue - trueValue) / (Math.abs(trueValue) || 1)) * 100;

  // Error color classification:
  // Green: <= 3.5%
  // Amber: 3.5% - 7%
  // Rose: > 7%
  const isExcellent = percentageError <= 3.5;
  const isAcceptable = percentageError > 3.5 && percentageError <= 7.0;

  return (
    <div
      className={`border rounded-xl p-4 shadow-lg w-full transition-all ${
        isExcellent
          ? "bg-emerald-950/20 border-emerald-500/40"
          : isAcceptable
          ? "bg-amber-950/20 border-amber-500/40"
          : "bg-rose-950/20 border-rose-500/40"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Award
            className={`w-5 h-5 ${
              isExcellent ? "text-emerald-400" : isAcceptable ? "text-amber-400" : "text-rose-400"
            }`}
          />
          <span className="text-sm font-mono font-bold uppercase tracking-wider text-zinc-100">
            {title}
          </span>
        </div>

        <div
          className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold flex items-center gap-1.5 border ${
            isExcellent
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              : isAcceptable
              ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
              : "bg-rose-500/10 text-rose-400 border-rose-500/30"
          }`}
        >
          {isExcellent ? (
            <CheckCircle className="w-3.5 h-3.5" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5" />
          )}
          <span>
            {isExcellent
              ? "Acceptable Lab Precision (≤ 3.5%)"
              : isAcceptable
              ? "Moderate Deviation (3.5% - 7%)"
              : "High Error (> 7%)"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-3">
        <div className="bg-zinc-950/80 p-3 rounded-lg border border-zinc-800/80">
          <span className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
            Your {label}
          </span>
          <div className="text-base font-mono font-bold text-zinc-100">
            {studentValue < 0.001 ? studentValue.toExponential(3) : studentValue.toFixed(3)}{" "}
            <span className="text-xs text-zinc-400 font-normal">{unit}</span>
          </div>
        </div>

        <div className="bg-zinc-950/80 p-3 rounded-lg border border-zinc-800/80">
          <span className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
            Simulator True Value
          </span>
          <div className="text-base font-mono font-bold text-zinc-300">
            {trueValue < 0.001 ? trueValue.toExponential(3) : trueValue.toFixed(3)}{" "}
            <span className="text-xs text-zinc-400 font-normal">{unit}</span>
          </div>
        </div>

        <div
          className={`p-3 rounded-lg border ${
            isExcellent
              ? "bg-emerald-950/40 border-emerald-800/50"
              : isAcceptable
              ? "bg-amber-950/40 border-amber-800/50"
              : "bg-rose-950/40 border-rose-800/50"
          }`}
        >
          <span className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">
            Percentage Error (|Δ| / True)
          </span>
          <div
            className={`text-lg font-mono font-bold ${
              isExcellent ? "text-emerald-400" : isAcceptable ? "text-amber-400" : "text-rose-400"
            }`}
          >
            {percentageError.toFixed(2)}%
          </div>
        </div>
      </div>

      {secondaryComparison && (
        <div className="mt-3 pt-2.5 border-t border-zinc-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-zinc-950/60 p-2.5 rounded border border-zinc-800">
            <span className="text-[10px] font-mono uppercase text-zinc-400 block">
              {secondaryComparison.label} (Observed)
            </span>
            <span className="font-mono font-bold text-sm text-zinc-200">
              {secondaryComparison.studentValue < 0.001
                ? secondaryComparison.studentValue.toExponential(3)
                : secondaryComparison.studentValue.toFixed(3)}{" "}
              {secondaryComparison.unit}
            </span>
          </div>

          <div className="bg-zinc-950/60 p-2.5 rounded border border-zinc-800">
            <span className="text-[10px] font-mono uppercase text-zinc-400 block">
              {secondaryComparison.label} (True)
            </span>
            <span className="font-mono font-bold text-sm text-zinc-300">
              {secondaryComparison.trueValue < 0.001
                ? secondaryComparison.trueValue.toExponential(3)
                : secondaryComparison.trueValue.toFixed(3)}{" "}
              {secondaryComparison.unit}
            </span>
          </div>

          <div className="bg-zinc-950/60 p-2.5 rounded border border-zinc-800">
            <span className="text-[10px] font-mono uppercase text-zinc-400 block">
              Secondary % Error
            </span>
            <span className="font-mono font-bold text-sm text-amber-400">
              {(
                (Math.abs(secondaryComparison.studentValue - secondaryComparison.trueValue) /
                  secondaryComparison.trueValue) *
                100
              ).toFixed(2)}
              %
            </span>
          </div>
        </div>
      )}

      {notes && (
        <div className="mt-2 text-[11px] font-sans text-zinc-400 leading-relaxed">
          {notes}
        </div>
      )}
    </div>
  );
}
