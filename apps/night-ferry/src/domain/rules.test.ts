import { describe, expect, it } from 'vitest';

import type { Item, Watch } from '../model';
import {
  checkHandoverCompleteness,
  deriveItemState,
  detectWatchGaps,
  displayedSeverity,
  validateReceipt,
} from './rules';

function makeItem(overrides: Partial<Item> = {}): Item {
  return {
    id: 'i1',
    watchId: 'w1',
    raisedBy: 'crew-a',
    originItemId: null,
    system: 'Batch-ETL',
    title: 'Nightly warehouse partition load stalled',
    situation: 'Partition 2026-12-24 stuck at 68%.',
    background: 'Upstream SFTP arrived 20m late.',
    assessment: 'Worker pool saturated on retry.',
    recommendation: 'Drain worker-03 and resume job at 02:00 UTC.',
    severity: 'medium',
    dueBy: '2026-12-25T04:00:00.000Z',
    hops: 1,
    raisedAt: '2026-12-24T22:00:00.000Z',
    ...overrides,
  };
}

describe('Night Ferry domain rules', () => {
  it('AC1: handover with an item missing dueBy cannot be marked handed over and names the item', () => {
    const incomplete = makeItem({ title: 'Stalled ledger sync', dueBy: null });
    const res = checkHandoverCompleteness([incomplete]);
    expect(res.ok).toBe(false);
    expect(res.reasons[0]).toContain('Stalled ledger sync');
    expect(res.reasons[0]).toContain('dueBy');
  });

  it('AC2: item unacknowledged 31 minutes after next watch starts is adrift', () => {
    const item = makeItem();
    const nextWatch: Watch = {
      id: 'w2',
      team: 'Night Ops',
      managerSub: 'mgr',
      startsAt: '2026-12-25T00:00:00.000Z',
      endsAt: '2026-12-25T08:00:00.000Z',
      crewSub: 'crew-b',
      crewName: 'Samira K.',
    };
    const at29m = Date.parse('2026-12-25T00:29:00.000Z');
    const at31m = Date.parse('2026-12-25T00:31:00.000Z');

    expect(deriveItemState(item, [], nextWatch, at29m).ackState).toBe('pending');
    expect(deriveItemState(item, [], nextWatch, at31m).ackState).toBe('adrift');
  });

  it('AC3: third consecutive carry raises displayed severity one level', () => {
    expect(displayedSeverity('low', 2)).toBe('low');
    expect(displayedSeverity('low', 3)).toBe('medium');
    expect(displayedSeverity('medium', 3)).toBe('high');
    expect(displayedSeverity('high', 4)).toBe('critical');
    expect(displayedSeverity('critical', 5)).toBe('critical');
  });

  it('AC4: 40-minute uncovered span between two watches is reported as a gap', () => {
    const watches: Watch[] = [
      {
        id: 'w1',
        team: 'Night Ops',
        managerSub: 'mgr',
        startsAt: '2026-12-24T16:00:00.000Z',
        endsAt: '2026-12-25T00:00:00.000Z',
        crewSub: 'crew-a',
        crewName: 'Henrik Lind',
      },
      {
        id: 'w2',
        team: 'Night Ops',
        managerSub: 'mgr',
        startsAt: '2026-12-25T00:40:00.000Z',
        endsAt: '2026-12-25T08:40:00.000Z',
        crewSub: 'crew-b',
        crewName: 'Samira K.',
      },
    ];
    const gaps = detectWatchGaps(watches);
    expect(gaps).toHaveLength(1);
    expect(gaps[0].kind).toBe('gap');
    expect(gaps[0].minutes).toBe(40);
  });

  it('Rule 5: separation forbids self-acknowledgement and requires a note on return', () => {
    const item = makeItem({ raisedBy: 'crew-a' });
    expect(validateReceipt(item, 'crew-a', 'accept', null).ok).toBe(false);
    expect(validateReceipt(item, 'crew-b', 'return', '').ok).toBe(false);
    expect(validateReceipt(item, 'crew-b', 'return', 'Need log snippet').ok).toBe(true);
    expect(validateReceipt(item, 'crew-b', 'accept', null).ok).toBe(true);
  });
});
