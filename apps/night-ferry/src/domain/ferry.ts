import type { DataStore } from '@x10/shared/data';

import type { Item, ItemSeverity, Receipt, ReceiptKind, Schema, Sign, Watch } from '../model';
import {
  checkHandoverCompleteness,
  deriveItemState,
  detectWatchGaps,
  isWatchHandedOver,
  severityRank,
  validateReceipt,
  type DerivedItem,
  type WatchGap,
} from './rules';

export class RuleError extends Error {
  readonly category = 'validation';
  constructor(message: string) {
    super(message);
    this.name = 'RuleError';
  }
}

export class PermissionError extends Error {
  readonly category = 'permission';
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

export interface FerryState {
  watches: Watch[];
  items: Item[];
  receipts: Receipt[];
  signs: Sign[];
  derivedItems: DerivedItem[];
  gaps: WatchGap[];
  activeOutgoing: Watch | null;
  activeIncoming: Watch | null;
}

export async function loadFerryState(store: DataStore<Schema>, nowMs = Date.now()): Promise<FerryState> {
  const [watches, items, receipts, signs] = await Promise.all([
    store.repo('Watch').list(),
    store.repo('Item').list(),
    store.repo('Receipt').list(),
    store.repo('Sign').list(),
  ]);

  const sortedWatches = [...watches].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  // Active pair: the watch handing over now (index 1 if 3+ watches, else 0) and the next watch
  const activeOutgoing = sortedWatches[1] ?? sortedWatches[0] ?? null;
  const activeIncoming = sortedWatches[2] ?? sortedWatches[1] ?? null;

  const nextWatchById = new Map<string, Watch | null>();
  for (let i = 0; i < sortedWatches.length; i++) {
    nextWatchById.set(sortedWatches[i].id, sortedWatches[i + 1] ?? null);
  }

  const derivedItems = items
    .map((it) => deriveItemState(it, receipts, nextWatchById.get(it.watchId) ?? null, nowMs))
    .sort((a, b) => severityRank(b.displaySeverity) - severityRank(a.displaySeverity) || b.item.hops - a.item.hops);

  const gaps = detectWatchGaps(sortedWatches);

  return {
    watches: sortedWatches,
    items,
    receipts,
    signs,
    derivedItems,
    gaps,
    activeOutgoing,
    activeIncoming,
  };
}

export async function createHandoverItem(
  store: DataStore<Schema>,
  state: FerryState,
  actorSub: string,
  input: {
    watchId: string;
    system: string;
    title: string;
    situation: string;
    background: string;
    assessment: string;
    recommendation: string;
    severity: ItemSeverity;
    dueBy: string | null;
  },
): Promise<Item> {
  if (isWatchHandedOver(input.watchId, state.signs)) {
    throw new RuleError('This watch has already been handed over; items are locked.');
  }
  if (input.title.trim().length < 5) {
    throw new RuleError('Title must be at least 5 characters.');
  }
  return store.repo('Item').create({
    watchId: input.watchId,
    raisedBy: actorSub,
    originItemId: null,
    system: input.system.trim(),
    title: input.title.trim(),
    situation: input.situation.trim(),
    background: input.background.trim(),
    assessment: input.assessment.trim(),
    recommendation: input.recommendation.trim(),
    severity: input.severity,
    dueBy: input.dueBy ? (input.dueBy.length === 10 ? `${input.dueBy}T23:59:00.000Z` : input.dueBy) : null,
    hops: 1,
    raisedAt: new Date().toISOString(),
  });
}

export async function signHandover(
  store: DataStore<Schema>,
  state: FerryState,
  actorSub: string,
  watchId: string,
): Promise<Sign> {
  const watchItems = state.items.filter((i) => i.watchId === watchId);
  const check = checkHandoverCompleteness(watchItems);
  if (!check.ok) {
    throw new RuleError(`Cannot hand over: ${check.reasons.join(' ')}`);
  }
  return store.repo('Sign').create({
    watchId,
    crewSub: actorSub,
    kind: check.requiresNothingOpen ? 'nothing-open' : 'handed-over',
    at: new Date().toISOString(),
  });
}

export async function recordReceipt(
  store: DataStore<Schema>,
  state: FerryState,
  actorSub: string,
  itemId: string,
  kind: ReceiptKind,
  note?: string,
): Promise<Receipt> {
  const item = state.items.find((i) => i.id === itemId);
  if (!item) throw new RuleError('Item not found.');
  const check = validateReceipt(item, actorSub, kind, note);
  if (!check.ok) throw new RuleError(check.reason!);
  return store.repo('Receipt').create({
    itemId: item.id,
    watchId: item.watchId,
    crewSub: actorSub,
    kind,
    note: note?.trim() || null,
    at: new Date().toISOString(),
  });
}
