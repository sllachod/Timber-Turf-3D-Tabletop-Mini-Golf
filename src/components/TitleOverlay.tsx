import React from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { HOLES } from '../game/holes';

interface TitleOverlayProps {
  onStartCourse: (startHoleIndex?: number) => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  onStartCourse,
  muted,
  onToggleMute,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Measured perimeter gradient scrims leaving central 3D diorama crisp */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(24,22,19,0.08) 25%, rgba(24,22,19,0.72) 100%)',
        }}
      />

      {/* Top subtle action row */}
      <div className="relative z-10 flex items-center justify-between px-6 pt-5">
        <div className="text-xs tracking-wide text-[#dcd2be]/85 font-medium">
          <span>Nine Handcrafted Diorama Holes</span>
          <span className="mx-2 text-[#c89d54]" aria-hidden="true">·</span>
          <span className="font-mono-num">Par 29</span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#1f1c18]/90 border border-[#efe7d6]/15 text-xs font-medium text-[#f5efe2] hover:bg-[#2a2620] transition-colors cursor-pointer"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-[#d4a353]" /> : <Volume2 className="w-4 h-4 text-[#59b87c]" />}
          <span>{muted ? 'Muted' : 'Sound On'}</span>
        </button>
      </div>

      {/* Bespoke inline SVG Title Lockup & Primary CTA */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 my-auto">
        <div className="max-w-xl w-full flex flex-col items-center">
          {/* Bespoke Inline SVG Title Crest */}
          <svg
            viewBox="0 0 460 148"
            className="w-[min(440px,88vw)] h-auto drop-shadow-[0_6px_22px_rgba(0,0,0,0.65)]"
            role="img"
            aria-label="Timber and Turf Mini-Golf"
          >
            {/* Brass architectural crest rule */}
            <line x1="56" y1="22" x2="188" y2="22" stroke="#d4a353" strokeWidth="1.5" strokeOpacity="0.7" />
            <line x1="272" y1="22" x2="404" y2="22" stroke="#d4a353" strokeWidth="1.5" strokeOpacity="0.7" />

            {/* Flagstick & Golf Ball Emblem */}
            <g transform="translate(230, 22)">
              <circle cx="0" cy="0" r="14" fill="#1e1b17" stroke="#d4a353" strokeWidth="1.5" />
              <line x1="-2" y1="8" x2="-2" y2="-9" stroke="#f5efe2" strokeWidth="1.8" strokeLinecap="round" />
              <polygon points="-1,-9 9,-5 -1,-1" fill="#d94c3d" />
              <circle cx="5" cy="6" r="3.4" fill="#fbf6eb" />
            </g>

            {/* Editorial Display Title */}
            <text
              x="230"
              y="88"
              textAnchor="middle"
              fill="#f8f2e4"
              style={{
                fontFamily: '"Fraunces", Georgia, serif',
                fontWeight: 700,
                fontSize: '54px',
                letterSpacing: '-0.02em',
              }}
            >
              Timber &amp; Turf
            </text>

            {/* Subtitle */}
            <text
              x="230"
              y="120"
              textAnchor="middle"
              fill="#d9cdb6"
              style={{
                fontFamily: '"Plus Jakarta Sans", sans-serif',
                fontWeight: 500,
                fontSize: '14px',
                letterSpacing: '0.16em',
              }}
            >
              TABLETOP MINIATURE GOLF
            </text>

            {/* Bottom accent line */}
            <line x1="120" y1="138" x2="340" y2="138" stroke="#47a069" strokeWidth="2" strokeOpacity="0.85" />
          </svg>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={() => onStartCourse(0)}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 min-h-[48px] rounded-xl bg-[#3d945f] hover:bg-[#46a86d] active:scale-[0.98] text-[#fbf8f1] font-semibold text-base shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play 9-Hole Course</span>
            </button>
          </div>

          {/* Direct Hole Jump Selector */}
          <div className="mt-5 pointer-events-auto bg-[#1b1814]/90 border border-[#efe7d6]/12 rounded-xl px-3.5 py-2.5">
            <div className="text-[11px] text-[#cbbda4] mb-2 text-center font-medium">
              Jump directly to any diorama hole
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {HOLES.map((hole, idx) => (
                <button
                  key={hole.id}
                  type="button"
                  onClick={() => onStartCourse(idx)}
                  title={`Hole ${hole.id}: ${hole.name} (Par ${hole.par})`}
                  className="w-9 h-9 rounded-lg bg-[#27231d] hover:bg-[#3d945f] text-[#f4ede0] text-xs font-mono-num font-semibold border border-[#efe7d6]/10 transition-colors cursor-pointer"
                >
                  {hole.id}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Single flat control-hint line at bottom */}
      <div className="relative z-10 pb-5 px-6 text-center">
        <p className="text-xs text-[#dfd4be]/85 tracking-wide">
          Drag to Aim &amp; Shoot
          <span className="mx-2 text-[#c89d54]" aria-hidden="true">·</span>
          Right-Drag or Q / E Orbit Camera
          <span className="mx-2 text-[#c89d54]" aria-hidden="true">·</span>
          Scroll Zoom
          <span className="mx-2 text-[#c89d54]" aria-hidden="true">·</span>
          R Reset Lie
          <span className="mx-2 text-[#c89d54]" aria-hidden="true">·</span>
          Esc Pause
        </p>
      </div>
    </div>
  );
};
