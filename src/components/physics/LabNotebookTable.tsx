"use client";

import React, { useState } from "react";
import { Plus, Trash2, Edit3 } from "lucide-react";

interface LabNotebookTableProps {
  initialColumns?: string[];
  initialRows?: number;
  tableName?: string;
  onDataChange?: (columns: string[], rows: string[][]) => void;
}

export default function LabNotebookTable({
  initialColumns = ["Sl. No.", "Observation 1", "Observation 2", "Observation 3"],
  initialRows = 4,
  tableName = "Observation Table",
  onDataChange,
}: LabNotebookTableProps) {
  const [columns, setColumns] = useState<string[]>(initialColumns);
  const [rows, setRows] = useState<string[][]>(() =>
    Array.from({ length: initialRows }, (_, rowIdx) =>
      columns.map((_, colIdx) => (colIdx === 0 ? (rowIdx + 1).toString() : ""))
    )
  );

  React.useEffect(() => {
    onDataChange?.(columns, rows);
  }, [columns, rows, onDataChange]);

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
    const colName = `Col ${columns.length + 1}`;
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
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-xl w-full">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Edit3 className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">
            {tableName} (Student Observation Sheet)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addRow}
            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono rounded transition flex items-center gap-1 border border-zinc-700"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Row</span>
          </button>

          <button
            type="button"
            onClick={addColumn}
            className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono rounded transition flex items-center gap-1 border border-zinc-700"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Column</span>
          </button>

          <button
            type="button"
            onClick={clearAll}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-rose-400 transition"
            title="Clear Table Data"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editable Table Sheet */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse font-mono text-xs">
          <thead>
            <tr className="bg-zinc-950 border-b border-zinc-800">
              {columns.map((col, colIdx) => (
                <th key={colIdx} className="p-1.5 border border-zinc-800 text-left">
                  <input
                    type="text"
                    value={col}
                    onChange={(e) => handleHeaderChange(colIdx, e.target.value)}
                    className="w-full bg-transparent text-amber-300 font-bold focus:outline-none focus:bg-zinc-900 px-1 py-0.5 rounded"
                  />
                </th>
              ))}
              <th className="p-1.5 border border-zinc-800 w-10 text-center text-zinc-600">
                Del
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx} className="border-b border-zinc-800/80 hover:bg-zinc-800/20">
                {row.map((cell, colIdx) => (
                  <td key={colIdx} className="p-1 border border-zinc-800">
                    <input
                      type="text"
                      value={cell}
                      onChange={(e) => handleCellChange(rowIdx, colIdx, e.target.value)}
                      placeholder="—"
                      className="w-full bg-transparent text-zinc-200 focus:outline-none focus:bg-zinc-950 px-1.5 py-1 rounded text-xs"
                    />
                  </td>
                ))}
                <td className="p-1 border border-zinc-800 text-center">
                  <button
                    type="button"
                    onClick={() => removeRow(rowIdx)}
                    className="text-zinc-600 hover:text-rose-400 transition p-1"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-[10px] font-mono text-zinc-500 mt-2">
        Type observed readings directly into the cells. Click on any column header to rename it.
      </div>
    </div>
  );
}
