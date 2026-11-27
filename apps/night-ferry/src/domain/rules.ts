import type { Item, ItemSeverity, Receipt, Sign, Watch } from '../model';
import { ACK_MIN, GAP_TOLERANCE_MIN, HANDOVER_WINDOW_MIN, SEVERITY_ORDER, STALE_HOPS } from './config';

export type AckState = 'accepted' | 'returned' | 'resolved' | 'pending' | 'adrift';

export interface DerivedItem {
  item: Item;
  latestReceipt: Receipt | null;
  ackState: AckState;
  isStale: boolean;
  displaySeverity: ItemSeverity;
  minutesSinceIncomingStart: number | null;
}

export interface WatchGap {
  fromWatch: Watch;
  toWatch: Watch;
  kind: 'gap' | 'rushed';
  minutes: number;
  message: string;
}

export interface CompletenessResult {
  ok: boolean;
  requiresNothingOpen: boolean;
  missingItems: Array<{ itemId: string; title: string; missing: string[] }>;
  reasons: string[];
}

/** Rule 3: Carrying an item >= STALE_HOPS raises its displayed severity one level. */
export function displayedSeverity(severity: ItemSeverity, hops: number): ItemSeverity {
  if (hops < STALE_HOPS) return severity;
  const idx = SEVERITY_ORDER.indexOf(severity);
  return SEVERITY_ORDER[Math.min(SEVERITY_ORDER.length - 1, idx + 1)];
}

export function severityRank(sev: ItemSeverity): number {
  return SEVERITY_ORDER.indexOf(sev);
}

/** Rule 1: Every open item must have all four SBAR fields, a dueBy, and a named next action in recommendation. */
export function checkHandoverCompleteness(openItems: Item[]): CompletenessResult {
  if (openItems.length === 0) {
    return { ok: true, requiresNothingOpen: true, missingItems: [], reasons: [] };
  }
  const missingItems: Array<{ itemId: string; title: string; missing: string[] }> = [];
  const reasons: string[] = [];

  for (const it of openItems) {
    const missing: string[] = [];
    if (!it.situation.trim()) missing.push('Situation');
    if (!it.background.trim()) missing.push('Background');
    if (!it.assessment.trim()) missing.push('Assessment');
    if (!it.recommendation.trim() || it.recommendation.trim().length < 5) missing.push('Recommendation (named next action)');
    if (!it.dueBy) missing.push('dueBy');

    if (missing.length > 0) {
      missingItems.push({ itemId: it.id, title: it.title, missing });
      reasons.push(`"${it.title}" is missing ${missing.join(', ')}.`);
    }
  }

  return {
    ok: missingItems.length === 0,
    requiresNothingOpen: false,
    missingItems,
    reasons,
  };
}

/** Rule 2 & 3: Derive acknowledgement state (including adrift after ACK_MIN) and stale cargo severity bump. */
export function deriveItemState(
  item: Item,
  receipts: Receipt[],
  incomingWatch: Watch | null,
  nowMs: number,
): DerivedItem {
  const itemReceipts = receipts
    .filter((r) => r.itemId === item.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const latestReceipt = itemReceipts[0] ?? null;

  let ackState: AckState = 'pending';
  let minutesSinceIncomingStart: number | null = null;

  if (latestReceipt) {
    if (latestReceipt.kind === 'accept') ackState = 'accepted';
    else if (latestReceipt.kind === 'return') ackState = 'returned';
    else if (latestReceipt.kind === 'resolve') ackState = 'resolved';
  } else if (incomingWatch) {
    const startMs = Date.parse(incomingWatch.startsAt);
    minutesSinceIncomingStart = Math.floor((nowMs - startMs) / 60_000);
    if (minutesSinceIncomingStart > ACK_MIN) {
      ackState = 'adrift';
    }
  }

  const isStale = item.hops >= STALE_HOPS;
  const displaySeverity = displayedSeverity(item.severity, item.hops);

  return {
    item,
    latestReceipt,
    ackState,
    isStale,
    displaySeverity,
    minutesSinceIncomingStart,
  };
}

/** Rule 4: Detect unwatched gaps (> GAP_TOLERANCE_MIN) and rushed handovers (< HANDOVER_WINDOW_MIN overlap). */
export function detectWatchGaps(watches: Watch[]): WatchGap[] {
  const sorted = [...watches].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const gaps: WatchGap[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const cur = sorted[i];
    const next = sorted[i + 1];
    const endMs = Date.parse(cur.endsAt);
    const nextStartMs = Date.parse(next.startsAt);
    const diffMin = Math.round((nextStartMs - endMs) / 60_000);

    if (diffMin > GAP_TOLERANCE_MIN) {
      gaps.push({
        fromWatch: cur,
        toWatch: next,
        kind: 'gap',
        minutes: diffMin,
        message: `${diffMin}-minute unwatched gap between ${cur.crewName} and ${next.crewName}.`,
      });
    } else {
      const overlapMin = -diffMin;
      if (overlapMin < HANDOVER_WINDOW_MIN) {
        gaps.push({
          fromWatch: cur,
          toWatch: next,
          kind: 'rushed',
          minutes: overlapMin,
          message: `Rushed handover (${overlapMin} min overlap, minimum ${HANDOVER_WINDOW_MIN} min) between ${cur.crewName} and ${next.crewName}.`,
        });
      }
    }
  }
  return gaps;
}

/** Rule 5: Separation — incoming crew cannot acknowledge their own raised items; return requires a note. */
export function validateReceipt(
  item: Item,
  actorSub: string,
  kind: Receipt['kind'],
  note: string | null | undefined,
): { ok: boolean; reason?: string } {
  if (item.raisedBy === actorSub) {
    return { ok: false, reason: 'You cannot acknowledge an item you raised yourself.' };
  }
  if (kind === 'return' && (!note || !note.trim())) {
    return { ok: false, reason: 'Returning an item requires a note explaining what is needed.' };
  }
  return { ok: true };
}

export function isWatchHandedOver(watchId: string, signs: Sign[]): boolean {
  return signs.some((s) => s.watchId === watchId && (s.kind === 'handed-over' || s.kind === 'nothing-open'));
}
