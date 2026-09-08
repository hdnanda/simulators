"use client";

import React, { useState } from "react";
import { Plus, Trash2, Edit3 } from "lucide-react";

interface ChemistryNotebookTableProps {
  initialColumns?: string[];
  initialRows?: number;
  tableName?: string;
  hintText?: string;
}

export default function ChemistryNotebookTable({
  initialColumns = ["Sl. No.", "Experiment / Test Performed", "Observation", "Inference"],
  initialRows = 5,
  tableName = "Observation & Inference Table",
  hintText = "Record your observations (precipitate color, gas, flame, smell) and inferences manually. No auto-fill is performed.",
}: ChemistryNotebookTableProps) {
  const [columns, setColumns] = useState<string[]>(initialColumns);
  const [rows, setRows] = useState<string[][]>(() =>
    Array.from({ length: initialRows }, (_, rowIdx) =>
      columns.map((_, colIdx) => (colIdx === 0 ? (rowIdx + 1).toString() : ""))
    )
  );

  const handleCellChange = (rowIdx: number, colIdx: number, val: string) => {
    setRows((prev) => {
      const next = prev.map((r) => [...r]);
      next[rowIdx][colIdx] = val;
      return next;
    });
  };

  const handleHeaderChange = (colIdx: number, val: string) => {
    setColumns((prev) => {
      const next = [...prev];
      next[colIdx] = val;
      return next;
    });
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      columns.map((_, colIdx) => (colIdx === 0 ? (prev.length + 1).toString() : "")),
    ]);
  };

  const removeRow = (rowIdx: number) => {
    setRows((prev) => prev.filter((_, idx) => idx !== rowIdx));
  };

  const addColumn = () => {
    const colName = `Column ${columns.length + 1}`;
    setColumns((prev) => [...prev, colName]);
    setRows((prev) => prev.map((r) => [...r, ""]));
  };

  const clearAll = () => {
    setRows(
      Array.from({ length: initialRows }, (_, rowIdx) =>
        columns.map((_, colIdx) => (colIdx === 0 ? (rowIdx + 1).toString() : ""))
      )
    );
  };

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-4 shadow-2xl w-full">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Edit3 className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
            {tableName}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
            STUDENT LOGBOOK
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addRow}
            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono rounded transition flex items-center gap-1 border border-zinc-700 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Row</span>
          </button>

          <button
            type="button"
            onClick={addColumn}
            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono rounded transition flex items-center gap-1 border border-zinc-700 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Column</span>
          </button>

          <button
            type="button"
            onClick={clearAll}
            className="p-1.5 rounded bg-zinc-800 hover:bg-rose-950/60 hover:text-rose-400 text-zinc-400 transition border border-zinc-700"
            title="Clear Table Data"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editable Table Sheet */}
      <div className="overflow-x-auto border border-zinc-800 rounded-lg">
        <table className="w-full border-collapse font-mono text-xs">
          <thead>
            <tr className="bg-zinc-950 border-b border-zinc-800">
              {columns.map((col, colIdx) => (
                <th key={colIdx} className="p-2 border-r border-zinc-800 text-left last:border-r-0">
                  <input
                    type="text"
                    value={col}
                    onChange={(e) => handleHeaderChange(colIdx, e.target.value)}
                    className="w-full bg-transparent text-amber-300 font-bold focus:outline-none focus:bg-zinc-900/80 px-1 py-0.5 rounded transition"
                  />
                </th>
              ))}
              <th className="p-2 border-l border-zinc-800 w-10 text-center text-zinc-600">
                Del
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="text-center py-4 text-zinc-500 italic font-mono text-xs">
                  No rows. Click &quot;Add Row&quot; above to begin entering experimental observations.
                </td>
              </tr>
            ) : (
              rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="border-b border-zinc-800/80 hover:bg-zinc-800/30 transition-colors">
                  {row.map((cell, colIdx) => (
                    <td key={colIdx} className="p-1.5 border-r border-zinc-800 last:border-r-0">
                      <input
                        type="text"
                        value={cell}
                        onChange={(e) => handleCellChange(rowIdx, colIdx, e.target.value)}
                        placeholder="—"
                        className="w-full bg-transparent text-zinc-200 focus:outline-none focus:bg-zinc-950/90 px-1.5 py-1 rounded text-xs placeholder:text-zinc-700"
                      />
                    </td>
                  ))}
                  <td className="p-1.5 border-l border-zinc-800 text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(rowIdx)}
                      className="text-zinc-600 hover:text-rose-400 transition p-1"
                      title="Delete row"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="text-[10px] font-mono text-zinc-500 mt-2 flex items-center justify-between">
        <span>{hintText}</span>
        <span className="text-zinc-600">{rows.length} rows recorded</span>
      </div>
    </div>
  );
}
