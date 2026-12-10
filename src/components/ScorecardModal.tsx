import React from 'react';
import { RotateCcw, Trophy, X } from 'lucide-react';
import { HOLES } from '../game/holes';
import { HoleResult } from '../types/game';

interface ScorecardModalProps {
  title: string;
  results: HoleResult[];
  currentHoleIndex: number;
  isFinal: boolean;
  onClose?: () => void;
  onRestartCourse: () => void;
  onReturnToTitle: () => void;
  onSelectHole?: (idx: number) => void;
}

function formatDiff(diff: number): string {
  if (diff === 0) return 'E';
  return diff > 0 ? `+${diff}` : String(diff);
}

export const ScorecardModal: React.FC<ScorecardModalProps> = ({
  title,
  results,
  currentHoleIndex,
  isFinal,
  onClose,
  onRestartCourse,
  onReturnToTitle,
  onSelectHole,
}) => {
  const totalPar = HOLES.reduce((acc, h) => acc + h.par, 0);
  const completedStrokes = results.reduce((acc, r) => acc + (r.strokes ?? 0), 0);
  const completedPar = results.reduce(
    (acc, r, idx) => acc + (r.strokes !== null ? HOLES[idx].par : 0),
    0
  );
  const holesCompleted = results.filter((r) => r.strokes !== null).length;
  const totalDiff = completedStrokes - completedPar;
  const holeInOnes = results.filter((r) => r.strokes === 1).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#14120f]/80">
      <div className="w-full max-w-2xl rounded-2xl bg-[#1f1c17] border border-[#efe7d6]/16 shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#efe7d6]/10">
          <div className="flex items-center gap-3">
            {isFinal && <Trophy className="w-5 h-5 text-[#e4b354]" />}
            <div>
              <h2 className="font-display text-xl font-bold text-[#f7f1e3]">{title}</h2>
              <p className="text-xs text-[#bfb39c] mt-0.5">
                {holesCompleted} of {HOLES.length} holes completed
                <span className="mx-1.5" aria-hidden="true">·</span>
                Course Par <span className="font-mono-num">{totalPar}</span>
                {holeInOnes > 0 && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="text-[#e4b354] font-medium">
                      {holeInOnes} Hole-in-One{holeInOnes > 1 ? 's' : ''}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#29251e] hover:bg-[#342f26] text-[#e5dcc9] transition-colors cursor-pointer"
              aria-label="Close scorecard"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 9-Hole Scorecard Table */}
        <div className="p-5 overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="border-b border-[#efe7d6]/12 text-xs text-[#b7aa92]">
                <th className="py-2 px-2 text-left font-medium">Hole</th>
                {HOLES.map((h, idx) => (
                  <th key={h.id} className="py-2 px-2 font-mono-num font-semibold">
                    {onSelectHole ? (
                      <button
                        type="button"
                        onClick={() => onSelectHole(idx)}
                        className={`w-7 h-7 rounded-md transition-colors cursor-pointer ${
                          idx === currentHoleIndex
                            ? 'bg-[#3d945f] text-white'
                            : 'hover:bg-[#2d2820] text-[#f0e8d7]'
                        }`}
                        title={`Play Hole ${h.id}: ${h.name}`}
                      >
                        {h.id}
                      </button>
                    ) : (
                      <span className="text-[#f0e8d7]">{h.id}</span>
                    )}
                  </th>
                ))}
                <th className="py-2 px-3 font-semibold text-[#e4b354] border-l border-[#efe7d6]/10">Tot</th>
              </tr>
            </thead>
            <tbody className="font-mono-num text-sm">
              <tr className="border-b border-[#efe7d6]/8 text-[#c9bda6]">
                <td className="py-2.5 px-2 text-left font-sans text-xs font-medium">Par</td>
                {HOLES.map((h) => (
                  <td key={h.id} className="py-2.5 px-2">
                    {h.par}
                  </td>
                ))}
                <td className="py-2.5 px-3 font-semibold text-[#f5efe2] border-l border-[#efe7d6]/10">
                  {totalPar}
                </td>
              </tr>
              <tr className="border-b border-[#efe7d6]/8">
                <td className="py-3 px-2 text-left font-sans text-xs font-medium text-[#e9e0ce]">Score</td>
                {results.map((r, idx) => {
                  const s = r.strokes;
                  const par = HOLES[idx].par;
                  if (s === null) {
                    return (
                      <td key={r.holeId} className="py-3 px-2 text-[#6b6254]">
                        —
                      </td>
                    );
                  }
                  const diff = s - par;
                  // Classic golf notation: circle for under par, square for over par
                  const badgeClass =
                    s === 1
                      ? 'inline-flex items-center justify-center w-7 h-7 rounded-full border-2 border-[#e4b354] text-[#f5d076] font-bold'
                      : diff <= -2
                        ? 'inline-flex items-center justify-center w-7 h-7 rounded-full border-2 border-[#4db877] text-[#6ce098] font-bold'
                        : diff === -1
                          ? 'inline-flex items-center justify-center w-7 h-7 rounded-full border border-[#4db877] text-[#6ce098] font-semibold'
                          : diff === 0
                            ? 'text-[#f5efe2] font-semibold'
                            : 'inline-flex items-center justify-center w-7 h-7 rounded border border-[#d47a5e] text-[#eda087]';
                  return (
                    <td key={r.holeId} className="py-3 px-2">
                      <span className={badgeClass}>{s}</span>
                    </td>
                  );
                })}
                <td className="py-3 px-3 font-bold text-[#f7f1e3] border-l border-[#efe7d6]/10">
                  {holesCompleted > 0 ? completedStrokes : '—'}
                </td>
              </tr>
              <tr className="text-xs">
                <td className="py-2 px-2 text-left font-sans text-[#b7aa92]">+/−</td>
                {results.map((r, idx) => {
                  if (r.strokes === null) {
                    return (
                      <td key={r.holeId} className="py-2 px-2 text-[#6b6254]">
                        ·
                      </td>
                    );
                  }
                  const d = r.strokes - HOLES[idx].par;
                  return (
                    <td
                      key={r.holeId}
                      className={`py-2 px-2 font-semibold ${
                        d < 0 ? 'text-[#5cc987]' : d > 0 ? 'text-[#e5896b]' : 'text-[#c9bda6]'
                      }`}
                    >
                      {formatDiff(d)}
                    </td>
                  );
                })}
                <td
                  className={`py-2 px-3 font-bold border-l border-[#efe7d6]/10 ${
                    totalDiff < 0
                      ? 'text-[#5cc987]'
                      : totalDiff > 0
                        ? 'text-[#e5896b]'
                        : 'text-[#f5efe2]'
                  }`}
                >
                  {holesCompleted > 0 ? formatDiff(totalDiff) : 'E'}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Hole Legend */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#a99c85]">
            <div className="flex items-center gap-4">
              <span>Circle: Under Par</span>
              <span>Gold Ring: Hole-in-One</span>
              <span>Square: Over Par</span>
            </div>
            {onSelectHole && <span>Click any hole number to jump</span>}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#181511] border-t border-[#efe7d6]/10">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRestartCourse}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#29251e] hover:bg-[#353027] text-xs font-medium text-[#f0e8d7] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart Course</span>
            </button>
            <button
              type="button"
              onClick={onReturnToTitle}
              className="inline-flex items-center px-4 py-2.5 min-h-[40px] rounded-lg bg-[#29251e] hover:bg-[#353027] text-xs font-medium text-[#d4c8b2] transition-colors cursor-pointer whitespace-nowrap"
            >
              Main Title
            </button>
          </div>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center px-5 py-2.5 min-h-[40px] rounded-lg bg-[#3d945f] hover:bg-[#47a86d] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Resume Play
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestartCourse}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] rounded-lg bg-[#3d945f] hover:bg-[#47a86d] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Play Again</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
