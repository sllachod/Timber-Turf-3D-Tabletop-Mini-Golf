import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Compass,
  Crosshair,
  Eye,
  Flag,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HOLES } from '../game/holes';
import { CameraMode, GamePhase, HoleResult, HudSnapshot, SinkCalloutKind } from '../types/game';

interface GameHudProps {
  phase: GamePhase;
  hud: HudSnapshot;
  results: HoleResult[];
  lastSinkStrokes: number | null;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onSetCameraMode: (mode: CameraMode) => void;
  onToggleOrbitDrag: () => void;
  onResetLie: () => void;
  onRestartHole: () => void;
  onJumpHole: (index: number) => void;
  onNextHole: () => void;
  onOpenScorecard: () => void;
}

function getSinkCallout(strokes: number, par: number): { label: SinkCalloutKind; accent: string } {
  if (strokes === 1) return { label: 'HOLE IN ONE!', accent: 'text-[#f3cb63]' };
  const diff = strokes - par;
  if (diff <= -3) return { label: 'ALBATROSS!', accent: 'text-[#6ce098]' };
  if (diff === -2) return { label: 'EAGLE!', accent: 'text-[#6ce098]' };
  if (diff === -1) return { label: 'BIRDIE!', accent: 'text-[#6ce098]' };
  if (diff === 0) return { label: 'PAR', accent: 'text-[#f5efe2]' };
  if (diff === 1) return { label: 'BOGEY', accent: 'text-[#eba17e]' };
  if (diff === 2) return { label: 'DOUBLE BOGEY', accent: 'text-[#e67f67]' };
  return { label: diff === 3 ? '+3 OVER PAR' : 'OVER PAR', accent: 'text-[#e67f67]' };
}

function formatTotalDiff(results: HoleResult[]): string {
  const completed = results.filter((r) => r.strokes !== null);
  if (completed.length === 0) return 'E';
  const strokes = completed.reduce((a, r) => a + (r.strokes ?? 0), 0);
  const par = completed.reduce((a, r) => a + HOLES[r.holeId - 1].par, 0);
  const diff = strokes - par;
  if (diff === 0) return 'E';
  return diff > 0 ? `+${diff}` : String(diff);
}

export const GameHud: React.FC<GameHudProps> = ({
  phase,
  hud,
  results,
  lastSinkStrokes,
  muted,
  onToggleMute,
  onPause,
  onSetCameraMode,
  onToggleOrbitDrag,
  onResetLie,
  onRestartHole,
  onJumpHole,
  onNextHole,
  onOpenScorecard,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const totalDiffStr = formatTotalDiff(results);
  const powerPct = Math.round(hud.aimPower * 100);
  const sinkInfo =
    phase === 'hole-complete' && lastSinkStrokes !== null
      ? getSinkCallout(lastSinkStrokes, hud.par)
      : null;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-5">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Compact Course & Stroke Readout */}
        <div className="pointer-events-auto bg-[#1e1b17]/92 border border-[#efe7d6]/14 rounded-xl px-4 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#f7f1e3]">
            <Flag className="w-4 h-4 text-[#d94c3d] shrink-0" />
            <span className="font-mono-num">
              Hole {hud.holeId}/{HOLES.length}
            </span>
            <span className="text-[#8b7f6c]" aria-hidden="true">·</span>
            <span className="font-display font-semibold truncate max-w-[180px] sm:max-w-none">
              {hud.holeName}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2.5 text-xs text-[#cbbda4] font-mono-num">
            <span>Par {hud.par}</span>
            <span className="text-[#6d6354]" aria-hidden="true">·</span>
            <span className="text-[#f7f1e3] font-semibold">Strokes {hud.strokes}</span>
            <span className="text-[#6d6354]" aria-hidden="true">·</span>
            <span>Course {totalDiffStr}</span>
          </div>
        </div>

        {/* Top-Right Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenScorecard}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-[#1e1b17]/92 hover:bg-[#2a251f] border border-[#efe7d6]/14 text-xs font-medium text-[#f2ead9] transition-colors cursor-pointer whitespace-nowrap"
            title="View 9-Hole Scorecard"
          >
            <ClipboardList className="w-4 h-4 text-[#d4a353]" />
            <span className="hidden sm:inline">Scorecard</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#1e1b17]/92 hover:bg-[#2a251f] border border-[#efe7d6]/14 text-[#f2ead9] transition-colors cursor-pointer"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#d4a353]" /> : <Volume2 className="w-4 h-4 text-[#59b87c]" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#1e1b17]/92 hover:bg-[#2a251f] border border-[#efe7d6]/14 text-[#f2ead9] transition-colors cursor-pointer"
            aria-label="Pause"
            title="Pause (Esc)"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient Toast & Aiming Power Readout */}
      <div className="flex flex-col items-center gap-2 my-auto">
        {hud.toastMessage && (
          <div className="px-4 py-2 rounded-lg bg-[#1e1b17]/94 border border-[#e4b354]/35 text-xs font-medium text-[#f5e7c8] shadow-lg">
            {hud.toastMessage}
          </div>
        )}

        {/* Hole Complete Celebration Card */}
        {phase === 'hole-complete' && sinkInfo && lastSinkStrokes !== null && (
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl bg-[#1e1b17]/95 border border-[#efe7d6]/18 p-6 text-center shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
            <div className="text-xs font-medium text-[#cbbda4]">
              Hole {hud.holeId} · {hud.holeName}
            </div>
            <h2 className={`mt-1.5 font-display text-3xl font-bold tracking-tight ${sinkInfo.accent}`}>
              {sinkInfo.label}
            </h2>
            <div className="mt-3 flex items-center justify-center gap-4 text-sm font-mono-num text-[#e8dfd0]">
              <span>Strokes: {lastSinkStrokes}</span>
              <span className="text-[#6d6354]" aria-hidden="true">·</span>
              <span>Par: {hud.par}</span>
              <span className="text-[#6d6354]" aria-hidden="true">·</span>
              <span>Course: {totalDiffStr}</span>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onRestartHole}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#2a251f] hover:bg-[#363028] text-xs font-medium text-[#ebe2d0] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
              <button
                type="button"
                onClick={onNextHole}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[42px] rounded-xl bg-[#3d945f] hover:bg-[#47a86d] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{hud.holeIndex < HOLES.length - 1 ? 'Next Hole' : 'View Final Scorecard'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Center Collapsible Control Dock */}
      <div className="flex flex-col items-center">
        {/* Live Power Meter while dragging */}
        {hud.aiming && (
          <div className="mb-2.5 px-4 py-2 rounded-xl bg-[#1e1b17]/94 border border-[#efe7d6]/15 flex items-center gap-3 shadow-lg">
            <span className="text-xs font-medium text-[#cbbda4]">Shot Power</span>
            <div className="w-32 h-2 rounded bg-[#2d2821] overflow-hidden">
              <div
                className="h-full transition-colors"
                style={{
                  width: `${powerPct}%`,
                  backgroundColor:
                    powerPct < 45 ? '#59b87c' : powerPct < 80 ? '#e4b354' : '#e05d44',
                }}
              />
            </div>
            <span className="font-mono-num text-xs font-semibold text-[#f7f1e3] w-9 text-right">
              {powerPct}%
            </span>
          </div>
        )}

        {/* Dock Container */}
        <div
          className={`pointer-events-auto flex flex-col items-center transition-transform duration-200 ease-out ${
            dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
          }`}
        >
          {/* Collapse / Expand Handle */}
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg bg-[#1e1b17]/92 border border-b-0 border-[#efe7d6]/14 text-[11px] font-medium text-[#d4c8b2] hover:text-white cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
          </button>

          {/* Compact Dock Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#1e1b17]/94 border border-[#efe7d6]/14 shadow-[0_12px_32px_rgba(0,0,0,0.45)] max-w-[94vw]">
            {/* Hole Prev/Next */}
            <div className="flex items-center gap-1 pr-2 border-r border-[#efe7d6]/10">
              <button
                type="button"
                onClick={() => onJumpHole(Math.max(0, hud.holeIndex - 1))}
                disabled={hud.holeIndex === 0}
                className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#28231d] hover:bg-[#342e26] disabled:opacity-35 text-[#f0e8d7] transition-colors cursor-pointer disabled:cursor-default"
                title="Previous Hole"
                aria-label="Previous hole"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-1.5 text-xs font-mono-num text-[#d8ccb5]">
                H{hud.holeId}
              </span>
              <button
                type="button"
                onClick={() => onJumpHole(Math.min(HOLES.length - 1, hud.holeIndex + 1))}
                disabled={hud.holeIndex === HOLES.length - 1}
                className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#28231d] hover:bg-[#342e26] disabled:opacity-35 text-[#f0e8d7] transition-colors cursor-pointer disabled:cursor-default"
                title="Next Hole"
                aria-label="Next hole"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Camera View Switcher */}
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#15130f] border border-[#efe7d6]/8">
              {(['follow', 'overhead', 'overview'] as CameraMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onSetCameraMode(mode)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    hud.cameraMode === mode
                      ? 'bg-[#3d945f] text-white'
                      : 'text-[#cbbda4] hover:text-white'
                  }`}
                >
                  {mode === 'follow' ? 'Follow' : mode === 'overhead' ? 'Top' : 'Diorama'}
                </button>
              ))}
            </div>

            {/* Left-Drag Mode Toggle (Aim vs Orbit) */}
            <button
              type="button"
              onClick={onToggleOrbitDrag}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                hud.orbitDragMode
                  ? 'bg-[#d4a353] text-[#1a1611] font-semibold'
                  : 'bg-[#28231d] hover:bg-[#342e26] text-[#ebe2d0]'
              }`}
              title="Toggle Left-Drag between Aiming and Camera Orbit"
            >
              {hud.orbitDragMode ? (
                <>
                  <Compass className="w-3.5 h-3.5" />
                  <span>Orbit Drag</span>
                </>
              ) : (
                <>
                  <Crosshair className="w-3.5 h-3.5 text-[#59b87c]" />
                  <span>Aim Drag</span>
                </>
              )}
            </button>

            {/* Reset Lie & Restart Hole */}
            <div className="flex items-center gap-1.5 pl-1 border-l border-[#efe7d6]/10">
              <button
                type="button"
                onClick={onResetLie}
                disabled={hud.ballMoving || phase !== 'playing'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#28231d] hover:bg-[#342e26] disabled:opacity-40 text-xs font-medium text-[#ebe2d0] transition-colors cursor-pointer whitespace-nowrap"
                title="Reset ball to last lie (R)"
              >
                <Eye className="w-3.5 h-3.5 text-[#d4a353]" />
                <span className="hidden sm:inline">Reset Lie</span>
              </button>

              <button
                type="button"
                onClick={onRestartHole}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#28231d] hover:bg-[#342e26] text-xs font-medium text-[#ebe2d0] transition-colors cursor-pointer whitespace-nowrap"
                title="Restart current hole"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Restart</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
