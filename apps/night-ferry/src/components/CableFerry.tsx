import { useReducedMotion, useThemeColors } from '@x10/shared/ui';

import type { DerivedItem, WatchGap } from '../domain/rules';
import type { Watch } from '../model';

export type FerryLens = 'severity' | 'hops' | 'system' | 'ack' | 'raisedBy';

export interface CableFerryProps {
  outgoing: Watch | null;
  incoming: Watch | null;
  items: DerivedItem[];
  gaps: WatchGap[];
  lens: FerryLens;
  viewAs: 'outgoing' | 'incoming' | 'manager';
  focusedItemId: string | null;
  onSelectItem: (id: string) => void;
}

const SYSTEM_COLORS: Record<string, string> = {
  'Batch-ETL': '#0284c7',
  'Auth-Edge': '#7c3aed',
  'Payments-GW': '#d97706',
  'Telemetry-Ingest': '#0d9488',
  'Billing-Sync': '#4f46e5',
};

export function CableFerry({
  outgoing,
  incoming,
  items,
  gaps,
  lens,
  viewAs,
  focusedItemId,
  onSelectItem,
}: CableFerryProps) {
  const reducedMotion = useReducedMotion();
  const colors = useThemeColors();
  const isDark = colors.dark;

  const skyTop = isDark ? '#07131e' : '#cfe2ee';
  const skyBot = isDark ? '#0e2436' : '#e8f1f6';
  const waterTop = isDark ? '#0b1d2c' : '#a8cadc';
  const waterBot = isDark ? '#081521' : '#8cb6cc';
  const bankFill = isDark ? '#162736' : '#dce7ee';
  const hutFill = isDark ? '#1e3345' : '#334e64';
  const textFill = isDark ? '#e2e8f0' : '#0f172a';
  const mutedFill = isDark ? '#94a3b8' : '#475569';

  const getCrateColor = (d: DerivedItem): string => {
    if (lens === 'severity') {
      if (d.displaySeverity === 'critical') return '#b45309';
      if (d.displaySeverity === 'high') return '#d97706';
      if (d.displaySeverity === 'medium') return '#0284c7';
      return '#0d9488';
    }
    if (lens === 'hops') {
      if (d.isStale) return '#b45309';
      if (d.item.hops === 2) return '#0284c7';
      return '#0d9488';
    }
    if (lens === 'system') {
      return SYSTEM_COLORS[d.item.system] ?? '#0284c7';
    }
    if (lens === 'ack') {
      if (d.ackState === 'adrift') return '#b45309';
      if (d.ackState === 'returned') return '#7c3aed';
      if (d.ackState === 'accepted' || d.ackState === 'resolved') return '#0d9488';
      return '#0284c7';
    }
    return d.item.raisedBy === outgoing?.crewSub ? '#0284c7' : '#64748b';
  };

  const crateSize = (d: DerivedItem) => {
    if (d.displaySeverity === 'critical') return { w: 62, h: 46 };
    if (d.displaySeverity === 'high') return { w: 54, h: 40 };
    if (d.displaySeverity === 'medium') return { w: 46, h: 34 };
    return { w: 40, h: 28 };
  };

  // Partition active handover items: accepted/resolved unloaded onto east dock, pending/adrift/returned on ferry deck
  const activeItems = items.filter((d) => !outgoing || d.item.watchId === outgoing.id);
  const deckItems = activeItems.filter((d) => d.ackState === 'pending' || d.ackState === 'adrift' || d.ackState === 'returned');
  const dockItems = activeItems.filter((d) => d.ackState === 'accepted' || d.ackState === 'resolved');
  const hasGap = gaps.some((g) => g.kind === 'gap');

  return (
    <div className="relative h-full w-full select-none overflow-hidden" data-testid="cable-ferry">
      <svg
        viewBox="0 0 1120 640"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label="Night Ferry across a frozen river showing outgoing watch, ferry deck crates, and incoming watch dock"
      >
        <defs>
          <linearGradient id="nf-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBot} />
          </linearGradient>
          <linearGradient id="nf-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={waterTop} />
            <stop offset="100%" stopColor={waterBot} />
          </linearGradient>
          <radialGradient id="nf-hut-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Night / winter twilight sky */}
        <rect x="0" y="0" width="1120" height="250" fill="url(#nf-sky)" />

        {/* Frozen river */}
        <rect x="0" y="250" width="1120" height="390" fill="url(#nf-water)" />

        {/* Ghost tracks of past handovers */}
        <line x1="190" y1="305" x2="930" y2="305" stroke={isDark ? '#38bdf8' : '#ffffff'} strokeWidth="1.5" strokeDasharray="6 8" opacity="0.22" />
        <line x1="190" y1="330" x2="930" y2="330" stroke={isDark ? '#38bdf8' : '#ffffff'} strokeWidth="1.2" strokeDasharray="4 10" opacity="0.16" />

        {/* Ice floes */}
        <polygon points="270,515 330,508 345,528 282,534" fill={isDark ? '#1e3a52' : '#e2eff6'} opacity="0.65" />
        <polygon points="730,530 795,522 810,545 745,552" fill={isDark ? '#1e3a52' : '#e2eff6'} opacity="0.6" />
        <polygon points="480,558 555,550 568,572 495,576" fill={isDark ? '#1e3a52' : '#e2eff6'} opacity="0.5" />

        {/* Unlit river stretch indicator when a watch gap exists */}
        {hasGap && (
          <g>
            <rect x="430" y="268" width="260" height="26" rx="13" fill={isDark ? '#07111a' : '#1e293b'} opacity="0.82" />
            <text x="560" y="285" textAnchor="middle" fontSize="11" fontWeight="600" fill="#fbbf24">
              Unlit stretch: {gaps.find((g) => g.kind === 'gap')?.minutes}m unwatched gap ahead
            </text>
          </g>
        )}

        {/* West bank (Outgoing watch) */}
        <path d="M 0 230 L 210 245 L 225 640 L 0 640 Z" fill={bankFill} />
        <circle cx="110" cy="315" r="78" fill="url(#nf-hut-glow)" />
        <rect x="74" y="285" width="72" height="58" rx="4" fill={hutFill} />
        <polygon points="66,285 110,255 154,285" fill={isDark ? '#0f172a' : '#1e293b'} />
        <rect x="96" y="302" width="28" height="20" rx="2" fill="#fbbf24" />
        <text x="110" y="366" textAnchor="middle" fontSize="12" fontWeight="700" fill={textFill}>
          West Bank · Outgoing
        </text>
        <text x="110" y="383" textAnchor="middle" fontSize="11" fill={mutedFill}>
          {outgoing?.crewName ?? 'No watch'}
        </text>

        {/* East bank (Incoming watch) */}
        <path d="M 1120 230 L 900 245 L 885 640 L 1120 640 Z" fill={bankFill} />
        <circle cx="1005" cy="315" r="78" fill="url(#nf-hut-glow)" />
        <rect x="969" y="285" width="72" height="58" rx="4" fill={hutFill} />
        <polygon points="961,285 1005,255 1049,285" fill={isDark ? '#0f172a' : '#1e293b'} />
        <rect x="991" y="302" width="28" height="20" rx="2" fill="#fbbf24" />
        <text x="1005" y="366" textAnchor="middle" fontSize="12" fontWeight="700" fill={textFill}>
          East Bank · Incoming
        </text>
        <text x="1005" y="383" textAnchor="middle" fontSize="11" fill={mutedFill}>
          {incoming?.crewName ?? 'No watch'}
        </text>

        {/* Guide cable across the river */}
        <line x1="205" y1="420" x2="905" y2="420" stroke={isDark ? '#64748b' : '#334155'} strokeWidth="2.5" />

        {/* Cable ferry hull in mid-river */}
        <g>
          <path
            d="M 335 452 L 735 452 L 710 492 L 360 492 Z"
            fill={isDark ? '#1e293b' : '#334155'}
            stroke={isDark ? '#475569' : '#1e293b'}
            strokeWidth="2"
          />
          <rect x="355" y="440" width="360" height="12" rx="2" fill={isDark ? '#334155' : '#64748b'} />
          <text x="535" y="478" textAnchor="middle" fontSize="11" fontWeight="600" fill="#e2e8f0">
            CABLE FERRY · {deckItems.length} UNACKNOWLEDGED ON DECK
          </text>
        </g>

        {/* Crates on the ferry deck (pending / adrift / returned) */}
        {deckItems.map((d, idx) => {
          const { w, h } = crateSize(d);
          const cx = 400 + idx * 92;
          const cy = 440 - h;
          const fill = getCrateColor(d);
          const isFocused = focusedItemId === d.item.id;
          const isAdrift = d.ackState === 'adrift';

          return (
            <g
              key={d.item.id}
              data-testid={`ferry-crate-${d.item.id}`}
              role="button"
              tabIndex={0}
              aria-label={`${d.item.title} (${d.item.system}, ${d.displaySeverity}, ${d.ackState})`}
              className="cursor-pointer outline-none"
              transform={isAdrift && !reducedMotion ? 'translate(0, -5)' : undefined}
              onClick={() => onSelectItem(d.item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectItem(d.item.id);
                }
              }}
            >
              {isFocused && (
                <rect x={cx - 4} y={cy - 4} width={w + 8} height={h + 8} rx={6} fill="none" stroke="#fbbf24" strokeWidth={2.5} />
              )}
              <rect
                x={cx}
                y={cy}
                width={w}
                height={h}
                rx={4}
                fill={fill}
                stroke={isAdrift ? '#fbbf24' : '#0f172a'}
                strokeWidth={isAdrift ? 2.2 : 1.2}
                strokeDasharray={isAdrift ? '4 2' : undefined}
              />
              {/* Stencilled system code */}
              <text x={cx + w / 2} y={cy + 15} textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffffff">
                {d.item.system.slice(0, 6).toUpperCase()}
              </text>
              {/* Chalk tally marks for hops */}
              {Array.from({ length: Math.min(5, d.item.hops) }, (_, hi) => (
                <line
                  key={hi}
                  x1={cx + 8 + hi * 6}
                  y1={cy + h - 10}
                  x2={cx + 8 + hi * 6}
                  y2={cy + h - 4}
                  stroke="#f8fafc"
                  strokeWidth="1.5"
                />
              ))}
              {isAdrift && (
                <text x={cx + w / 2} y={cy - 7} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fbbf24">
                  ADRIFT
                </text>
              )}
            </g>
          );
        })}

        {/* Accepted / resolved crates lashed and unloaded onto the East Bank dock */}
        {dockItems.map((d, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const { w, h } = crateSize(d);
          const cx = 910 + col * 72;
          const cy = 415 + row * 56;
          const fill = getCrateColor(d);
          const isFocused = focusedItemId === d.item.id;

          return (
            <g
              key={d.item.id}
              data-testid={`ferry-crate-${d.item.id}`}
              role="button"
              tabIndex={0}
              aria-label={`${d.item.title} (${d.item.system}, ${d.displaySeverity}, ${d.ackState})`}
              className="cursor-pointer outline-none"
              onClick={() => onSelectItem(d.item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectItem(d.item.id);
                }
              }}
            >
              {isFocused && (
                <rect x={cx - 4} y={cy - 4} width={w + 8} height={h + 8} rx={6} fill="none" stroke="#fbbf24" strokeWidth={2.5} />
              )}
              <rect x={cx} y={cy} width={w} height={h} rx={4} fill={fill} opacity={0.9} stroke="#0f172a" strokeWidth={1.1} />
              {/* Lashed rope diagonal */}
              <line x1={cx + 2} y1={cy + 2} x2={cx + w - 2} y2={cy + h - 2} stroke="#e2e8f0" strokeWidth="1" opacity="0.65" />
              <text x={cx + w / 2} y={cy + 15} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#ffffff">
                {d.item.system.slice(0, 6).toUpperCase()}
              </text>
              {Array.from({ length: Math.min(5, d.item.hops) }, (_, hi) => (
                <line
                  key={hi}
                  x1={cx + 7 + hi * 5.5}
                  y1={cy + h - 9}
                  x2={cx + 7 + hi * 5.5}
                  y2={cy + h - 3}
                  stroke="#f8fafc"
                  strokeWidth="1.4"
                />
              ))}
            </g>
          );
        })}

        {/* Role indicator badge */}
        <text x="560" y="612" textAnchor="middle" fontSize="11" fill={mutedFill}>
          Viewing as {viewAs} · {dockItems.length} landed on East dock · {deckItems.length} on deck
        </text>
      </svg>
    </div>
  );
}
