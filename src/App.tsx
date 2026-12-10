import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './game/audio';
import { GolfEngine } from './game/GolfEngine';
import { HOLES } from './game/holes';
import { GameHud } from './components/GameHud';
import { ScorecardModal } from './components/ScorecardModal';
import { TitleOverlay } from './components/TitleOverlay';
import { CameraMode, GamePhase, HoleResult, HudSnapshot } from './types/game';

function createInitialResults(): HoleResult[] {
  return HOLES.map((h) => ({
    holeId: h.id,
    par: h.par,
    strokes: null,
  }));
}

const INITIAL_HUD: HudSnapshot = {
  holeIndex: 0,
  holeId: HOLES[0].id,
  holeName: HOLES[0].name,
  holeSubtitle: HOLES[0].subtitle,
  par: HOLES[0].par,
  strokes: 0,
  ballMoving: false,
  aiming: false,
  aimPower: 0,
  cameraMode: 'follow',
  orbitDragMode: false,
  toastMessage: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GolfEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [results, setResults] = useState<HoleResult[]>(createInitialResults);
  const [lastSinkStrokes, setLastSinkStrokes] = useState<number | null>(null);
  const [showScorecard, setShowScorecard] = useState(false);
  const [muted, setMuted] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new GolfEngine(container, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onHoleSunk: (holeIdx, strokes) => {
        setLastSinkStrokes(strokes);
        setResults((prev) =>
          prev.map((item, idx) =>
            idx === holeIdx ? { ...item, strokes } : item
          )
        );
        setPhase('hole-complete');
      },
      onWebGlError: () => {
        setWebglError(true);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global keyboard shortcuts for Title / Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        soundEngine.unlock();
        engineRef.current?.loadHole(0, false);
        engineRef.current?.setPhase('playing');
        setPhase('playing');
      } else if (e.code === 'Escape') {
        if (showScorecard) {
          setShowScorecard(false);
          if (phaseRef.current === 'paused') {
            engineRef.current?.setPhase('playing');
            setPhase('playing');
          }
        } else if (phaseRef.current === 'playing' && !hud.aiming) {
          engineRef.current?.setPhase('paused');
          setPhase('paused');
          setShowScorecard(true);
        } else if (phaseRef.current === 'paused') {
          setShowScorecard(false);
          engineRef.current?.setPhase('playing');
          setPhase('playing');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showScorecard, hud.aiming]);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  }, [muted]);

  const handleStartCourse = useCallback((startHoleIdx = 0) => {
    soundEngine.unlock();
    setResults(createInitialResults());
    setLastSinkStrokes(null);
    setShowScorecard(false);
    engineRef.current?.loadHole(startHoleIdx, false);
    engineRef.current?.setPhase('playing');
    setPhase('playing');
  }, []);

  const handleJumpHole = useCallback((holeIdx: number) => {
    setLastSinkStrokes(null);
    setShowScorecard(false);
    engineRef.current?.loadHole(holeIdx, false);
    engineRef.current?.setPhase('playing');
    setPhase('playing');
  }, []);

  const handleNextHole = useCallback(() => {
    if (hud.holeIndex < HOLES.length - 1) {
      handleJumpHole(hud.holeIndex + 1);
    } else {
      setPhase('course-complete');
      engineRef.current?.setPhase('course-complete');
      setShowScorecard(true);
    }
  }, [hud.holeIndex, handleJumpHole]);

  const handleRestartHole = useCallback(() => {
    setLastSinkStrokes(null);
    engineRef.current?.restartHole();
    engineRef.current?.setPhase('playing');
    setPhase('playing');
  }, []);

  const handleReturnToTitle = useCallback(() => {
    setShowScorecard(false);
    setLastSinkStrokes(null);
    engineRef.current?.loadHole(0, false);
    engineRef.current?.setPhase('title');
    setPhase('title');
  }, []);

  const handleSetCameraMode = useCallback((mode: CameraMode) => {
    engineRef.current?.setCameraMode(mode);
  }, []);

  const handleToggleOrbitDrag = useCallback(() => {
    engineRef.current?.setOrbitDragMode(!hud.orbitDragMode);
  }, [hud.orbitDragMode]);

  const handleResetLie = useCallback(() => {
    engineRef.current?.resetBallToLie();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.setPhase('paused');
    setPhase('paused');
    setShowScorecard(true);
  }, []);

  const handleResumeFromModal = useCallback(() => {
    setShowScorecard(false);
    if (phase === 'paused') {
      engineRef.current?.setPhase('playing');
      setPhase('playing');
    }
  }, [phase]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#181613]">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* WebGL Graceful Fallback */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#181613] text-center">
          <div className="max-w-md rounded-2xl bg-[#221e19] border border-[#efe7d6]/16 p-6">
            <h1 className="font-display text-2xl font-bold text-[#f7f1e3]">
              Timber &amp; Turf
            </h1>
            <p className="mt-2 text-sm text-[#cbbda4]">
              3D rendering is unavailable in this browser session. Please enable hardware acceleration or WebGL to play the 9-hole diorama course.
            </p>
          </div>
        </div>
      )}

      {/* Title Screen */}
      {phase === 'title' && !webglError && (
        <TitleOverlay
          onStartCourse={handleStartCourse}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* In-Game HUD */}
      {phase !== 'title' && !webglError && (
        <GameHud
          phase={phase}
          hud={hud}
          results={results}
          lastSinkStrokes={lastSinkStrokes}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onSetCameraMode={handleSetCameraMode}
          onToggleOrbitDrag={handleToggleOrbitDrag}
          onResetLie={handleResetLie}
          onRestartHole={handleRestartHole}
          onJumpHole={handleJumpHole}
          onNextHole={handleNextHole}
          onOpenScorecard={() => setShowScorecard(true)}
        />
      )}

      {/* Scorecard / Pause / Final Course Summary Modal */}
      {showScorecard && !webglError && (
        <ScorecardModal
          title={
            phase === 'course-complete'
              ? 'Final 9-Hole Scorecard'
              : phase === 'paused'
                ? 'Course Paused'
                : 'Course Scorecard'
          }
          results={results}
          currentHoleIndex={hud.holeIndex}
          isFinal={phase === 'course-complete'}
          onClose={phase === 'course-complete' ? undefined : handleResumeFromModal}
          onRestartCourse={() => handleStartCourse(0)}
          onReturnToTitle={handleReturnToTitle}
          onSelectHole={phase === 'course-complete' ? undefined : handleJumpHole}
        />
      )}
    </div>
  );
}
